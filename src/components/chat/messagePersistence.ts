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
