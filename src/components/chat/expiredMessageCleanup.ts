import type { ChatMessage } from '../../types/messenger';
import { serializeDeletedChatMessageTombstone } from './messagePersistence';

export interface ExpiredMessageCleanupDependencies {
  isReady(): boolean;
  saveEncryptedMessage(chatId: string, messageId: string, payload: string, cleanupPending?: boolean): Promise<void>;
  deleteAttachment(storageKey: string): Promise<void>;
  deleteEncryptedMessage(messageId: string): Promise<void>;
}

/**
 * Deletes an expired message in crash-safe order. The encrypted tombstone is
 * the durable commit point: until it succeeds, the original record remains
 * recoverable; after it succeeds, a later restore can safely retry cleanup.
 */
export async function cleanupExpiredChatMessage(
  chatId: string,
  message: ChatMessage,
  dependencies: ExpiredMessageCleanupDependencies,
): Promise<void> {
  if (message.expiresAt === undefined || message.expiresAt > Date.now()) {
    throw new Error('Message has not expired');
  }
  if (!dependencies.isReady()) {
    throw new Error('Secure storage is unavailable; expiry cleanup is deferred');
  }

  await dependencies.saveEncryptedMessage(
    chatId,
    message.id,
    serializeDeletedChatMessageTombstone(message.id, message.document?.storageKey),
    true,
  );
  if (message.document?.storageKey) {
    await dependencies.deleteAttachment(message.document.storageKey);
  }
  await dependencies.deleteEncryptedMessage(message.id);
}
