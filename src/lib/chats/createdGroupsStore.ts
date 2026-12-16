/**
 * Storage for user-created groups and their message histories.
 *
 * Reads stay synchronous (callers use them during render) through an in-memory
 * cache. Once the encrypted vault database is unlocked, `hydrateCreatedGroups`
 * loads the cache from it: groups live one-per-record in the encrypted
 * `chat_index` store, histories in an encrypted setting. Older copies (a single
 * groups setting, or plaintext `localStorage`) are migrated and removed.
 * Later writes go to the encrypted database.
 * Legacy `localStorage` is used only before a vault has been bound. Once bound,
 * a locked or unavailable vault fails closed and data remains memory-only.
 */
import type { ChatItem, ChatMessage } from '../../types/messenger';

export const CREATED_GROUPS_KEY = 'nova_created_groups';
export const CREATED_GROUP_HISTORIES_KEY = 'nova_created_group_histories';

/** The subset of EncryptedDatabase this store needs. */
export interface CreatedGroupsPersistence {
  isReady(): boolean;
  loadSetting<T>(key: string): Promise<T | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
  deleteSetting(key: string): Promise<void>;
  saveChat(chatId: string, value: unknown): Promise<void>;
  loadChats<T>(): Promise<Array<{ id: string; value: T }>>;
  deleteChat(chatId: string): Promise<void>;
}

let persistence: CreatedGroupsPersistence | null = null;
// Remains true across lock/reset so an established vault can never silently
// downgrade private chat data to plaintext localStorage.
let vaultBound = false;
let groupsCache: ChatItem[] | null = null;
let historiesCache: Record<string, ChatMessage[]> | null = null;

function isChatItem(item: unknown): item is ChatItem {
  return typeof item === 'object' && item !== null && typeof (item as ChatItem).id === 'string';
}

function parseGroups(value: unknown): ChatItem[] {
  return Array.isArray(value) ? value.filter(isChatItem) : [];
}

function parseHistories(value: unknown): Record<string, ChatMessage[]> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  return value as Record<string, ChatMessage[]>;
}

function readLegacy(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeLegacy(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full or unavailable; the in-memory cache still holds the value.
  }
}

function removeLegacy(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

function reportVaultWriteFailure(key: string, error: unknown): void {
  // Never copy decrypted chat metadata or message history to plaintext storage
  // after the vault has become the source of truth.
  console.warn(`Encrypted chat store write failed for ${key}; data remains in memory and will need retry.`, error);
}

function persist(key: string, value: unknown): void {
  const db = persistence;
  if (vaultBound || db) {
    if (!db || !db.isReady()) {
      reportVaultWriteFailure(key, new Error('Encrypted vault is not ready.'));
      return;
    }
    db.saveSetting(key, value).catch((error: unknown) => reportVaultWriteFailure(key, error));
    return;
  }
  writeLegacy(key, value);
}

export function getCreatedGroups(): ChatItem[] {
  return groupsCache ?? parseGroups(readLegacy(CREATED_GROUPS_KEY));
}

// Serializes vault writes so a quick add-then-remove cannot land out of order.
let groupWrites: Promise<void> = Promise.resolve();

function persistGroups(previous: ChatItem[], next: ChatItem[]): void {
  const db = persistence;
  if (!vaultBound && !db) {
    writeLegacy(CREATED_GROUPS_KEY, next);
    return;
  }
  if (!db || !db.isReady()) {
    reportVaultWriteFailure(CREATED_GROUPS_KEY, new Error('Encrypted vault is not ready.'));
    return;
  }
  const before = new Map(previous.map((group) => [group.id, JSON.stringify(group)]));
  const after = new Map(next.map((group) => [group.id, group]));
  groupWrites = groupWrites
    .then(async () => {
      for (const [id, group] of after) {
        if (before.get(id) !== JSON.stringify(group)) await db.saveChat(id, group);
      }
      for (const id of before.keys()) {
        if (!after.has(id)) await db.deleteChat(id);
      }
    })
    .catch((error: unknown) => reportVaultWriteFailure(CREATED_GROUPS_KEY, error));
}

export function setCreatedGroups(groups: ChatItem[]): void {
  const previous = getCreatedGroups();
  groupsCache = groups;
  persistGroups(previous, groups);
}

export function getCreatedGroupHistories(): Record<string, ChatMessage[]> {
  return historiesCache ?? parseHistories(readLegacy(CREATED_GROUP_HISTORIES_KEY));
}

export function setCreatedGroupHistories(histories: Record<string, ChatMessage[]>): void {
  historiesCache = histories;
  persist(CREATED_GROUP_HISTORIES_KEY, histories);
}

async function hydrateOne<T>(
  db: CreatedGroupsPersistence,
  key: string,
  parse: (value: unknown) => T,
  isEmpty: (value: T) => boolean,
): Promise<T> {
  const stored = await db.loadSetting<unknown>(key);
  if (stored !== null && stored !== undefined) {
    // The vault is the source of truth; drop any plaintext copy left behind.
    removeLegacy(key);
    return parse(stored);
  }
  const legacy = parse(readLegacy(key));
  if (!isEmpty(legacy)) {
    // Save first, delete second: a failed save must not lose the legacy data.
    await db.saveSetting(key, legacy);
    removeLegacy(key);
  }
  return legacy;
}

async function hydrateGroups(db: CreatedGroupsPersistence): Promise<ChatItem[]> {
  const indexed = (await db.loadChats<unknown>())
    .filter((entry) => !entry.id.startsWith('direct:'))
    .map((entry) => entry.value)
    .filter(isChatItem);
  // Older copies: a single encrypted setting, then plaintext localStorage.
  const older = [
    ...parseGroups(await db.loadSetting<unknown>(CREATED_GROUPS_KEY)),
    ...parseGroups(readLegacy(CREATED_GROUPS_KEY)),
  ];
  const known = new Set(indexed.map((group) => group.id));
  const groups = [...indexed];
  for (const group of older) {
    if (known.has(group.id)) continue;
    known.add(group.id);
    // Also covers an interrupted earlier migration that moved only some groups.
    await db.saveChat(group.id, group);
    groups.push(group);
  }
  // Save first, delete second: a failed save above throws before any cleanup.
  removeLegacy(CREATED_GROUPS_KEY);
  await db.deleteSetting(CREATED_GROUPS_KEY).catch(() => undefined);
  return groups;
}

/** Binds the encrypted database and loads (and migrates) stored groups. */
export async function hydrateCreatedGroups(db: CreatedGroupsPersistence): Promise<void> {
  vaultBound = true;
  persistence = db;
  groupsCache = await hydrateGroups(db);
  historiesCache = await hydrateOne(
    db,
    CREATED_GROUP_HISTORIES_KEY,
    parseHistories,
    (v) => Object.keys(v).length === 0,
  );
}

/** Forgets the vault and cached data (lock/logout). Stored data is untouched. */
export function resetCreatedGroupsStore(forgetVault = false): void {
  persistence = null;
  if (forgetVault) vaultBound = false;
  groupsCache = null;
  historiesCache = null;
  groupWrites = Promise.resolve();
}
