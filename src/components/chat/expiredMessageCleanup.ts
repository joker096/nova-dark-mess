import type { ChatMessage } from '../../types/messenger';
import type { ExpiredEncryptedMessage } from '../../lib/storage/db';
import { parseDeletedChatMessageTombstone, parsePersistedChatMessage, serializeDeletedChatMessageTombstone } from './messagePersistence';

export interface ExpiredMessageCleanupDependencies {
  isReady(): boolean;
  saveEncryptedMessage(chatId: string, messageId: string, payload: string, cleanupPending?: boolean): Promise<void>;
  deleteAttachment(storageKey: string): Promise<void>;
  deleteEncryptedMessage(messageId: string): Promise<void>;
}

export interface ExpiredMessageRecoveryDependencies extends ExpiredMessageCleanupDependencies {
  getExpiredEncryptedMessages(): Promise<ExpiredEncryptedMessage[]>;
}

// Coalesce overlapping startup scans from chat screens. A failed scan clears
// the promise so the next mount can retry instead of permanently caching failure.
let expiredRecoveryInFlight: Promise<void> | null = null;
const messageCleanupInFlight = new Map<string, Promise<void>>();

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
  const cleanupKey = `${chatId.length}:${chatId}${message.id}`;
  const inFlight = messageCleanupInFlight.get(cleanupKey);
  if (inFlight) return inFlight;

  const cleanup = (async () => {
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
  })();

  messageCleanupInFlight.set(cleanupKey, cleanup);
  try {
    await cleanup;
  } finally {
    if (messageCleanupInFlight.get(cleanupKey) === cleanup) {
      messageCleanupInFlight.delete(cleanupKey);
    }
  }
}

/**
 * Sweep expired messages and pending tombstones across every chat. This must
 * run before chat history is restored, so unopened chats do not retain
 * orphaned attachment chunks indefinitely.
 */
export async function recoverExpiredChatMessages(
  dependencies: ExpiredMessageRecoveryDependencies,
): Promise<void> {
  if (expiredRecoveryInFlight) return expiredRecoveryInFlight;

  const recovery = (async () => {
    if (!dependencies.isReady()) return;
    const records = await dependencies.getExpiredEncryptedMessages();

    await Promise.all(records.map(async (record) => {
      try {
        const tombstone = parseDeletedChatMessageTombstone(record.payload);
        if (tombstone) {
          // A mismatched ID is malformed data; never delete another row/key.
          if (tombstone.id !== record.id) return;
          if (tombstone.storageKey) await dependencies.deleteAttachment(tombstone.storageKey);
          await dependencies.deleteEncryptedMessage(record.id);
          return;
        }

        const message = parsePersistedChatMessage(record.payload);
        if (!message || message.id !== record.id) return;
        await cleanupExpiredChatMessage(record.chatId, message, dependencies);
      } catch (error) {
        // Keep the original row or tombstone for a later retry. One broken
        // attachment must not prevent unrelated expired messages from cleanup.
        console.warn('Expired message recovery deferred:', record.id, error);
      }
    }));
  })();

  expiredRecoveryInFlight = recovery;
  try {
    await recovery;
  } finally {
    if (expiredRecoveryInFlight === recovery) expiredRecoveryInFlight = null;
  }
}
