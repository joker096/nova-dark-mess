import {
  generateRoutingKeyPair,
  openRoutingEnvelope,
  sealRoutingEnvelope,
  type RoutingCreateResponse,
  type RoutingEnvelope,
  type RoutingRequest,
} from './routing';
import type { AbuseReportSubmission } from './blocks';
import { generateQueueSigningKeyPair, signQueueCommand } from './signing';
import { base64ToUint8 } from './packet';
import type { PowChallenge, PowSolution } from './spam';
import type { AnonTransport, CreatedQueue, EnqueueResult, PollResult } from './types';

/**
 * Two-hop proxy delivery.
 *
 * The client seals each relay command to the destination relay's pinned
 * X25519 routing key. The proxy only sees the opaque relay id and the sealed
 * envelope: not the queue ID, not the bearer token, not the packet contents.
 * The destination relay sees the proxy's IP, not the sender's.
 */
export interface ProxyConfig {
  /** Public base URL of the proxy service. */
  proxyUrl: string;
  /** Opaque relay id understood by the proxy (`ANON_PROXY_TARGETS`). */
  relayId: string;
  /** Relay routing public key, pinned out of band. */
  relayPublicKey: string;
  /**
   * Additional proxies used for failover when the primary proxy fails.
   * Each entry replaces `proxyUrl`; relay id and pinned key stay the same
   * because they describe the destination relay, not the proxy.
   */
  fallbackProxies?: string[];
  fetchImpl?: typeof fetch;
}

interface ProxyHealth {
  /** Consecutive failures; 0 means healthy. */
  failures: number;
  /** Epoch ms until which the proxy is skipped after repeated failures. */
  cooldownUntil: number;
}

const MAX_FAILURES_BEFORE_COOLDOWN = 3;
const COOLDOWN_MS = 60 * 1000;

const PAD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const CONTROL_PADDED_BYTES = 6144;
const ACK_PADDED_BYTES = 10240;
// Must match `ANON_HOP_PADDED_BYTES` in server.js. A hop body is
// `{ relay, envelope }` plus random pad; the sealed envelope is ~1.7-1.9 KB for
// the largest routing action, so 16384 leaves room for any command. Measured in
// bytes, not UTF-16 units — see `padHopBody`.
const HOP_PADDED_BYTES = 16384;
const MIN_HOP_PAD_BYTES = 64;
const ENQUEUE_PADDED_BYTES: Record<number, number> = {
  4096: 10240,
  16384: 26624,
  65536: 94208,
};

function padRoute(route: RoutingRequest): RoutingRequest {
  let target = CONTROL_PADDED_BYTES;
  if (route.action === 'enqueue') {
    try {
      const size = base64ToUint8(route.packet).length;
      target = ENQUEUE_PADDED_BYTES[size] ?? 26624;
    } catch {
      target = 26624;
    }
  } else if (route.action === 'ack') {
    target = ACK_PADDED_BYTES;
  }
  // Byte length, like `padHopBody`: a multi-byte character in a token must not
  // shrink the random padding.
  const base = JSON.stringify({ ...route, pad: '' });
  const remaining = target - new TextEncoder().encode(base).length;
  if (remaining <= 0) return route;
  const random = new Uint8Array(remaining);
  crypto.getRandomValues(random);
  let pad = '';
  for (let index = 0; index < remaining; index++) pad += PAD_ALPHABET[random[index] & 63];
  return { ...route, pad } as unknown as RoutingRequest;
}

/**
 * Pad a proxy request to a constant JSON size (A9).
 *
 * `{ relay, envelope }` is usually ~1.7 KB and the sealed envelope itself is
 * variable-length, so without padding the hop body would leak more than
 * "something happened". The proxy ignores extra fields and the envelope is
 * unaffected, so the padding carries no information. Both the target and the
 * measured size are in bytes.
 */
function padHopBody(
  body: Record<string, unknown>,
  targetBytes: number = HOP_PADDED_BYTES,
): Record<string, unknown> {
  const encoder = new TextEncoder();
  const base = JSON.stringify({ ...body, pad: '' });
  const remaining = targetBytes - encoder.encode(base).length;
  // A route bigger than the control profile (only an enqueue) still gets a pad
  // field of a fixed small size, so the body shape does not tell the proxy
  // which action is inside the sealed envelope.
  if (remaining <= 0) return { ...body, pad: 'A'.repeat(MIN_HOP_PAD_BYTES) };
  let pad = '';
  // getRandomValues caps at 65536 bytes per call.
  for (let offset = 0; offset < remaining; offset += 65536) {
    const chunk = new Uint8Array(Math.min(65536, remaining - offset));
    crypto.getRandomValues(chunk);
    for (let index = 0; index < chunk.length; index++) pad += PAD_ALPHABET[chunk[index] & 63];
  }
  return { ...body, pad };
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

/**
 * Wire size of a packet, so an enqueue can use the matching hop profile (same
 * mapping as `packetProfileBytes` in `httpRelay.ts`).
 */
const PACKET_PROFILES = [4096, 16384, 65536];
function packetProfileBytes(packet: string): number | null {
  try {
    const size = base64ToUint8(packet).length;
    return PACKET_PROFILES.includes(size) ? size : null;
  } catch {
    return null;
  }
}

/**
 * Hop body target for one call.
 *
 * Only the sealed envelope is visible at this layer, so `padRoute` reports the
 * size of the route inside it: an enqueue carrying a 64 KiB packet is kept in
 * the matching hop profile instead of overflowing the control size. The relay
 * accepts any of the profiles listed in `ANON_HOP_PADDED_BYTES`.
 */
// Sizes are in bytes and include the sealed-envelope base64 overhead of the
// packet itself (a 65536-byte packet is ~87 KB once base64/JSON wrapped), so
// each profile is the hop control size plus a generous envelope allowance.
const ENQUEUE_HOP_PADDED_BYTES: Record<number, number> = {
  4096: HOP_PADDED_BYTES,
  16384: HOP_PADDED_BYTES + 3 * 16384,
  65536: HOP_PADDED_BYTES + 3 * 65536,
};
function hopTargetFor(_body: Record<string, unknown>, hopPadding: number): number {
  return hopPadding;
}

/**
 * Transport that hides the client IP behind a proxy hop. Poll/ack still go
 * through the proxy so the relay never sees the recipient's address either.
 */
export class ProxyAnonTransport implements AnonTransport {
  private readonly proxies: string[];
  private readonly relayId: string;
  private readonly relayPublicKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly health = new Map<string, ProxyHealth>();
  /** Hop padding for the next send; per instance, never global. */
  private hopPadding = HOP_PADDED_BYTES;

  constructor(config: ProxyConfig) {
    if (!config.relayPublicKey) {
      throw new Error('Proxy mode requires a pinned relay routing public key');
    }
    this.proxies = [config.proxyUrl, ...(config.fallbackProxies || [])]
      .map((url) => normalizeBase(url))
      .filter((url, index, all) => url && all.indexOf(url) === index);
    this.relayId = config.relayId;
    this.relayPublicKey = config.relayPublicKey;
    this.fetchImpl = config.fetchImpl || fetch;
  }

  /** Ordered candidate list: healthy proxies first, cooldowns last. */
  private candidates(): string[] {
    const now = Date.now();
    const healthy: string[] = [];
    const cooling: string[] = [];
    for (const proxy of this.proxies) {
      const state = this.health.get(proxy);
      if (state && state.cooldownUntil > now) cooling.push(proxy);
      else healthy.push(proxy);
    }
    return [...healthy, ...cooling];
  }

  private markFailure(proxy: string): void {
    const state = this.health.get(proxy) || { failures: 0, cooldownUntil: 0 };
    state.failures += 1;
    if (state.failures >= MAX_FAILURES_BEFORE_COOLDOWN) {
      state.cooldownUntil = Date.now() + COOLDOWN_MS;
      state.failures = 0;
    }
    this.health.set(proxy, state);
  }

  private markSuccess(proxy: string): void {
    this.health.set(proxy, { failures: 0, cooldownUntil: 0 });
  }

  /**
   * Sends the sealed envelope through the first working proxy. Failover is
   * transparent: the same opaque relay id and sealed envelope go to each
   * candidate, so a proxy failure never changes what the relay sees.
   */
  private async sendViaProxies<T>(body: Record<string, unknown>): Promise<T | null> {
    // Pad once: every candidate must receive byte-identical bodies, otherwise
    // the length would differ between retries.
    const serialized = JSON.stringify(padHopBody(body, hopTargetFor(body, this.hopPadding)));
    for (const proxy of this.candidates()) {
      try {
        const res = await this.fetchImpl(`${proxy}/api/anon/hop`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: serialized,
        });
        if (!res.ok) {
          this.markFailure(proxy);
          continue;
        }
        const parsed = (await res.json()) as T;
        this.markSuccess(proxy);
        return parsed;
      } catch {
        this.markFailure(proxy);
      }
    }
    return null;
  }

  /**
   * Sends one sealed route command and opens the relay's sealed reply.
   *
   * A6: every command carries a fresh ephemeral reply key, so a proxy hop can
   * neither read poll results nor rewrite them. The reply is returned as an
   * opaque record; callers project it into their own response shape. When the
   * relay answers without a sealed envelope (`null`) or with one that does not
   * open, `sendRoute` reports no answer rather than a fabricated one.
   */
  private async sendRouteRaw(
    route: RoutingRequest,
  ): Promise<Record<string, unknown> | null> {
    // A fresh target per call: an enqueue profile must never leak into the next
    // ack/poll hop body.
    this.hopPadding =
      route.action === 'enqueue'
        ? ENQUEUE_HOP_PADDED_BYTES[packetProfileBytes(route.packet as string)] ?? HOP_PADDED_BYTES
        : HOP_PADDED_BYTES;
    const privateReply = generateRoutingKeyPair();
    // The caller may pin its own reply key (create does); otherwise this send
    // generates one and opens the answer with its private half.
    const replyPrivateKey = route.replyPublicKey ? null : privateReply.privateKey;
    const envelope = await sealRoutingEnvelope(this.relayPublicKey, {
      ...padRoute(route),
      replyPublicKey: route.replyPublicKey ?? privateReply.publicKey,
    } as RoutingRequest);
    const result = await this.sendViaProxies<{
      ok: boolean;
      envelope?: RoutingEnvelope;
      [key: string]: unknown;
    }>({
      relay: this.relayId,
      envelope,
    });
    if (!result) return null;
    // A sealed reply is the authoritative answer. An unsealed one from a relay
    // that does not support reply sealing is only trusted for `create`, where
    // the sealed envelope (not the outer body) carries the credentials anyway.
    if (result.envelope && replyPrivateKey) {
      try {
        const opened = await openRoutingEnvelope(replyPrivateKey, result.envelope);
        return opened as unknown as Record<string, unknown>;
      } catch {
        // A sealed reply that does not open is a proxy substituting its own
        // answer; treat it as no answer instead of trusting the outer body.
        return null;
      }
    }
    // `create` always leaves a reply key inside the route and the relay always
    // seals that answer, so an unsealed body here is not the relay talking.
    return null;
  }

  private async sendRoute<T>(route: RoutingRequest): Promise<T | null> {
    const raw = await this.sendRouteRaw(route);
    return raw ? (raw as unknown as T & Record<string, unknown>) : null;
  }

  /** Ephemeral reply key a caller can pin for a route (A6); generated per send. */
  replyPublicKey?: string;

  async createQueue(ttlMs?: number, pow?: PowChallenge): Promise<CreatedQueue | null> {
    const signing = generateQueueSigningKeyPair();
    // Let sendRouteRaw generate the reply keypair so it can open the sealed response.
    const opened = await this.sendRouteRaw({
      action: 'create',
      ttlMs,
      signingPublicKey: signing.publicKey,
      ...(pow ? { pow } : {}),
    } as RoutingRequest);
    if (!opened) return null;
    try {
      const now = Date.now();
      if (
        opened.action !== 'create' ||
        typeof opened.queueId !== 'string' ||
        !opened.queueId ||
        typeof opened.senderToken !== 'string' ||
        !opened.senderToken ||
        typeof opened.recipientToken !== 'string' ||
        !opened.recipientToken ||
        typeof opened.inviteToken !== 'string' ||
        !opened.inviteToken ||
        !Number.isFinite(opened.expiresAt as number) ||
        !Number.isFinite(opened.iat as number) ||
        (opened.iat as number) < now - 5 * 60 * 1000 ||
        (opened.iat as number) > now + 60 * 1000
      ) {
        return null;
      }
      return {
        queueId: opened.queueId,
        senderToken: opened.senderToken,
        recipientToken: opened.recipientToken,
        expiresAt: opened.expiresAt as number,
        createdAt: Number.isFinite(opened.createdAt as number)
          ? (opened.createdAt as number)
          : undefined,
        signingKey: signing.privateKey,
        signingPublicKey: signing.publicKey,
        inviteToken: opened.inviteToken,
      };
    } catch {
      return null;
    }
  }

  async enqueue(
    queueId: string,
    senderToken: string,
    packet: string,
    signingKey?: string,
    pow?: PowSolution,
    inviteToken?: string,
  ): Promise<EnqueueResult | null> {
    const route: RoutingRequest = {
      action: 'enqueue',
      queueId,
      token: senderToken,
      packet,
      ...(pow ? { pow } : {}),
      ...(inviteToken ? { inviteToken } : {}),
    };
    if (signingKey) Object.assign(route, signQueueCommand(signingKey, {
      action: 'enqueue',
      queueId,
      token: senderToken,
      packet,
      pow,
    }));
    const result = await this.sendRoute<{ ok: boolean; packetId: string; expiresAt: number }>(route);
    if (!result?.packetId) return null;
    return { packetId: result.packetId, expiresAt: result.expiresAt };
  }

  async poll(
    queueId: string,
    recipientToken: string,
    limit = 32,
    signingKey?: string,
  ): Promise<PollResult> {
    const route: RoutingRequest = {
      action: 'poll',
      queueId,
      token: recipientToken,
      limit,
    };
    if (signingKey) Object.assign(route, signQueueCommand(signingKey, {
      action: 'poll',
      queueId,
      token: recipientToken,
      limit,
    }));
    const result = await this.sendRoute<{
      ok: boolean;
      packets: PollResult['packets'];
      nextCursor: string | null;
      relayTime?: number;
      receipt?: string;
    }>(route);
    if (!result) {
      // No answer, or a sealed reply that failed to open: report the failure
      // instead of an empty inbox (A6).
      throw new Error('Relay response failed integrity check');
    }
    return {
      packets: Array.isArray(result.packets) ? result.packets : [],
      nextCursor: result.nextCursor ?? null,
      relayTime: result.relayTime,
      receipt: result.receipt,
    };
  }

  async ack(
    queueId: string,
    recipientToken: string,
    packetIds: string[],
    signingKey?: string,
  ): Promise<boolean> {
    const route: RoutingRequest = {
      action: 'ack',
      queueId,
      token: recipientToken,
      packetIds,
    };
    if (signingKey) Object.assign(route, signQueueCommand(signingKey, {
      action: 'ack',
      queueId,
      token: recipientToken,
      packetIds,
    }));
    const result = await this.sendRoute<{ ok: boolean; receipt?: string }>(route);
    return Boolean(result?.ok);
  }

  async submitAbuseReport(report: AbuseReportSubmission): Promise<boolean> {
    const result = await this.sendRoute<{ ok: boolean }>({
      action: 'report',
      report,
    });
    return result?.ok === true;
  }
}
