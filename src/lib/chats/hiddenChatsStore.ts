/**
 * Chats hidden behind the PIN. Vault-only: ids are never written to plaintext
 * `localStorage`, so without an unlocked vault nothing is hidden (and nothing
 * can be hidden). Reads are synchronous through an in-memory cache filled by
 * `hydrateHiddenChats` after the vault unlocks.
 */

export const HIDDEN_CHATS_KEY = 'nova_chats_hidden';

export interface HiddenChatsPersistence {
  isReady(): boolean;
  loadSetting<T>(key: string): Promise<T | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
}

let persistence: HiddenChatsPersistence | null = null;
let cache = new Set<string>();

export function getHiddenChatIds(): Set<string> {
  return new Set(cache);
}

export function isChatHidden(chatId: string): boolean {
  return cache.has(chatId);
}

/** Returns false (and changes nothing) when there is no unlocked vault to save to. */
export function setChatHidden(chatId: string, hidden: boolean): boolean {
  const db = persistence;
  if (!db?.isReady()) return false;
  const next = new Set(cache);
  if (hidden) next.add(chatId);
  else next.delete(chatId);
  const previous = cache;
  cache = next;
  db.saveSetting(HIDDEN_CHATS_KEY, [...next]).catch(() => {
    // Roll back only if nothing else changed the cache meanwhile.
    if (cache === next) cache = previous;
  });
  return true;
}

export async function hydrateHiddenChats(db: HiddenChatsPersistence): Promise<void> {
  persistence = db;
  const stored = await db.loadSetting<unknown>(HIDDEN_CHATS_KEY);
  cache = new Set(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []);
}

export function resetHiddenChats(): void {
  persistence = null;
  cache = new Set();
}
