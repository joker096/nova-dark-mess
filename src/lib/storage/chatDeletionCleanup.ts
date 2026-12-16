import { dbInstance } from './db';
import { EncryptedFileTransferPersistence } from './encryptedFileTransferPersistence';
import { deleteReceivedAttachment } from '../../components/chat/attachmentPersistence';
import { withChatLifecycleLock } from './chatLifecycleLock';

const CLEANUP_PREFIX = 'chat_delete_cleanup_v1:';

interface PendingChatDeletionCleanup {
  version: 1;
  chatId: string;
  attachmentKeys: string[];
  transferCleanupPending: boolean;
}

let cleanupInFlight: Promise<number> | null = null;
let cleanupRequested = false;

function isValidAttachmentCleanupKey(key: string, chatId: string): boolean {
  const v1Prefix = 'received_attachment_v1:';
  const v2Prefix = 'received_attachment_v2:';
  const v3Prefix = 'received_attachment_v3:';
  if (key.startsWith(v1Prefix)) {
    return key.length > v1Prefix.length && key.length <= v1Prefix.length + 128;
  }
  if (key.startsWith(v2Prefix)) {
    return key.length > v2Prefix.length && key.length <= v2Prefix.length + 128;
  }
  if (!key.startsWith(v3Prefix) || key.length > 8192) return false;
  const identity = key.slice(v3Prefix.length);
  const separator = identity.indexOf(':');
  if (separator <= 0 || separator === identity.length - 1) return false;
  try {
    const ownerChatId = decodeURIComponent(identity.slice(0, separator));
    const transferId = decodeURIComponent(identity.slice(separator + 1));
    return ownerChatId === chatId && ownerChatId.length > 0 && ownerChatId.length <= 512 &&
      transferId.length > 0 && transferId.length <= 128 &&
      encodeURIComponent(ownerChatId) === identity.slice(0, separator) &&
      encodeURIComponent(transferId) === identity.slice(separator + 1);
  } catch {
    return false;
  }
}

function isPendingCleanup(value: unknown): value is PendingChatDeletionCleanup {
  if (!value || typeof value !== 'object') return false;
  const job = value as Partial<PendingChatDeletionCleanup>;
  return job.version === 1 &&
    typeof job.chatId === 'string' && job.chatId.length > 0 && job.chatId.length <= 512 &&
    Array.isArray(job.attachmentKeys) && job.attachmentKeys.length <= 4096 &&
    job.attachmentKeys.every((key) =>
      typeof key === 'string' && isValidAttachmentCleanupKey(key, job.chatId),
    ) &&
    typeof job.transferCleanupPending === 'boolean';
}

/**
 * Persist cleanup for a received attachment whose message could not be committed.
 * The normal chat-deletion job may have taken its inventory before this file
 * finished writing, so this fallback must have its own durable retry record.
 */
export async function enqueueOrphanedChatAttachmentCleanup(
  chatId: string,
  storageKey: string,
): Promise<void> {
  if (!dbInstance.isReady()) throw new Error('Secure storage is locked; attachment cleanup remains pending in memory.');
  if (typeof chatId !== 'string' || chatId.length === 0 || chatId.length > 512 ||
      typeof storageKey !== 'string' || !isValidAttachmentCleanupKey(storageKey, chatId)) {
    throw new Error('Invalid orphaned attachment cleanup reference.');
  }
  const key = `${CLEANUP_PREFIX}${crypto.randomUUID()}`;
  await dbInstance.saveSetting(key, {
    version: 1,
    chatId,
    attachmentKeys: [storageKey],
    transferCleanupPending: false,
  } satisfies PendingChatDeletionCleanup);
  // Best effort now; the encrypted job remains durable if locking or storage
  // temporarily prevents processing and can be retried on the next cleanup pass.
  await processPendingChatDeletionCleanups();
}

function withCleanupLock<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined'
    ? (navigator as Navigator & {
        locks?: { request<R>(name: string, callback: () => Promise<R> | R): Promise<R> };
      }).locks
    : undefined;
  if (!locks) {
    return Promise.reject(new Error('Cross-context locking is unavailable; cleanup remains queued.'));
  }
  return locks.request<T>(`nova-chat-delete-cleanup:${key}`, async () => await operation());
}

/**
 * Write a cleanup intent before committing an incoming attachment. The same
 * cross-context lock is held through attachment and message persistence, so a
 * cleanup pass cannot consume the intent while the transfer is still active.
 * If the operation or the app fails, the durable job survives for recovery.
 */
export async function withReceivedAttachmentCleanupIntent<T>(
  chatId: string,
  storageKey: string,
  operation: () => Promise<T>,
): Promise<T> {
  if (!dbInstance.isReady()) throw new Error('Secure storage is locked; refusing an unprotected attachment write.');
  if (typeof chatId !== 'string' || chatId.length === 0 || chatId.length > 512 ||
      typeof storageKey !== 'string' || !isValidAttachmentCleanupKey(storageKey, chatId)) {
    throw new Error('Invalid received attachment cleanup intent.');
  }
  const jobKey = `${CLEANUP_PREFIX}${crypto.randomUUID()}`;
  return withCleanupLock(jobKey, async () => {
    await dbInstance.saveSetting(jobKey, {
      version: 1,
      chatId,
      attachmentKeys: [storageKey],
      transferCleanupPending: false,
    } satisfies PendingChatDeletionCleanup);
    const result = await operation();
    // If this removal fails, the caller treats the commit as failed and rolls
    // back the message; the durable job then performs idempotent file cleanup.
    await dbInstance.deleteSetting(jobKey);
    return result;
  });
}

/**
 * Finish attachment and transfer cleanup jobs committed by deleteChatData.
 * Jobs are removed only after every owned record has been deleted. The
 * per-job Web Lock prevents two tabs from racing the same idempotent cleanup.
 */
export function processPendingChatDeletionCleanups(): Promise<number> {
  if (cleanupInFlight) {
    cleanupRequested = true;
    return cleanupInFlight;
  }
  if (!dbInstance.isReady()) return Promise.reject(new Error('Secure storage is locked.'));

  const run = (async () => {
    let completed = 0;
    const failures: unknown[] = [];

    // A deletion may commit another job while this pass is running. Callers
    // set cleanupRequested when they coalesce onto this promise; drain again.
    do {
      cleanupRequested = false;
      const jobs = await dbInstance.listSettingRecords(CLEANUP_PREFIX);

      for (const record of jobs) {
        if (!record.key.startsWith(CLEANUP_PREFIX) || record.key.length > CLEANUP_PREFIX.length + 64) {
          failures.push(new Error('Invalid chat cleanup job key.'));
          continue;
        }

        try {
          await withCleanupLock(record.key, async () => {
            const job = await dbInstance.loadSetting<unknown>(record.key);
            if (job === null) return;
            if (!isPendingCleanup(job)) {
              throw new Error('Invalid encrypted chat cleanup job; refusing unsafe cleanup.');
            }

            let deferredAttachmentKeys: string[] = [];
            let transferCleanupComplete = !job.transferCleanupPending;

            if (job.transferCleanupPending) {
              // Keep the chat-existence check, attachment deletion, and transfer
              // cleanup in one lifecycle lock. Otherwise a recreated chat could
              // write a new attachment between the reference scan and deletion.
              const cleanupResult = await withChatLifecycleLock(job.chatId, async () => {
                const chats = await dbInstance.loadChats<unknown>();
                const recreated = chats.some((chat) => chat.id === `direct:${job.chatId}`);
                if (recreated) {
                  return { deferredAttachmentKeys: [...new Set(job.attachmentKeys)], transferCleanupComplete: false };
                }

                const stillReferenced = await dbInstance.getReferencedAttachmentKeys();
                const deferred: string[] = [];
                for (const storageKey of [...new Set(job.attachmentKeys)]) {
                  // V3 keys are scoped to a chat; legacy V1/V2 keys may still be shared.
                  if (stillReferenced.has(storageKey)) {
                    deferred.push(storageKey);
                    continue;
                  }
                  await deleteReceivedAttachment(storageKey, dbInstance);
                }
                await new EncryptedFileTransferPersistence(job.chatId).clearState();
                return { deferredAttachmentKeys: deferred, transferCleanupComplete: true };
              });
              deferredAttachmentKeys = cleanupResult.deferredAttachmentKeys;
              transferCleanupComplete = cleanupResult.transferCleanupComplete;
            } else {
              // Orphaned-attachment jobs do not own transfer state and can be
              // processed independently of the direct-chat lifecycle.
              const stillReferenced = await dbInstance.getReferencedAttachmentKeys();
              for (const storageKey of [...new Set(job.attachmentKeys)]) {
                if (stillReferenced.has(storageKey)) {
                  deferredAttachmentKeys.push(storageKey);
                  continue;
                }
                await deleteReceivedAttachment(storageKey, dbInstance);
              }
            }

            if (deferredAttachmentKeys.length > 0 || !transferCleanupComplete) {
              await dbInstance.saveSetting(record.key, {
                ...job,
                attachmentKeys: deferredAttachmentKeys,
                transferCleanupPending: !transferCleanupComplete,
              });
            } else {
              await dbInstance.deleteSetting(record.key);
            }
            completed += 1;
          });
        } catch (error) {
          failures.push(error);
        }
      }
    } while (cleanupRequested);

    if (failures.length > 0) {
      throw new AggregateError(failures, `Unable to finish ${failures.length} chat deletion cleanup job(s).`);
    }
    return completed;
  })();

  cleanupInFlight = run;
  void run.finally(() => {
    if (cleanupInFlight === run) cleanupInFlight = null;
    // A caller can arrive after the final do/while condition but before this
    // promise's settlement callback. Do not lose that late cleanup request.
    if (cleanupRequested && dbInstance.isReady()) {
      void processPendingChatDeletionCleanups().catch(() => undefined);
    }
  }).catch(() => undefined);
  return run;
}
