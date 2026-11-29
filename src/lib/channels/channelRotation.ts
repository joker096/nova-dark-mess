/**
 * Epoch rotation and revocation for paid channels
 * (docs/paid-channel-key-delivery.md §7, §10).
 *
 * Order matters: the new epoch is announced, then the new `K_e` is wrapped for
 * every active subscriber and uploaded, and only a complete rotation is safe to
 * publish against. If anything fails the caller must not post with the new
 * epoch; re-running with `epoch: currentEpoch` redistributes the same key.
 */
import { deriveChannelEpochKey } from './channelCrypto';
import { wrapEpochKey } from './channelEnvelopes';
import { signChannelEpoch, verifyChannelCertificate } from './channelSigning';
import {
  declareChannelEpoch,
  fetchChannel,
  fetchChannelSubscribers,
  revokeChannelAccess,
  uploadChannelEnvelopes,
  type ChannelSubscriber,
} from './paidChannelApi';
import type { UserIdentity } from '../crypto/identity';

export const ROTATION_BATCH_SIZE = 500;

export interface EpochRotationResult {
  epoch: number;
  /** Active, unexpired subscribers the key was wrapped for. */
  subscribers: number;
  /** Envelopes the server accepted. */
  granted: number;
  /** Envelopes that could not be built locally. */
  failed: { fp: string; reason: string }[];
  /** Envelopes the server refused (bad entitlement, size, signature). */
  rejected: { to?: string; reason: string }[];
  /** True only when every active subscriber got the new key. */
  complete: boolean;
}

export interface RotateEpochOptions {
  /**
   * Epoch to distribute. Defaults to `currentEpoch + 1`; pass `currentEpoch`
   * to retry a rotation whose upload failed halfway.
   */
  epoch?: number;
  /** Pre-generated epoch key (stage 2 will pass a random one). */
  epochKey?: Uint8Array;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function rotateChannelEpoch(
  identity: UserIdentity,
  channelId: string,
  options: RotateEpochOptions = {},
): Promise<EpochRotationResult> {
  const channel = await fetchChannel(channelId);
  if (!verifyChannelCertificate(channel.certificate)) {
    throw new Error('Invalid channel certificate');
  }

  const epoch = options.epoch ?? channel.currentEpoch + 1;
  if (!Number.isInteger(epoch) || epoch < 1) throw new Error('Invalid channel epoch');
  if (epoch !== channel.currentEpoch && epoch < channel.currentEpoch) {
    throw new Error('Epoch cannot move backwards');
  }
  if (epoch > channel.currentEpoch + 1) {
    throw new Error('Epochs must be declared one at a time');
  }

  const epochKey = options.epochKey ?? deriveChannelEpochKey(identity, channelId, epoch);
  if (epochKey.length !== 32) throw new Error('Invalid channel epoch key');

  // 1. Announce the epoch. The server accepts envelopes only for declared
  //    epochs, and this call is idempotent for the current epoch.
  const meta = signChannelEpoch(identity, channelId, epoch);
  await declareChannelEpoch(identity, channelId, meta);

  // 2. Wrap the key for active subscribers only: revoked and expired
  //    entitlements must not receive it.
  const now = Date.now();
  const { subscribers } = await fetchChannelSubscribers(identity, channelId);
  const active: ChannelSubscriber[] = subscribers.filter(
    (subscriber) => subscriber.status === 'active' && subscriber.expiresAt > now,
  );

  const failed: { fp: string; reason: string }[] = [];
  const prepared: { fp: string; envelope: Awaited<ReturnType<typeof wrapEpochKey>> }[] = [];
  for (const subscriber of active) {
    try {
      prepared.push({
        fp: subscriber.fp,
        envelope: await wrapEpochKey({
          identity,
          channelId,
          epoch,
          epochKey,
          toFp: subscriber.fp,
          toPublicKey: subscriber.x25519Pub,
        }),
      });
    } catch (error) {
      failed.push({ fp: subscriber.fp, reason: messageOf(error) });
    }
  }

  // 3. Upload in server-sized batches.
  let granted = 0;
  const rejected: { to?: string; reason: string }[] = [];
  for (let index = 0; index < prepared.length; index += ROTATION_BATCH_SIZE) {
    const batch = prepared
      .slice(index, index + ROTATION_BATCH_SIZE)
      .map((entry) => entry.envelope);
    const result = await uploadChannelEnvelopes(identity, channelId, epoch, batch);
    granted += result.stored;
    rejected.push(...result.rejected);
  }

  return {
    epoch,
    subscribers: active.length,
    granted,
    failed,
    rejected,
    complete: failed.length === 0 && rejected.length === 0 && granted === active.length,
  };
}

export interface RevokeSubscriberResult {
  revoked: true;
  rotation: EpochRotationResult | null;
}

/**
 * Revokes a subscriber and (by default) rotates the epoch, so the revoked
 * fingerprint cannot read posts published after the revocation. Content the
 * subscriber already decrypted stays readable on their device — that is
 * documented as an inherent limit, not fixed here.
 */
export async function revokeChannelSubscriber(
  identity: UserIdentity,
  channelId: string,
  fingerprint: string,
  options: { rotate?: boolean } = {},
): Promise<RevokeSubscriberResult> {
  await revokeChannelAccess(identity, channelId, fingerprint);
  if (options.rotate === false) return { revoked: true, rotation: null };
  const rotation = await rotateChannelEpoch(identity, channelId);
  return { revoked: true, rotation };
}
