/**
 * Persistence for per-chat list state (pinned / archived) so it survives reloads.
 *
 * Reads are synchronous through an in-memory cache. After the encrypted vault is
 * unlocked, `hydrateChatListState` loads the cache from it, migrates legacy
 * plaintext `localStorage` ids into the vault and removes them; later writes go
 * to the vault. Legacy `localStorage` is used only before a vault has ever been
 * bound; once bound, a locked or failed vault write stays memory-only.
 */

export const PINNED_KEY = 'nova_chats_pinned';
export const ARCHIVED_KEY = 'nova_chats_archived';

/** The subset of EncryptedDatabase this store needs. */
export interface ChatListPersistence {
  isReady(): boolean;
  loadSetting<T>(key: string): Promise<T | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
}

let persistence: ChatListPersistence | null = null;
// Survives lock/reset so a previously unlocked vault never downgrades to plaintext.
let vaultBound = false;
// `undefined` = not loaded yet (read legacy storage); `null` = nothing saved yet.
const cache = new Map<string, Set<string> | null>();

function toIds(value: unknown): Set<string> | null {
  if (!Array.isArray(value)) return null;
  return new Set(value.filter((id): id is string => typeof id === 'string'));
}

function readLegacy(key: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : toIds(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLegacy(key: string, ids: ReadonlySet<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // Storage may be full or unavailable; keep the in-memory state.
  }
}

function removeLegacy(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

function read(key: string): Set<string> | null {
  return cache.has(key) ? cache.get(key)! : readLegacy(key);
}

function write(key: string, ids: ReadonlySet<string>): void {
  const copy = new Set(ids);
  cache.set(key, copy);
  const db = persistence;
  if (vaultBound || db) {
    if (!db || !db.isReady()) {
      console.warn(`Encrypted chat-list write skipped for ${key}: vault is unavailable; state remains in memory.`);
      return;
    }
    db.saveSetting(key, [...copy]).catch((error: unknown) => {
      console.warn(`Encrypted chat-list write failed for ${key}; state remains in memory.`, error);
    });
    return;
  }
  writeLegacy(key, copy);
}

/** Saved pinned ids, or `fallback` when nothing valid has been saved yet. */
export function loadPinnedChatIds(fallback: Iterable<string> = []): Set<string> {
  const saved = read(PINNED_KEY);
  return saved ? new Set(saved) : new Set(fallback);
}

export function savePinnedChatIds(ids: ReadonlySet<string>): void {
  write(PINNED_KEY, ids);
}

export function loadArchivedChatIds(): Set<string> {
  const saved = read(ARCHIVED_KEY);
  return saved ? new Set(saved) : new Set();
}

export function saveArchivedChatIds(ids: ReadonlySet<string>): void {
  write(ARCHIVED_KEY, ids);
}

async function hydrateOne(db: ChatListPersistence, key: string): Promise<void> {
  const stored = toIds(await db.loadSetting<unknown>(key));
  if (stored) {
    // The vault is the source of truth; drop any plaintext copy left behind.
    removeLegacy(key);
    cache.set(key, stored);
    return;
  }
  const legacy = readLegacy(key);
  if (legacy) {
    // Save first, delete second: a failed save must not lose the legacy data.
    await db.saveSetting(key, [...legacy]);
    removeLegacy(key);
  }
  cache.set(key, legacy);
}

/** Binds the encrypted database and loads (and migrates) pinned/archived ids. */
export async function hydrateChatListState(db: ChatListPersistence): Promise<void> {
  vaultBound = true;
  persistence = db;
  await hydrateOne(db, PINNED_KEY);
  await hydrateOne(db, ARCHIVED_KEY);
}

/** Forgets the vault and cached data (lock/logout). Stored data is untouched. */
export function resetChatListState(forgetVault = false): void {
  persistence = null;
  if (forgetVault) vaultBound = false;
  cache.clear();
}
