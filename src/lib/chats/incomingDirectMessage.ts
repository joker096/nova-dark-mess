import type { ChatMessage } from '../../types/messenger';
import { chatRepository } from './chatRepository';
import { dbInstance } from '../storage/db';

export function resolveIncomingDirectChatId(
  fromFingerprint: string,
  peerFingerprintsByChat: Record<string, string>,
): string | null {
  const mappedChatId = Object.entries(peerFingerprintsByChat)
    .find(([, fingerprint]) => fingerprint === fromFingerprint)?.[0];
  if (mappedChatId) return mappedChatId;

  // Direct contacts use their canonical fingerprint as the chat ID. This
  // fallback is essential before ChatScreen has mounted and populated the map.
  return chatRepository.getChat(fromFingerprint)?.type === 'direct'
    ? fromFingerprint
    : null;
}

export interface IncomingDirectMessageEvent {
  chatId: string;
  fromFingerprint: string;
  message: ChatMessage;
}

function createMessageId(now: number): string {
  const randomId = globalThis.crypto?.randomUUID?.();
  return `p2p-${randomId ?? `${now}-${Math.random().toString(36).slice(2)}`}`;
}

/**
 * Persist a decrypted inbound P2P message before notifying any mounted screen.
 * The app-level receiver owns durability; ChatScreen is only a presentation
 * subscriber and may not be mounted while this message arrives.
 */
export async function persistIncomingDirectMessage(
  chatId: string,
  fromFingerprint: string,
  text: string,
  updatedSession: unknown,
  updatedPreKeyStore?: unknown,
): Promise<ChatMessage> {
  if (!dbInstance.isReady()) {
    throw new Error('Encrypted vault is unavailable; incoming message was not persisted.');
  }

  const createdAt = Date.now();
  const message: ChatMessage = {
    id: createMessageId(createdAt),
    senderId: 'other',
    text,
    time: new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt,
    isRead: false,
  };

  // Commit to encrypted storage first. Never announce a message to the UI as
  // received when its durable encrypted write has failed.
  await dbInstance.saveEncryptedMessageWithSessionKey(
    chatId,
    message.id,
    JSON.stringify({ kind: 'chat-message-v1', message }),
    `p2p:${fromFingerprint}`,
    updatedSession,
    undefined,
    updatedPreKeyStore,
  );
  chatRepository.appendMessages(chatId, [message]);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<IncomingDirectMessageEvent>('nova:p2p:message', {
      detail: { chatId, fromFingerprint, message },
    }));
  }
  return message;
}
