/**
 * Author-side publishing: seal the owner's posts and upload only ciphertext
 * (docs/paid-channel-key-delivery.md §9, §11.2).
 *
 * Uploads are deduplicated by a content key kept in memory, so a reaction or a
 * pin does not re-encrypt and re-upload the whole channel. Deletions propagate
 * as `DELETE /api/channels/:id/posts/:postId`.
 */
import type { ChannelPost } from '../../types/messenger';
import type { UserIdentity } from '../crypto/identity';
import { canSealChannelPosts, isSealedChannelPost, sealOwnedChannelPosts } from './channelCrypto';
import { deleteChannelPost, uploadChannelPosts } from './paidChannelApi';

export interface PublishOwnedPostsResult {
  uploaded: number;
  deleted: number;
  rejected: number;
}

const EMPTY_RESULT: PublishOwnedPostsResult = { uploaded: 0, deleted: 0, rejected: 0 };

/** postId → content key of the version the server has. */
const syncedByChannel = new Map<string, Map<string, string>>();
const queues = new Map<string, Promise<void>>();

function contentKey(post: ChannelPost): string {
  return JSON.stringify({
    title: post.title,
    text: post.text,
    image: post.image,
    images: post.images,
    imageBadge: post.imageBadge,
    video: post.video,
    videoThumbnail: post.videoThumbnail,
    videoDuration: post.videoDuration,
    poll: post.poll,
    sticker: post.sticker,
    comments: post.comments,
    createdAt: post.createdAt,
    scheduledFor: post.scheduledFor,
    isPinned: post.isPinned ?? false,
    authorName: post.authorName,
  });
}

async function publish(
  identity: UserIdentity,
  channelId: string,
  posts: readonly ChannelPost[],
  epoch?: number,
): Promise<PublishOwnedPostsResult> {
  const synced = syncedByChannel.get(channelId) ?? new Map<string, string>();
  syncedByChannel.set(channelId, synced);

  const plainPosts = posts.filter((post) => !isSealedChannelPost(post));
  const present = new Set(plainPosts.map((post) => post.id));

  let deleted = 0;
  for (const postId of [...synced.keys()]) {
    if (present.has(postId)) continue;
    await deleteChannelPost(identity, channelId, postId);
    synced.delete(postId);
    deleted += 1;
  }

  const changed = plainPosts.filter((post) => synced.get(post.id) !== contentKey(post));
  if (changed.length === 0) return { ...EMPTY_RESULT, deleted };

  const epochs = new Map<string, number>();
  if (typeof epoch === 'number') epochs.set(channelId, epoch);
  const sealed = await sealOwnedChannelPosts(changed, new Set([channelId]), identity, epochs);
  const uploadable = sealed.filter(isSealedChannelPost);
  if (uploadable.length === 0) return { ...EMPTY_RESULT, deleted };

  const response = await uploadChannelPosts(identity, channelId, uploadable);
  const rejectedIds = new Set(response.rejected.map((entry) => entry.id));
  for (const post of changed) {
    if (!rejectedIds.has(post.id)) synced.set(post.id, contentKey(post));
  }
  return { uploaded: response.stored, deleted, rejected: response.rejected.length };
}

/**
 * Publishes the current plaintext snapshot of an owned channel. Calls are
 * serialized per channel, so a burst of edits cannot interleave uploads.
 */
export function publishOwnedChannelPosts(
  identity: unknown,
  channelId: string,
  posts: readonly ChannelPost[],
  /** Channel epoch at publish time; new posts are sealed with it. */
  epoch?: number,
): Promise<PublishOwnedPostsResult> {
  if (!canSealChannelPosts(identity)) return Promise.resolve(EMPTY_RESULT);

  const previous = queues.get(channelId) ?? Promise.resolve();
  const run = previous
    .catch(() => undefined)
    .then(() => publish(identity, channelId, posts, epoch));
  queues.set(
    channelId,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

/** Test/account-switch hook: forget what the server is believed to have. */
export function resetOwnedChannelSync(channelId?: string): void {
  if (channelId) syncedByChannel.delete(channelId);
  else syncedByChannel.clear();
}
