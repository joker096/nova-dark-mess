import { DurableObject } from "cloudflare:workers";

interface Env {
  SIGNAL_HUB: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(request: Request): Promise<Response> };
  };
}

interface SocketState {
  fingerprint: string;
  signingPublicKey: string;
  windowStart: number;
  windowCount: number;
  replayWindowStart: number;
  nonceBits: Uint8Array;
}

interface SignalHubState {
  acceptWebSocket(socket: WebSocket): void;
  getWebSockets(tag?: string): WebSocket[];
}

const MAX_MESSAGE_BYTES = 64 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 240;
const CLOCK_SKEW_MS = 5 * 60_000;
const REPLAY_WINDOW_MS = 5 * 60_000;
const BLOOM_BYTES = 4096; // 32,768 bits; bounded replay filter per socket.

function decodeBase64(value: unknown, expectedLength: number): Uint8Array | null {
  if (typeof value !== "string" || value.length > 256) return null;
  try {
    const binary = atob(value);
    if (binary.length !== expectedLength || btoa(binary) !== value) return null;
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

function nonceIndexes(nonce: number): number[] {
  const low = nonce % 4_294_967_296;
  const high = Math.floor(nonce / 4_294_967_296);
  const h1 = Math.imul((low ^ high) >>> 0, 0x9e3779b1) >>> 0;
  const h2 = (Math.imul((high ^ low ^ 0x85ebca6b) >>> 0, 0xc2b2ae35) | 1) >>> 0;
  return [0, 1, 2, 3, 4].map((step) => (h1 + Math.imul(step, h2) + step * step * 0x27d4eb2d) & 0x7fff);
}

function hasSeenOrMarkNonce(bits: Uint8Array, nonce: number): boolean {
  const indexes = nonceIndexes(nonce);
  const alreadyPresent = indexes.every((index) => (bits[index >>> 3] & (1 << (index & 7))) !== 0);
  for (const index of indexes) bits[index >>> 3] |= 1 << (index & 7);
  return alreadyPresent;
}

function signalingCanonicalBytes(message: Record<string, unknown>): Uint8Array {
  const canonical = {
    type: message.type,
    senderFingerprint: message.senderFingerprint,
    targetFingerprint: message.targetFingerprint ?? null,
    payload: message.payload ?? null,
    nonce: message.nonce ?? null,
    timestamp: message.timestamp ?? null,
    signingPublicKey: message.signingPublicKey ?? null,
  };
  return new TextEncoder().encode(JSON.stringify(canonical));
}

async function verifyIdentityProof(
  message: Record<string, unknown>,
  expectedPublicKey?: string,
): Promise<boolean> {
  const publicKeyText = message.signingPublicKey;
  const publicKeyBytes = decodeBase64(publicKeyText, 32);
  const signatureBytes = decodeBase64(message.signature, 64);
  const timestamp = message.timestamp;
  const nonce = message.nonce;
  const sender = message.senderFingerprint;

  if (!publicKeyBytes || !signatureBytes || typeof publicKeyText !== "string") return false;
  if (expectedPublicKey && publicKeyText !== expectedPublicKey) return false;
  if (typeof sender !== "string" || !/^nova_pk_[0-9a-f]{16}$/.test(sender)) return false;
  if (!Number.isSafeInteger(timestamp) || Math.abs(Date.now() - Number(timestamp)) > CLOCK_SKEW_MS) return false;
  if (!Number.isSafeInteger(nonce) || Number(nonce) < 0) return false;

  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", publicKeyBytes));
  const fingerprint = "nova_pk_" + Array.from(digest.slice(0, 8))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  if (fingerprint !== sender) return false;

  try {
    const key = await crypto.subtle.importKey("raw", publicKeyBytes, { name: "Ed25519" }, false, ["verify"]);
    return await crypto.subtle.verify(
      { name: "Ed25519" },
      key,
      signatureBytes,
      signalingCanonicalBytes(message),
    );
  } catch {
    return false;
  }
}

function safeClose(socket: WebSocket, code: number, reason: string): void {
  try {
    socket.close(code, reason.slice(0, 120));
  } catch {
    // The remote side may already have closed the connection.
  }
}

export class SignalHub extends DurableObject<Env> {
  private readonly ctx: SignalHubState;

  constructor(ctx: any, env: Env) {
    super(ctx, env);
    this.ctx = ctx as SignalHubState;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required", { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const byteLength = typeof raw === "string" ? new TextEncoder().encode(raw).byteLength : raw.byteLength;
    if (byteLength > MAX_MESSAGE_BYTES) {
      safeClose(socket, 1009, "MESSAGE_TOO_LARGE");
      return;
    }

    let message: Record<string, unknown>;
    try {
      const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
      message = parsed as Record<string, unknown>;
    } catch {
      return;
    }

    const sender = message.senderFingerprint;
    const target = message.targetFingerprint;
    if (typeof sender !== "string" || sender.length < 8 || sender.length > 200) return;

    const now = Date.now();
    let state = socket.deserializeAttachment() as SocketState | null;

    if (!state) {
      if (
        message.type !== "ping" ||
        target !== sender ||
        !(await verifyIdentityProof(message))
      ) {
        safeClose(socket, 1008, "SIGNATURE_REQUIRED");
        return;
      }
      const nonce = Number(message.nonce);
      const nonceBits = new Uint8Array(BLOOM_BYTES);
      hasSeenOrMarkNonce(nonceBits, nonce);
      socket.setTags([sender]);
      socket.serializeAttachment({
        fingerprint: sender,
        signingPublicKey: message.signingPublicKey as string,
        windowStart: now,
        windowCount: 1,
        replayWindowStart: now,
        nonceBits,
      } satisfies SocketState);
      return;
    }

    if (state.fingerprint !== sender) {
      safeClose(socket, 1008, "FINGERPRINT_MISMATCH");
      return;
    }
    if (!(await verifyIdentityProof(message, state.signingPublicKey))) {
      safeClose(socket, 1008, "INVALID_SIGNATURE");
      return;
    }

    if (now - state.windowStart >= RATE_WINDOW_MS) {
      state.windowStart = now;
      state.windowCount = 0;
    }
    state.windowCount += 1;
    if (state.windowCount > RATE_LIMIT) {
      safeClose(socket, 1008, "RATE_LIMITED");
      return;
    }

    if (now - state.replayWindowStart >= REPLAY_WINDOW_MS) {
      state.replayWindowStart = now;
      state.nonceBits = new Uint8Array(BLOOM_BYTES);
    }
    if (hasSeenOrMarkNonce(state.nonceBits, Number(message.nonce))) {
      safeClose(socket, 1008, "REPLAYED_MESSAGE");
      return;
    }
    socket.serializeAttachment(state);

    if (message.type === "ping") return;
    if (typeof target !== "string" || target.length < 8 || target.length > 200 || target === sender) return;

    const encoded = JSON.stringify(message);
    for (const recipient of this.ctx.getWebSockets(target)) {
      if (recipient.readyState === WebSocket.OPEN) {
        try {
          recipient.send(encoded);
        } catch {
          safeClose(recipient, 1011, "DELIVERY_FAILED");
        }
      }
    }
  }

  webSocketError(socket: WebSocket): void {
    safeClose(socket, 1011, "SOCKET_ERROR");
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        service: "nova-signaling-relay",
        timestamp: new Date().toISOString(),
      }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (url.pathname === "/api/signaling" && request.method === "GET") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426 });
      }
      const id = env.SIGNAL_HUB.idFromName("global-signaling-hub");
      return env.SIGNAL_HUB.get(id).fetch(request);
    }

    return new Response("Not found", { status: 404 });
  },
};
