import {
  generateRoutingKeyPair,
  openRoutingEnvelope,
  sealRoutingEnvelope,
  type RoutingCreateResponse,
  type RoutingEnvelope,
  type RoutingRequest,
} from './routing';
import { generateQueueSigningKeyPair, signQueueCommand } from './signing';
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
  fetchImpl?: typeof fetch;
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

async function postJson<T>(config: ProxyConfig, path: string, body: unknown): Promise<T | null> {
  const fetchFn = config.fetchImpl || fetch;
  try {
    const res = await fetchFn(`${normalizeBase(config.proxyUrl)}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Transport that hides the client IP behind a proxy hop. Poll/ack still go
 * through the proxy so the relay never sees the recipient's address either.
 */
export class ProxyAnonTransport implements AnonTransport {
  private readonly config: ProxyConfig;

  constructor(config: ProxyConfig) {
    if (!config.relayPublicKey) {
      throw new Error('Proxy mode requires a pinned relay routing public key');
    }
    this.config = config;
  }

  private async sendRoute<T>(route: RoutingRequest): Promise<T | null> {
    const envelope = await sealRoutingEnvelope(this.config.relayPublicKey, route);
    return postJson<T>(this.config, '/api/anon/hop', {
      relay: this.config.relayId,
      envelope,
    });
  }

  async createQueue(ttlMs?: number, pow?: PowChallenge): Promise<CreatedQueue | null> {
    const reply = generateRoutingKeyPair();
    const signing = generateQueueSigningKeyPair();
    const result = await this.sendRoute<{ ok: boolean; envelope: RoutingEnvelope }>({
      action: 'create',
      ttlMs,
      replyPublicKey: reply.publicKey,
      signingPublicKey: signing.publicKey,
      ...(pow ? { pow } : {}),
    });
    if (!result?.envelope) return null;
    try {
      const opened = await openRoutingEnvelope<RoutingCreateResponse>(reply.privateKey, result.envelope);
      const now = Date.now();
      if (
        opened.action !== 'create' ||
        !opened.queueId ||
        !opened.senderToken ||
        !opened.recipientToken ||
        !Number.isFinite(opened.expiresAt) ||
        opened.iat < now - 5 * 60 * 1000 ||
        opened.iat > now + 60 * 1000
      ) {
        return null;
      }
      return {
        queueId: opened.queueId,
        senderToken: opened.senderToken,
        recipientToken: opened.recipientToken,
        expiresAt: opened.expiresAt,
        signingKey: signing.privateKey,
        signingPublicKey: signing.publicKey,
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
  ): Promise<EnqueueResult | null> {
    const route: RoutingRequest = {
      action: 'enqueue',
      queueId,
      token: senderToken,
      packet,
      ...(pow ? { pow } : {}),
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
    }>(route);
    return {
      packets: Array.isArray(result?.packets) ? result.packets : [],
      nextCursor: result?.nextCursor ?? null,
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
    const result = await this.sendRoute<{ ok: boolean }>(route);
    return Boolean(result?.ok);
  }
}
