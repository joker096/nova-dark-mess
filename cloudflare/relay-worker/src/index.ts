import { DurableObject } from "cloudflare:workers";

interface Env {
  SIGNAL_HUB: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(request: Request): Promise<Response> };
  };
  ANON_QUEUE_STORE: {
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



// ───────────────────────────────────────────────────────────────────────────
// Anonymous HTTP store-and-forward relay
//
// Each inbox is a SQLite-backed Durable Object keyed by its random queue ID.
// Only fixed-size end-to-end encrypted packets are stored. The relay does not
// receive plaintext, identity seed phrases, or recipient private keys.
// ───────────────────────────────────────────────────────────────────────────

interface AnonPacket {
  packetId: string;
  payload: string;
  createdAt: number;
  expiresAt: number;
}

interface AnonQueueState {
  queueId: string;
  senderTokenHash: string;
  recipientTokenHash: string;
  signingPublicKey: string;
  inviteTokenHash: string | null;
  pow: { challenge: string; difficulty: number } | null;
  powUsed: boolean;
  createdAt: number;
  expiresAt: number;
  packetIds: string[];
  nextExpiry: number;
  commandNonces: Array<{ nonce: string; expiresAt: number }>;
  rateWindowStart: number;
  rateWindowCount: number;
}

const ANON_QUEUE_DEFAULT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const ANON_QUEUE_MAX_TTL_MS = 21 * 24 * 60 * 60 * 1000;
const ANON_PACKET_TTL_MS = 24 * 60 * 60 * 1000;
const ANON_MAX_PACKETS_PER_QUEUE = 200;
const ANON_MAX_PACKET_BYTES = 65_536;
const ANON_COMMAND_MAX_AGE_MS = 5 * 60 * 1000;
const ANON_COMMAND_FUTURE_SKEW_MS = 60 * 1000;
const ANON_COMMAND_NONCE_TTL_MS = 5 * 60 * 1000;
const ANON_QUEUE_RATE_LIMIT = 120;
const ANON_QUEUE_RATE_WINDOW_MS = 60_000;
const ANON_CREATE_LIMIT = 20;
const ANON_CREATE_WINDOW_MS = 60 * 60 * 1000;

function jsonResponse(value: unknown, status = 200, extra: HeadersInit = {}): Response {
  const headers = new Headers(extra);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store, max-age=0");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  return new Response(JSON.stringify(value), { status, headers });
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: unknown, expectedLength?: number): Uint8Array | null {
  if (typeof value !== "string" || value.length > 256 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
    const binary = atob(padded);
    if (expectedLength !== undefined && binary.length !== expectedLength) return null;
    const out = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
    if (base64Url(out) !== value) return null;
    return out;
  } catch {
    return null;
  }
}

function decodeStandardBase64(value: unknown): Uint8Array | null {
  if (typeof value !== "string" || value.length > 100_000) return null;
  try {
    const binary = atob(value);
    if (btoa(binary) !== value) return null;
    const out = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
    return out;
  } catch {
    return null;
  }
}

function randomBase64Url(length: number): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(length)));
}

async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(digest).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function isQueueId(value: unknown): value is string {
  return typeof value === "string" && /^q_[0-9a-f]{32}$/.test(value);
}

function isPowChallenge(value: unknown): value is { challenge: string; difficulty: number } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const challenge = value as Record<string, unknown>;
  const bytes = decodeBase64Url(challenge.challenge);
  return Boolean(
    bytes &&
    bytes.length >= 16 &&
    bytes.length <= 64 &&
    Number.isInteger(challenge.difficulty) &&
    Number(challenge.difficulty) >= 1 &&
    Number(challenge.difficulty) <= 24
  );
}

function isPowSolution(value: unknown): value is { nonce: number; digest: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const solution = value as Record<string, unknown>;
  return Boolean(
    Number.isSafeInteger(solution.nonce) &&
    Number(solution.nonce) >= 0 &&
    decodeBase64Url(solution.digest, 32)
  );
}

function leadingZeroBits(bytes: Uint8Array): number {
  let bits = 0;
  for (const byte of bytes) {
    if (byte === 0) {
      bits += 8;
      continue;
    }
    bits += Math.clz32(byte) - 24;
    break;
  }
  return bits;
}

async function verifyPowChallenge(
  challenge: { challenge: string; difficulty: number },
  solution: { nonce: number; digest: string },
): Promise<boolean> {
  const nonceBytes = new Uint8Array(8);
  new DataView(nonceBytes.buffer).setBigUint64(0, BigInt(solution.nonce), false);
  const prefix = new TextEncoder().encode(challenge.challenge);
  const input = new Uint8Array(prefix.length + nonceBytes.length);
  input.set(prefix, 0);
  input.set(nonceBytes, prefix.length);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
  return leadingZeroBits(digest) >= challenge.difficulty && base64Url(digest) === solution.digest;
}

function queueCommandBytes(
  action: "enqueue" | "poll" | "ack" | "delete_queue",
  body: Record<string, unknown>,
): Uint8Array | null {
  const command: Record<string, unknown> = {
    v: 1,
    action,
    queueId: body.queueId,
    token: action === "enqueue" ? body.senderToken : body.recipientToken,
    signedAt: body.signedAt,
    commandNonce: body.commandNonce,
  };
  switch (action) {
    case "enqueue":
      command.packet = body.packet;
      if (body.pow) {
        const pow = body.pow as Record<string, unknown>;
        command.pow = { nonce: pow.nonce, digest: pow.digest };
      }
      break;
    case "poll":
      command.limit = body.limit;
      break;
    case "ack":
      command.packetIds = body.packetIds;
      break;
    case "delete_queue":
      break;
  }
  return new TextEncoder().encode(JSON.stringify(command));
}

async function verifyQueueCommand(
  queue: AnonQueueState,
  action: "enqueue" | "poll" | "ack" | "delete_queue",
  body: Record<string, unknown>,
  now: number,
): Promise<{ ok: true } | { status: number; reason: string }> {
  const signature = decodeBase64Url(body.signature, 64);
  const nonce = body.commandNonce;
  const signedAt = body.signedAt;
  if (
    !signature ||
    typeof nonce !== "string" ||
    nonce.length < 16 ||
    nonce.length > 128 ||
    !/^[A-Za-z0-9_-]+$/.test(nonce) ||
    !Number.isSafeInteger(signedAt)
  ) {
    return { status: 400, reason: "MISSING_SIGNATURE" };
  }
  if (Number(signedAt) < now - ANON_COMMAND_MAX_AGE_MS ||
      Number(signedAt) > now + ANON_COMMAND_FUTURE_SKEW_MS) {
    return { status: 400, reason: "STALE_COMMAND" };
  }
  queue.commandNonces = queue.commandNonces.filter((entry) => entry.expiresAt > now);
  if (queue.commandNonces.some((entry) => entry.nonce === nonce)) {
    return { status: 409, reason: "REPLAYED_COMMAND" };
  }

  try {
    const publicKey = decodeBase64Url(queue.signingPublicKey, 32);
    if (!publicKey) return { status: 403, reason: "INVALID_SIGNATURE" };
    const key = await crypto.subtle.importKey("raw", publicKey, { name: "Ed25519" }, false, ["verify"]);
    const message = queueCommandBytes(action, body);
    if (!message || !(await crypto.subtle.verify({ name: "Ed25519" }, key, signature, message))) {
      return { status: 403, reason: "INVALID_SIGNATURE" };
    }
  } catch {
    return { status: 403, reason: "INVALID_SIGNATURE" };
  }

  queue.commandNonces.push({ nonce, expiresAt: now + ANON_COMMAND_NONCE_TTL_MS });
  if (queue.commandNonces.length > 1000) {
    queue.commandNonces = queue.commandNonces.slice(-1000);
  }
  return { ok: true };
}

function invalid(status: number, reason: string): Response {
  return jsonResponse({ ok: false, reason }, status);
}

export class AnonQueueStore extends DurableObject<Env> {
  constructor(ctx: any, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const url = new URL(request.url);

      if (url.pathname === "/__internal/create-rate" && request.method === "POST") {
        let body: Record<string, unknown>;
        try { body = await request.json() as Record<string, unknown>; }
        catch { return invalid(400, "INVALID_BODY"); }
        const now = Date.now();
        const current = await this.ctx.storage.get<{ windowStart: number; count: number }>("create-rate");
        const state = !current || now - current.windowStart >= ANON_CREATE_WINDOW_MS
          ? { windowStart: now, count: 0 }
          : current;
        if (state.count >= ANON_CREATE_LIMIT) return invalid(429, "RATE_LIMITED");
        state.count += 1;
        await this.ctx.storage.put("create-rate", state);
        await this.ctx.storage.setAlarm(state.windowStart + ANON_CREATE_WINDOW_MS);
        return jsonResponse({ ok: true });
      }

      if (url.pathname === "/__internal/init" && request.method === "POST") {
        let state: AnonQueueState;
        try { state = await request.json() as AnonQueueState; }
        catch { return invalid(400, "INVALID_BODY"); }
        if (!isQueueId(state.queueId) || !decodeBase64Url(state.signingPublicKey, 32)) {
          return invalid(400, "INVALID_QUEUE");
        }
        if (await this.ctx.storage.get("queue")) return invalid(409, "QUEUE_EXISTS");
        await this.ctx.storage.put("queue", state);
        await this.ctx.storage.setAlarm(state.expiresAt);
        return jsonResponse({ ok: true }, 201);
      }

      let queue = await this.ctx.storage.get<AnonQueueState>("queue");
      if (!queue) return invalid(404, "QUEUE_NOT_FOUND");
      const now = Date.now();
      if (now > queue.expiresAt) {
        await Promise.all(queue.packetIds.map((packetId) => this.ctx.storage.delete("packet:" + packetId)));
        await this.ctx.storage.delete("queue");
        await this.ctx.storage.deleteAlarm();
        return invalid(410, "QUEUE_EXPIRED");
      }

      if (now - queue.rateWindowStart >= ANON_QUEUE_RATE_WINDOW_MS) {
        queue.rateWindowStart = now;
        queue.rateWindowCount = 0;
      }
      queue.rateWindowCount += 1;
      // Persist the abuse-control counter even when the request is malformed
      // or has an invalid command signature.
      await this.ctx.storage.put("queue", queue);
      if (queue.rateWindowCount > ANON_QUEUE_RATE_LIMIT) {
        return invalid(429, "RATE_LIMITED");
      }

      const body: Record<string, unknown> = {};
      try { Object.assign(body, await request.json() as Record<string, unknown>); }
      catch { return invalid(400, "INVALID_BODY"); }
      if (new TextEncoder().encode(JSON.stringify(body)).byteLength > 110_000) {
        return invalid(413, "BODY_TOO_LARGE");
      }

      if (body.queueId !== queue.queueId) return invalid(404, "QUEUE_NOT_FOUND");

      if (url.pathname === "/api/anon/enqueue" && request.method === "POST") {
        if (typeof body.senderToken !== "string" ||
            !constantTimeEqual(await sha256Hex(body.senderToken), queue.senderTokenHash)) {
          return invalid(403, "INVALID_SENDER_TOKEN");
        }
        if (queue.inviteTokenHash !== null) {
          if (typeof body.inviteToken !== "string") return invalid(400, "INVITE_TOKEN_REQUIRED");
          if (!constantTimeEqual(await sha256Hex(body.inviteToken), queue.inviteTokenHash)) {
            return invalid(403, "INVALID_INVITE_TOKEN");
          }
        }
        const auth = await verifyQueueCommand(queue, "enqueue", body, now);
        if (!auth.ok) return invalid(auth.status, auth.reason);
        await this.ctx.storage.put("queue", queue);

        if (queue.pow && !queue.powUsed) {
          if (!isPowSolution(body.pow)) return invalid(400, "POW_REQUIRED");
          if (!(await verifyPowChallenge(queue.pow, body.pow))) return invalid(403, "INVALID_POW");
        }

        const packetBytes = decodeStandardBase64(body.packet);
        if (!packetBytes) return invalid(400, "INVALID_PACKET");
        if (![4096, 16384, 65536].includes(packetBytes.length)) return invalid(400, "PACKET_TOO_LARGE");
        if (queue.packetIds.length >= ANON_MAX_PACKETS_PER_QUEUE) return invalid(429, "QUEUE_FULL");

        const packet: AnonPacket = {
          packetId: "p_" + Array.from(crypto.getRandomValues(new Uint8Array(12)))
            .map((byte) => byte.toString(16).padStart(2, "0")).join(""),
          payload: body.packet as string,
          createdAt: now,
          expiresAt: now + ANON_PACKET_TTL_MS,
        };
        await this.ctx.storage.put("packet:" + packet.packetId, packet);
        queue.packetIds.push(packet.packetId);
        queue.nextExpiry = Math.min(queue.nextExpiry, packet.expiresAt);
        queue.inviteTokenHash = null;
        if (queue.pow) queue.powUsed = true;
        await this.ctx.storage.put("queue", queue);
        await this.scheduleQueueAlarm(queue);
        return jsonResponse({ ok: true, packetId: packet.packetId, expiresAt: packet.expiresAt }, 202);
      }

      if (url.pathname === "/api/anon/poll" && request.method === "POST") {
        if (typeof body.recipientToken !== "string" ||
            !constantTimeEqual(await sha256Hex(body.recipientToken), queue.recipientTokenHash)) {
          return invalid(403, "INVALID_RECIPIENT_TOKEN");
        }
        const auth = await verifyQueueCommand(queue, "poll", body, now);
        if (!auth.ok) return invalid(auth.status, auth.reason);
        await this.ctx.storage.put("queue", queue);
        const requested = Number(body.limit) || 32;
        const limit = Math.min(100, Math.max(1, requested));
        // Fetch a bounded first page. Expired/corrupt rows are removed as we
        // pass them so they cannot permanently block later packets.
        const scanIds = queue.packetIds.slice(0, Math.max(32, limit));
        const storedRows = await Promise.all(scanIds.map(async (packetId) => ({
          packetId,
          packet: await this.ctx.storage.get<AnonPacket>("packet:" + packetId),
        })));
        const expiredIds = storedRows
          .filter((entry) => !entry.packet || entry.packet.expiresAt <= now)
          .map((entry) => entry.packetId);
        if (expiredIds.length > 0) {
          await Promise.all(expiredIds.map((packetId) => this.ctx.storage.delete("packet:" + packetId)));
          const expired = new Set(expiredIds);
          queue.packetIds = queue.packetIds.filter((packetId) => !expired.has(packetId));
          await this.ctx.storage.put("queue", queue);
        }
        const packets = storedRows
          .filter((entry): entry is { packetId: string; packet: AnonPacket } => Boolean(entry.packet && entry.packet.expiresAt > now))
          .slice(0, limit)
          .map((entry) => entry.packet);
        await this.ctx.storage.put("queue", queue);
        await this.scheduleQueueAlarm(queue);
        return jsonResponse({ ok: true, packets, nextCursor: null });
      }

      if (url.pathname === "/api/anon/ack" && request.method === "POST") {
        if (typeof body.recipientToken !== "string" ||
            !constantTimeEqual(await sha256Hex(body.recipientToken), queue.recipientTokenHash)) {
          return invalid(403, "INVALID_RECIPIENT_TOKEN");
        }
        if (!Array.isArray(body.packetIds) || body.packetIds.length > ANON_MAX_PACKETS_PER_QUEUE ||
            body.packetIds.some((id) => typeof id !== "string")) {
          return invalid(400, "INVALID_PACKET_IDS");
        }
        const auth = await verifyQueueCommand(queue, "ack", body, now);
        if (!auth.ok) return invalid(auth.status, auth.reason);
        await this.ctx.storage.put("queue", queue);
        const remove = new Set(body.packetIds as string[]);
        const removedIds = queue.packetIds.filter((packetId) => remove.has(packetId));
        queue.packetIds = queue.packetIds.filter((packetId) => !remove.has(packetId));
        await Promise.all(removedIds.map((packetId) => this.ctx.storage.delete("packet:" + packetId)));
        await this.ctx.storage.put("queue", queue);
        await this.scheduleQueueAlarm(queue);
        return jsonResponse({ ok: true });
      }

      if (url.pathname === "/api/anon/queues/delete" && request.method === "POST") {
        if (typeof body.recipientToken !== "string" ||
            !constantTimeEqual(await sha256Hex(body.recipientToken), queue.recipientTokenHash)) {
          return invalid(403, "INVALID_RECIPIENT_TOKEN");
        }
        const auth = await verifyQueueCommand(queue, "delete_queue", body, now);
        if (!auth.ok) return invalid(auth.status, auth.reason);
        await this.ctx.storage.put("queue", queue);
        await Promise.all(queue.packetIds.map((packetId) => this.ctx.storage.delete("packet:" + packetId)));
        await this.ctx.storage.delete("queue");
        await this.ctx.storage.deleteAlarm();
        return jsonResponse({ ok: true });
      }

      return invalid(404, "NOT_FOUND");
    });
  }

  private async scheduleQueueAlarm(queue: AnonQueueState): Promise<void> {
    const next = Math.min(queue.nextExpiry, queue.expiresAt);
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 1000, next));
  }

  async alarm(): Promise<void> {
    await this.ctx.blockConcurrencyWhile(async () => {
      const queue = await this.ctx.storage.get<AnonQueueState>("queue");
      if (queue) {
        const now = Date.now();
        if (now >= queue.expiresAt) {
          await Promise.all(queue.packetIds.map((packetId) => this.ctx.storage.delete("packet:" + packetId)));
          await this.ctx.storage.delete("queue");
          await this.ctx.storage.deleteAlarm();
          return;
        }
        const rows = await Promise.all(queue.packetIds.map(async (packetId) => ({
          packetId,
          packet: await this.ctx.storage.get<AnonPacket>("packet:" + packetId),
        })));
        const kept = rows.filter((entry): entry is { packetId: string; packet: AnonPacket } =>
          Boolean(entry.packet && entry.packet.expiresAt > now)
        );
        const expiredIds = rows.filter((entry) => !entry.packet || entry.packet.expiresAt <= now)
          .map((entry) => entry.packetId);
        if (expiredIds.length > 0) {
          await Promise.all(expiredIds.map((packetId) => this.ctx.storage.delete("packet:" + packetId)));
        }
        queue.packetIds = kept.map((entry) => entry.packetId);
        queue.nextExpiry = kept.reduce(
          (earliest, entry) => Math.min(earliest, entry.packet.expiresAt),
          queue.expiresAt,
        );
        await this.ctx.storage.put("queue", queue);
        await this.scheduleQueueAlarm(queue);
        return;
      }

      const rate = await this.ctx.storage.get<{ windowStart: number; count: number }>("create-rate");
      if (!rate) {
        await this.ctx.storage.deleteAlarm();
        return;
      }
      const resetAt = rate.windowStart + ANON_CREATE_WINDOW_MS;
      if (Date.now() >= resetAt) {
        await this.ctx.storage.delete("create-rate");
        await this.ctx.storage.deleteAlarm();
      } else {
        await this.ctx.storage.setAlarm(resetAt);
      }
    });
  }

}

async function createAnonQueue
        return jsonResponse({ ok: true });
      }

      return invalid(404, "NOT_FOUND");
    });
  }
}

async function createAnonQueue(request: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return invalid(400, "INVALID_BODY"); }

  if (!decodeBase64Url(body.signingPublicKey, 32)) {
    return invalid(400, "INVALID_SIGNING_KEY");
  }
  if (body.pow !== undefined && !isPowChallenge(body.pow)) {
    return invalid(400, "INVALID_POW_CHALLENGE");
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rateId = env.ANON_QUEUE_STORE.idFromName("create-rate:" + await sha256Hex(ip));
  const rateResponse = await env.ANON_QUEUE_STORE.get(rateId).fetch(
    new Request("https://queue.internal/__internal/create-rate", { method: "POST", body: "{}" }),
  );
  if (!rateResponse.ok) return rateResponse;

  const requestedTtl = Number(body.ttlMs);
  const ttl = Number.isFinite(requestedTtl)
    ? Math.min(ANON_QUEUE_MAX_TTL_MS, Math.max(60_000, requestedTtl))
    : ANON_QUEUE_DEFAULT_TTL_MS;
  const queueId = "q_" + Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const senderToken = randomBase64Url(32);
  const recipientToken = randomBase64Url(32);
  const inviteToken = randomBase64Url(32);
  const now = Date.now();
  const queue: AnonQueueState = {
    queueId,
    senderTokenHash: await sha256Hex(senderToken),
    recipientTokenHash: await sha256Hex(recipientToken),
    signingPublicKey: body.signingPublicKey as string,
    inviteTokenHash: await sha256Hex(inviteToken),
    pow: (body.pow as { challenge: string; difficulty: number } | undefined) ?? null,
    powUsed: false,
    createdAt: now,
    expiresAt: now + ttl,
    packetIds: [],
    nextExpiry: now + ttl,
    commandNonces: [],
    rateWindowStart: now,
    rateWindowCount: 0,
  };

  const queueIdRef = env.ANON_QUEUE_STORE.idFromName(queueId);
  const initialized = await env.ANON_QUEUE_STORE.get(queueIdRef).fetch(
    new Request("https://queue.internal/__internal/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(queue),
    }),
  );
  if (!initialized.ok) return invalid(503, "QUEUE_STORAGE_UNAVAILABLE");
  return jsonResponse({
    ok: true,
    queueId,
    senderToken,
    recipientToken,
    inviteToken,
    expiresAt: queue.expiresAt,
  }, 201);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Cache-Control": "no-store, max-age=0",
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (request.method === "GET" && url.pathname === "/api/health") {
      return jsonResponse({
        ok: true,
        service: "nova-anon-queue-and-signaling-relay",
        timestamp: new Date().toISOString(),
      }, 200, cors);
    }

    if (url.pathname === "/api/signaling" && request.method === "GET") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426, headers: cors });
      }
      const id = env.SIGNAL_HUB.idFromName("global-signaling-hub");
      return env.SIGNAL_HUB.get(id).fetch(request);
    }

    if (url.pathname === "/api/anon/queues" && request.method === "POST") {
      if (Number(request.headers.get("Content-Length") || 0) > 12_000) return invalid(413, "BODY_TOO_LARGE");
      const response = await createAnonQueue(request, env);
      response.headers.set("Access-Control-Allow-Origin", "*");
      response.headers.set("Access-Control-Allow-Headers", "Content-Type");
      return response;
    }

    const queueRoutes = new Set([
      "/api/anon/enqueue",
      "/api/anon/poll",
      "/api/anon/ack",
      "/api/anon/queues/delete",
    ]);
    if (queueRoutes.has(url.pathname) && request.method === "POST") {
      const contentLength = Number(request.headers.get("Content-Length") || 0);
      if (contentLength > 110_000) return invalid(413, "BODY_TOO_LARGE");
      let body: Record<string, unknown>;
      try { body = await request.json() as Record<string, unknown>; }
      catch { return invalid(400, "INVALID_BODY"); }
      if (!isQueueId(body.queueId)) return invalid(400, "INVALID_QUEUE_ID");
      const id = env.ANON_QUEUE_STORE.idFromName(body.queueId);
      const response = await env.ANON_QUEUE_STORE.get(id).fetch(
        new Request("https://queue.internal" + url.pathname, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      const headers = new Headers(response.headers);
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Access-Control-Allow-Headers", "Content-Type");
      return new Response(response.body, { status: response.status, headers });
    }

    return jsonResponse({ ok: false, reason: "NOT_FOUND" }, 404, cors);
  },
};
