import type { ChatMessage } from '../../types/messenger';

/** Parse only the versioned, validated chat-view envelope stored on-device. */
export function parsePersistedChatMessage(raw: string): ChatMessage | null {
  try {
    const parsed = JSON.parse(raw) as { kind?: unknown; message?: unknown };
    if (parsed?.kind !== 'chat-message-v1' || !parsed.message || typeof parsed.message !== 'object') {
      return null;
    }
    const message = parsed.message as Partial<ChatMessage>;
    if (
      typeof message.id !== 'string' ||
      (message.senderId !== 'me' && message.senderId !== 'other') ||
      typeof message.time !== 'string'
    ) {
      return null;
    }
    return message as ChatMessage;
  } catch {
    return null;
  }
}


/**
 * A durable deletion marker occupies the same encrypted-message key as the
 * original message. Readers intentionally ignore this envelope, so a failed
 * attachment cleanup cannot make the deleted message reappear after restart.
 */
export interface DeletedChatMessageTombstone {
  id: string;
  storageKey?: string;
}

function isValidDeletedAttachmentStorageKey(storageKey: string): boolean {
  if (typeof storageKey !== 'string' || storageKey.length === 0) return false;
  if (storageKey.startsWith('received_attachment_v1:') || storageKey.startsWith('received_attachment_v2:')) {
    return storageKey.length <= 256 && storageKey.indexOf(':') !== storageKey.length - 1;
  }
  if (!storageKey.startsWith('received_attachment_v3:') || storageKey.length > 8192) return false;
  const identity = storageKey.slice('received_attachment_v3:'.length);
  const separator = identity.indexOf(':');
  if (separator <= 0 || separator === identity.length - 1) return false;
  try {
    const chatId = decodeURIComponent(identity.slice(0, separator));
    const transferId = decodeURIComponent(identity.slice(separator + 1));
    return chatId.length > 0 && chatId.length <= 512 && transferId.length > 0 && transferId.length <= 128 &&
      encodeURIComponent(chatId) === identity.slice(0, separator) &&
      encodeURIComponent(transferId) === identity.slice(separator + 1);
  } catch {
    return false;
  }
}

export function serializeDeletedChatMessageTombstone(messageId: string, storageKey?: string): string {
  if (typeof messageId !== 'string' || messageId.length === 0 || messageId.length > 512 ||
      (storageKey !== undefined && !isValidDeletedAttachmentStorageKey(storageKey))) {
    throw new Error('Invalid deleted message tombstone');
  }
  return JSON.stringify({ kind: 'chat-message-deleted-v1', id: messageId, storageKey });
}

export function parseDeletedChatMessageTombstone(raw: string): DeletedChatMessageTombstone | null {
  try {
    const parsed = JSON.parse(raw) as { kind?: unknown; id?: unknown; storageKey?: unknown };
    if (parsed?.kind !== 'chat-message-deleted-v1' || typeof parsed.id !== 'string' ||
        parsed.id.length === 0 || parsed.id.length > 512 ||
        (parsed.storageKey !== undefined &&
          !isValidDeletedAttachmentStorageKey(parsed.storageKey as string))) return null;
    return { id: parsed.id, ...(typeof parsed.storageKey === 'string' ? { storageKey: parsed.storageKey } : {}) };
  } catch {
    return null;
  }
}
