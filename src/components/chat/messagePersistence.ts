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

export function serializeDeletedChatMessageTombstone(messageId: string, storageKey?: string): string {
  if (typeof messageId !== 'string' || messageId.length === 0 || messageId.length > 512 ||
      (storageKey !== undefined && (typeof storageKey !== 'string' || storageKey.length > 8192))) {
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
          (typeof parsed.storageKey !== 'string' || parsed.storageKey.length > 8192))) return null;
    return { id: parsed.id, ...(typeof parsed.storageKey === 'string' ? { storageKey: parsed.storageKey } : {}) };
  } catch {
    return null;
  }
}
