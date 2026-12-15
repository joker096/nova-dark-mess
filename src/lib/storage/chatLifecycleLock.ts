/**
 * Serialize direct-chat creation with deferred cleanup for the same chat ID.
 * Cleanup requires Web Locks already; creation uses the same origin-wide lock
 * whenever available so a cleanup pass cannot race a newly persisted contact.
 */
export async function withChatLifecycleLock<T>(chatId: string, operation: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined'
    ? (navigator as Navigator & {
        locks?: { request<R>(name: string, callback: () => Promise<R> | R): Promise<R> };
      }).locks
    : undefined;
  if (!locks) return operation();
  return locks.request<T>(`nova-chat-lifecycle:${chatId}`, async () => await operation());
}
