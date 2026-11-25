import { sealMessageAsync, unsealPacketAsync } from '../messaging/sealedSender';
import { isQueueId, isQueueToken } from './ids';
import {
  base64ToUint8,
  decodeFixedPacket,
  encodeFixedPacket,
  profileForPacketSize,
  uint8ToBase64,
} from './packet';
import { isQueuePrivateKey, isQueuePublicKey } from './signing';
import { isInviteToken, isPowChallenge, solvePow, type PowChallenge, type PowSolution } from './spam';
import type { AnonTransport, EnqueueResult, PacketProfile, PollResult } from './types';
import type { AnonInvite } from './invite';
import {
  isAnonInvite,
  isAllowedRelayUrl,
  encodeInvite,
  decodeInvite,
  createInviteUrl,
  parseInviteUrl,
  isNovaInviteUrl,
  INVITE_VERSION,
} from './invite';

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

// Re-export invite functions for backward compatibility
export { isAnonInvite, isAllowedRelayUrl, encodeInvite, decodeInvite, createInviteUrl, parseInviteUrl, isNovaInviteUrl, INVITE_VERSION };

export interface SendAnonOptions {
  /**
   * A5: the sender's Ed25519 queue key. When given, the envelope is version 2
   * and carries a signature the recipient can verify against the invite, so a
   * holder of a leaked sender token cannot inject messages into the thread.
   * Omit only where the recipient has no way to know the sender's key.
   */
  senderKey?: string;
}

export async function sendAnonMessage(
  transport: AnonTransport,
  invite: AnonInvite,
  plaintext: string,
  profile: PacketProfile = 'standard',
  options: SendAnonOptions = {},
): Promise<EnqueueResult | null> {
  const senderKey = options.senderKey ?? invite.signingKey;
  const sealed = await sealMessageAsync(
    invite.recipientPublicKey,
    plaintext,
    isQueuePrivateKey(senderKey) ? { privateKey: senderKey } : undefined,
  );
  const json = JSON.stringify(sealed);
  const bytes = new TextEncoder().encode(json);
  const packet = encodeFixedPacket(bytes, profile);
  const payload = uint8ToBase64(packet);
  const pow = await solutionFor(invite);
  return transport.enqueue(
    invite.queueId,
    invite.senderToken,
    payload,
    invite.signingKey,
    pow,
    invite.inviteToken,
  );
}

export async function receiveAnonMessages(
  transport: AnonTransport,
  queueId: string,
  recipientToken: string,
  recipientPrivateKey: string,
  limit = 32,
  signingKey?: string,
  options: ReceiveAnonOptions = {},
  recipientPublicKey?: string,
): Promise<string[]> {
  const received = await receiveAnonPackets(
    transport,
    queueId,
    recipientToken,
    recipientPrivateKey,
    limit,
    signingKey,
    options,
    recipientPublicKey,
  );
  if (received.length > 0) {
    await transport.ack(
      queueId,
      recipientToken,
      received.map(({ packetId }) => packetId),
      signingKey,
    );
  }
  return received.map(({ body }) => body);
}

export interface ReceivedAnonPacket {
  packetId: string;
  body: string;
  /** Padding profile the packet was framed with, recovered from its length. */
  profile: PacketProfile;
  /**
   * Sender key proven by a v2 sealed envelope, or null for a legacy packet.
   * `null` is not "no sender": older clients could not authenticate at all.
   */
  senderKey: string | null;
}

export interface ReceiveAnonOptions {
  /**
   * Acknowledge packets that cannot be decoded so they leave the queue instead
   * of sitting there until the TTL. Defaults to off: acknowledging is what
   * permanently deletes a packet from the relay, so callers opt in.
   */
  ackUndecodable?: boolean;
  /**
   * A5: when set, a v2 envelope is only returned if its sender key matches (so
   * a contact's thread only accepts packets signed by the contact), and
   * envelopes from an old client that carry no signature are dropped as
   * `unauthenticated` instead of being shown.
   */
  expectSenderKey?: string;
}

/**
 * Why a packet was dropped. Only `undecodable` packets may be acknowledged
 * without showing them to the user:
 *
 * - `undecodable`: not a Nova packet at all (truncated, wrong padding, foreign
 *   traffic). Nothing can ever be recovered from it, so keeping it only fills
 *   the queue.
 * - `unreadable`: a well-formed sealed packet this key cannot open. It may still
 *   belong to another recipient or an older identity, so it must stay queued
 *   until the TTL instead of being destroyed.
 */
export type DroppedPacketReason = 'undecodable' | 'unreadable' | 'unauthenticated';

export interface DroppedAnonPacket {
  packetId: string;
  reason: DroppedPacketReason;
  profile?: PacketProfile;
}

export interface AnonReceiveResult {
  packets: ReceivedAnonPacket[];
  /** Packets that were polled but not returned, with the reason. */
  dropped: DroppedAnonPacket[];
}

export async function receiveAnonPackets(
  transport: AnonTransport,
  queueId: string,
  recipientToken: string,
  recipientPrivateKey: string,
  limit = 32,
  signingKey?: string,
  options: ReceiveAnonOptions = {},
  recipientPublicKey?: string,
): Promise<ReceivedAnonPacket[]> {
  const { packets } = await receiveAnonPacketsDetailed(
    transport,
    queueId,
    recipientToken,
    recipientPrivateKey,
    limit,
    signingKey,
    options,
    recipientPublicKey,
  );
  return packets;
}

/**
 * Same as `receiveAnonPackets`, plus the list of dropped packets. Use this when
 * the caller needs to tell the user that something was unreadable.
 */
export async function receiveAnonPacketsDetailed(
  transport: AnonTransport,
  queueId: string,
  recipientToken: string,
  recipientPrivateKey: string,
  limit = 32,
  signingKey?: string,
  options: ReceiveAnonOptions = {},
  recipientPublicKey?: string,
): Promise<AnonReceiveResult> {
  const polled = await transport.poll(queueId, recipientToken, limit, signingKey);
  const packets = (polled as PollResult).packets || [];
  const messages: ReceivedAnonPacket[] = [];
  const dropped: DroppedAnonPacket[] = [];

  for (const packet of packets) {
    let bytes: Uint8Array;
    let profile: PacketProfile;
    let jsonBytes: Uint8Array;
    try {
      bytes = base64ToUint8(packet.payload);
      // Senders pick the profile per payload (files use 'large'), so the
      // receiver must derive it from the length instead of assuming 'standard'.
      profile = profileForPacketSize(bytes.length);
      jsonBytes = decodeFixedPacket(bytes, profile);
    } catch {
      dropped.push({ packetId: packet.packetId, reason: 'undecodable' });
      continue;
    }

    try {
      const json = new TextDecoder().decode(jsonBytes);
      const sealed = JSON.parse(json);
      // `unsealPacketAsync` both opens the packet and verifies the v2 sender
      // signature. A packet whose signature fails throws here and never reaches
      // the caller, so a forged/injected message cannot be displayed.
      const opened = await unsealPacketAsync(
        recipientPrivateKey,
        recipientPublicKey,
        sealed,
      );
      const expected = options.expectSenderKey;
      if (expected !== undefined) {
        if (opened.signerPublicKey === null || opened.signerPublicKey !== expected) {
          // Either an old client without authentication or a key that is not the
          // contact's: show nothing. Keep it queued like `unreadable`, because
          // the packet may belong to another recipient.
          dropped.push({ packetId: packet.packetId, reason: 'unauthenticated', profile });
          continue;
        }
      }
      messages.push({
        packetId: packet.packetId,
        body: opened.body,
        profile,
        senderKey: opened.signerPublicKey,
      });
    } catch {
      // Shaped like a Nova packet but this key cannot open it: leave it for the
      // TTL so a co-recipient or a later identity can still read it.
      dropped.push({ packetId: packet.packetId, reason: 'unreadable', profile });
    }
  }

  if (options.ackUndecodable) {
    const undecodableIds = dropped
      .filter((packet) => packet.reason === 'undecodable')
      .map((packet) => packet.packetId);
    if (undecodableIds.length > 0) {
      await transport.ack(queueId, recipientToken, undecodableIds, signingKey);
    }
  }

  return { packets: messages, dropped };
}
