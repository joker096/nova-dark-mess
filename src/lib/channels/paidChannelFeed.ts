/**
 * Subscriber-side feed: fetch post ciphertext from the server, unwrap the epoch
 * key and decrypt in memory (docs/paid-channel-key-delivery.md §10, §13).
 *
 * Records that cannot be opened (wrong/missing envelope, tampered signature)
 * are dropped and counted: a single bad post must not blank the whole feed.
 */
import type { ChannelPost } from '../../types/messenger';
import { openChannelPostWithEpochKey } from './channelCrypto';
import { fetchChannel, fetchChannelPosts, type ChannelPublicInfo } from './paidChannelApi';
import { verifyChannelCertificate } from './channelSigning';

export interface PaidChannelFeed {
  channel: ChannelPublicInfo;
  posts: ChannelPost[];
  /** Posts the client could not decrypt or verify. */
  unreadable: number;
}

export interface LoadPaidChannelFeedOptions {
  channelId: string;
  /** Active entitlement token. */
  token: string;
  /** Returns `K_e` for an epoch (key envelope), or null when unavailable. */
  unlockEpoch: (epoch: number) => Promise<Uint8Array | null>;
  since?: number;
  limit?: number;
}

export async function loadPaidChannelFeed(
  options: LoadPaidChannelFeedOptions,
): Promise<PaidChannelFeed> {
  const [channel, page] = await Promise.all([
    fetchChannel(options.channelId),
    fetchChannelPosts(options.channelId, {
      token: options.token,
      since: options.since,
      limit: options.limit,
    }),
  ]);
  if (!verifyChannelCertificate(channel.certificate)) {
    throw new Error('Invalid channel certificate');
  }

  const epochKeys = new Map<number, Uint8Array | null>();
  const posts: ChannelPost[] = [];
  let unreadable = 0;

  for (const post of page.posts) {
    const epoch = post.e;
    if (!post.enc || typeof epoch !== 'number') {
      // A plaintext preview post inside a paid feed is already readable.
      posts.push(post);
      continue;
    }
    if (!epochKeys.has(epoch)) {
      epochKeys.set(epoch, await options.unlockEpoch(epoch));
    }
    const epochKey = epochKeys.get(epoch);
    const opened = epochKey
      ? await openChannelPostWithEpochKey(post, epochKey, channel.certificate.signingPub)
      : null;
    if (opened) posts.push(opened);
    else unreadable += 1;
  }

  posts.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return { channel, posts, unreadable };
}
