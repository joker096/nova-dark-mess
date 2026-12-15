/**
 * Serialize direct-chat creation, deletion, and deferred cleanup for one chat.
 * Fail closed when Web Locks are unavailable: an in-process fallback cannot
 * protect the IndexedDB lifecycle from another tab or window.
 */
export async function withChatLifecycleLock<T>(chatId: string, operation: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined'
    ? (navigator as Navigator & {
        locks?: { request<R>(name: string, callback: () => Promise<R> | R): Promise<R> };
      }).locks
    : undefined;
  if (!locks) {
    throw new Error('Cross-context chat lifecycle locking is unavailable; refusing an unsafe chat mutation.');
  }
  return locks.request<T>(`nova-chat-lifecycle:${chatId}`, async () => await operation());
}
