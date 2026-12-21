/**
 * Builds the local global-search index from already-loaded chats, channels and
 * their message/post history. Nothing leaves the device.
 */

import { ChannelInfo, ChannelPost, ChatItem, ChatMessage } from '../../types/messenger';
import type { GlobalSearchItem, GlobalSearchKind } from './globalSearch';

export interface SearchIndexInput {
  chats?: ChatItem[];
  histories?: Record<string, ChatMessage[]>;
  channels?: ChannelInfo[];
  posts?: ChannelPost[];
  /** Restrict work and memory to the result kinds consumed by the caller. */
  kinds?: GlobalSearchKind[];
}

function messageSearchText(message: ChatMessage): string {
  const parts: string[] = [];
  if (message.text) parts.push(message.text);
  if (message.pinnedNote) parts.push(message.pinnedNote);
  if (message.document) parts.push(message.document.name);
  if (message.poll) {
    parts.push(message.poll.question);
    for (const option of message.poll.options) parts.push(option.text);
  }
  if (message.location) {
    parts.push(message.location.title);
    if (message.location.address) parts.push(message.location.address);
  }
  if (message.sticker) parts.push(message.sticker.name, message.sticker.packName);
  if (message.voiceNote) parts.push('voice message audio');
  if (message.images?.length) parts.push('photo image picture');
  if (message.replyTo?.text) parts.push(message.replyTo.text);
  return parts.join(' ');
}

function postSearchText(post: ChannelPost): string {
  const parts = [post.title, post.text];
  if (post.poll) {
    parts.push(post.poll.question);
    for (const option of post.poll.options) parts.push(option.text);
  }
  if (post.sticker) parts.push(post.sticker.name, post.sticker.packName);
  for (const comment of post.comments ?? []) parts.push(comment.text);
  if (post.image) parts.push('photo image picture');
  return parts.filter(Boolean).join(' ');
}

function* iterateGlobalSearchIndex(input: SearchIndexInput): Generator<GlobalSearchItem[]> {
  const chatById = new Map((input.chats ?? []).map((chat) => [chat.id, chat]));
  const channelById = new Map((input.channels ?? []).map((channel) => [channel.id, channel]));
  const includesKind = (kind: GlobalSearchKind) => !input.kinds || input.kinds.includes(kind);
  const includeMessages = includesKind('message');
  const includeMedia = includesKind('media');
  const includeFiles = includesKind('file');
  const includePosts = includesKind('channel-post');

  for (const [chatId, messages] of Object.entries(input.histories ?? {})) {
    const chat = chatById.get(chatId);
    const chatName = chat?.name ?? chatId;

    for (const message of messages) {
      const batch: GlobalSearchItem[] = [];
      if (message.deleted || message.wiped) {
        yield batch;
        continue;
      }
      if (!includeMessages && !(includeMedia && message.images?.length) && !(includeFiles && message.document)) {
        yield batch;
        continue;
      }
      const text = messageSearchText(message).trim();
      if (!text) {
        yield batch;
        continue;
      }

      if (includeMessages) batch.push({
        id: `chat:${chatId}:${message.id}`,
        chatId,
        chatName,
        chatAvatar: chat?.avatar,
        kind: 'message',
        text,
        senderName: message.senderId === 'me' ? 'You' : undefined,
        time: message.time,
      });

      if (includeMedia && message.images?.length) batch.push({
        id: `media:${chatId}:${message.id}`,
        chatId,
        chatName,
        chatAvatar: chat?.avatar,
        kind: 'media',
        text,
        time: message.time,
      });

      if (includeFiles && message.document) batch.push({
        id: `file:${chatId}:${message.id}`,
        chatId,
        chatName,
        chatAvatar: chat?.avatar,
        kind: 'file',
        text,
        time: message.time,
      });

      yield batch;
    }
  }

  if (includePosts) for (const post of input.posts ?? []) {
    const channelId = post.channelId ?? 'channels';
    const channel = channelById.get(channelId);
    const text = postSearchText(post).trim();
    yield text ? [{
      id: `post:${post.id}`,
      chatId: channelId,
      chatName: channel?.name ?? 'Channel',
      chatAvatar: channel?.avatar,
      kind: 'channel-post',
      text,
      senderName: post.authorName,
      time: post.time,
      timestamp: post.createdAt,
    }] : [];
  }
}

export function buildGlobalSearchIndex(input: SearchIndexInput): GlobalSearchItem[] {
  const items: GlobalSearchItem[] = [];
  for (const batch of iterateGlobalSearchIndex(input)) {
    items.push(...batch);
  }
  return items;
}

export interface AsyncSearchIndexBuildOptions {
  /** Yield to the UI event loop after this many messages/posts. */
  batchSize?: number;
  /** Cancel a build when the query is cleared or the screen is unmounted. */
  signal?: AbortSignal;
  /** Injectable scheduler for deterministic tests. */
  yieldControl?: () => Promise<void>;
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Builds the same local search index as buildGlobalSearchIndex, but yields
 * periodically so large histories cannot monopolize the WebView event loop
 * while the user types into a controlled input.
 */
export async function buildGlobalSearchIndexAsync(
  input: SearchIndexInput,
  options: AsyncSearchIndexBuildOptions = {},
): Promise<GlobalSearchItem[]> {
  const batchSize = Math.max(1, Math.floor(options.batchSize ?? 128));
  const yieldControl = options.yieldControl ?? yieldToEventLoop;
  const items: GlobalSearchItem[] = [];
  let processed = 0;

  for (const batch of iterateGlobalSearchIndex(input)) {
    if (options.signal?.aborted) return [];
    items.push(...batch);
    processed += 1;
    if (processed % batchSize === 0) {
      await yieldControl();
      if (options.signal?.aborted) return [];
    }
  }

  return options.signal?.aborted ? [] : items;
}
