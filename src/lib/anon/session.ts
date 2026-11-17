import { sealMessageAsync, unsealMessageAsync } from '../messaging/sealedSender';
import { isQueueId, isQueueToken } from './ids';
import { base64ToUint8, decodeFixedPacket, encodeFixedPacket, uint8ToBase64 } from './packet';
import { isQueuePrivateKey } from './signing';
import { isPowChallenge, solvePow, type PowChallenge, type PowSolution } from './spam';
import type { AnonTransport, EnqueueResult, PollResult } from './types';

export interface AnonInvite {
  v: 1;
  relayUrl: string;
  queueId: string;
  senderToken: string;
  signingKey: string;
  recipientPublicKey: string;
  expiresAt: number;
  /** Optional first-contact proof-of-work required by the relay. */
  pow?: PowChallenge;
}

const solvedPow = new Map<string, PowSolution>();

function powCacheKey(invite: AnonInvite): string {
  return `${invite.queueId}:${invite.pow?.challenge}:${invite.pow?.difficulty}`;
}

async function solutionFor(invite: AnonInvite): Promise<PowSolution | undefined> {
  if (!invite.pow) return undefined;
  const key = powCacheKey(invite);
  const existing = solvedPow.get(key);
  if (existing) return existing;
  const solution = await solvePow(invite.pow);
  solvedPow.set(key, solution);
  return solution;
}

export function clearPowCache(): void {
  solvedPow.clear();
}

export function isAllowedRelayUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:') return true;
    if (url.protocol !== 'http:') return false;
    return url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  } catch {
    return false;
  }
}

export function isAnonInvite(value: unknown): value is AnonInvite {
  if (!value || typeof value !== 'object') return false;
  const invite = value as Partial<AnonInvite>;
  if (
    invite.v !== 1 ||
    typeof invite.relayUrl !== 'string' ||
    !isAllowedRelayUrl(invite.relayUrl) ||
    typeof invite.queueId !== 'string' ||
    !isQueueId(invite.queueId) ||
    typeof invite.senderToken !== 'string' ||
    !isQueueToken(invite.senderToken) ||
    !isQueuePrivateKey(invite.signingKey) ||
    typeof invite.recipientPublicKey !== 'string' ||
    invite.recipientPublicKey.length < 40 ||
    typeof invite.expiresAt !== 'number' ||
    !Number.isFinite(invite.expiresAt) ||
    invite.expiresAt <= Date.now() ||
    (invite.pow !== undefined && !isPowChallenge(invite.pow))
  ) {
    return false;
  }
  try {
    return atob(invite.recipientPublicKey).length === 32;
  } catch {
    return false;
  }
}

export function encodeInvite(invite: AnonInvite): string {
  return btoa(JSON.stringify(invite))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function decodeInvite(code: string): AnonInvite | null {
  try {
    const padded = code.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((code.length + 3) % 4);
    const json = atob(padded);
    const parsed = JSON.parse(json) as unknown;
    return isAnonInvite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function sendAnonMessage(
  transport: AnonTransport,
  invite: AnonInvite,
  plaintext: string,
): Promise<EnqueueResult | null> {
  const sealed = await sealMessageAsync(invite.recipientPublicKey, plaintext);
  const json = JSON.stringify(sealed);
  const bytes = new TextEncoder().encode(json);
  const packet = encodeFixedPacket(bytes, 'standard');
  const payload = uint8ToBase64(packet);
  const pow = await solutionFor(invite);
  return transport.enqueue(invite.queueId, invite.senderToken, payload, invite.signingKey, pow);
}

export async function receiveAnonMessages(
  transport: AnonTransport,
  queueId: string,
  recipientToken: string,
  recipientPrivateKey: string,
  limit = 32,
  signingKey?: string,
): Promise<string[]> {
  const polled = await transport.poll(queueId, recipientToken, limit, signingKey);
  const packets = (polled as PollResult).packets || [];
  const messages: string[] = [];
  const ackIds: string[] = [];
  for (const packet of packets) {
    try {
      const bytes = base64ToUint8(packet.payload);
      const jsonBytes = decodeFixedPacket(bytes, 'standard');
      const json = new TextDecoder().decode(jsonBytes);
      const sealed = JSON.parse(json);
      const plaintext = await unsealMessageAsync(recipientPrivateKey, sealed);
      messages.push(plaintext);
      ackIds.push(packet.packetId);
    } catch {
      // Skip malformed packets; leave them for TTL cleanup.
    }
  }
  if (ackIds.length > 0) {
    await transport.ack(queueId, recipientToken, ackIds, signingKey);
  }
  return messages;
}
