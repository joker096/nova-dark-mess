/**
 * Grant daemon for paid channels (docs/paid-channel-key-delivery.md §10).
 *
 * The author's device is the only party that can wrap `K_e`, so a subscription
 * stays `pending_grant` until one of the author's devices is online. This pass
 * picks up pending entitlements, advances a channel with no declared epoch to
 * epoch 1, and re-wraps the current epoch for active subscribers whose stored
 * epoch is stale (a rotation whose envelope upload was interrupted).
 */
import { INITIAL_CHANNEL_EPOCH, deriveChannelEpochKey } from './channelCrypto';
import { wrapEpochKey } from './channelEnvelopes';
import { signChannelEpoch, verifyChannelCertificate } from './channelSigning';
import {
  declareChannelEpoch,
  fetchChannel,
  fetchChannelSubscribers,
  fetchPendingGrants,
  uploadChannelEnvelopes,
} from './paidChannelApi';
import type { UserIdentity } from '../crypto/identity';

export const GRANT_BATCH_SIZE = 500;

export interface GrantTarget {
  fp: string;
  x25519Pub: string;
  reason: 'pending' | 'rotation';
}

export interface GrantRunResult {
  channelId: string;
  epoch: number | null;
  /** No paid epoch, no recipients, or the channel is free. */
  skipped: boolean;
  /** Entitlements still waiting for a key envelope after this pass. */
  pending: number;
  targets: number;
  granted: number;
  failed: { fp: string; reason: string }[];
  rejected: { to?: string; reason: string }[];
}

export interface GrantPassEntry {
  channelId: string;
  result?: GrantRunResult;
  error?: string;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function skipped(channelId: string, epoch: number | null, pending = 0): GrantRunResult {
  return {
    channelId,
    epoch,
    skipped: true,
    pending,
    targets: 0,
    granted: 0,
    failed: [],
    rejected: [],
  };
}

/** One grant pass for a single channel. Throws only on channel-level errors. */
export async function grantChannelPendingEnvelopes(
  identity: UserIdentity,
  channelId: string,
): Promise<GrantRunResult> {
  const channel = await fetchChannel(channelId);
  if (!verifyChannelCertificate(channel.certificate)) {
    throw new Error('Invalid channel certificate');
  }
  if (channel.access !== 'paid') return skipped(channelId, null);

  const [pending, subscribers] = await Promise.all([
    fetchPendingGrants(identity, channelId),
    fetchChannelSubscribers(identity, channelId),
  ]);
  const pendingCount = pending.pending.length;

  let epoch = channel.currentEpoch;
  if (epoch < INITIAL_CHANNEL_EPOCH) {
    // No epoch exists yet: without a key there is nothing to grant. Declaring
    // epoch 1 here is the same signed metadata an author UI would send, and it
    // is idempotent on the server.
    if (pending.pending.length === 0) return skipped(channelId, null, 0);
    await declareChannelEpoch(
      identity,
      channelId,
      signChannelEpoch(identity, channelId, INITIAL_CHANNEL_EPOCH),
    );
    epoch = INITIAL_CHANNEL_EPOCH;
  }

  const now = Date.now();
  const pendingFps = new Set(pending.pending.map((grant) => grant.fp));
  const targets = new Map<string, GrantTarget>();
  for (const grant of pending.pending) {
    targets.set(grant.fp, { fp: grant.fp, x25519Pub: grant.x25519Pub, reason: 'pending' });
  }
  for (const subscriber of subscribers.subscribers) {
    if (subscriber.status !== 'active') continue;
    if (!(subscriber.expiresAt > now)) continue;
    if (subscriber.epoch !== null && subscriber.epoch >= epoch) continue;
    targets.set(subscriber.fp, {
      fp: subscriber.fp,
      x25519Pub: subscriber.x25519Pub,
      reason: 'rotation',
    });
  }

  if (targets.size === 0) return skipped(channelId, epoch, pendingCount);

  const epochKey = deriveChannelEpochKey(identity, channelId, epoch);
  const failed: { fp: string; reason: string }[] = [];
  const prepared: { fp: string; envelope: Awaited<ReturnType<typeof wrapEpochKey>> }[] = [];
  for (const target of targets.values()) {
    try {
      prepared.push({
        fp: target.fp,
        envelope: await wrapEpochKey({
          identity,
          channelId,
          epoch,
          epochKey,
          toFp: target.fp,
          toPublicKey: target.x25519Pub,
        }),
      });
    } catch (error) {
      failed.push({ fp: target.fp, reason: messageOf(error) });
    }
  }

  let granted = 0;
  const rejected: { to?: string; reason: string }[] = [];
  for (let index = 0; index < prepared.length; index += GRANT_BATCH_SIZE) {
    const batch = prepared.slice(index, index + GRANT_BATCH_SIZE).map((entry) => entry.envelope);
    const response = await uploadChannelEnvelopes(identity, channelId, epoch, batch);
    granted += response.stored;
    rejected.push(...response.rejected);
  }

  const failedPending = failed.filter((entry) => pendingFps.has(entry.fp)).length;
  const rejectedPending = rejected.filter(
    (entry) => entry.to !== undefined && pendingFps.has(entry.to),
  ).length;

  return {
    channelId,
    epoch,
    skipped: false,
    pending: failedPending + rejectedPending,
    targets: targets.size,
    granted,
    failed,
    rejected,
  };
}

/** Sequential pass over every owned paid channel; one failure does not stop the rest. */
export async function runGrantPass(
  identity: UserIdentity,
  channelIds: readonly string[],
): Promise<GrantPassEntry[]> {
  const entries: GrantPassEntry[] = [];
  for (const channelId of channelIds) {
    try {
      entries.push({ channelId, result: await grantChannelPendingEnvelopes(identity, channelId) });
    } catch (error) {
      entries.push({ channelId, error: messageOf(error) });
    }
  }
  return entries;
}
