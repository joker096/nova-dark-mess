/**
 * Storage for user-created groups and their message histories.
 *
 * Reads stay synchronous (callers use them during render) through an in-memory
 * cache. Once the encrypted vault database is unlocked, `hydrateCreatedGroups`
 * loads the cache from it, migrates legacy plaintext `localStorage` entries into
 * the vault and removes them, and later writes go to the encrypted database.
 * While the vault is unavailable the store keeps using `localStorage`, exactly
 * as before, so nothing is lost for sessions without a vault.
 */
import type { ChatItem, ChatMessage } from '../../types/messenger';

export const CREATED_GROUPS_KEY = 'nova_created_groups';
export const CREATED_GROUP_HISTORIES_KEY = 'nova_created_group_histories';

/** The subset of EncryptedDatabase this store needs. */
export interface CreatedGroupsPersistence {
  isReady(): boolean;
  loadSetting<T>(key: string): Promise<T | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
}

let persistence: CreatedGroupsPersistence | null = null;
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

function persist(key: string, value: unknown): void {
  const db = persistence;
  if (db?.isReady()) {
    db.saveSetting(key, value).catch(() => writeLegacy(key, value));
    return;
  }
  writeLegacy(key, value);
}

export function getCreatedGroups(): ChatItem[] {
  return groupsCache ?? parseGroups(readLegacy(CREATED_GROUPS_KEY));
}

export function setCreatedGroups(groups: ChatItem[]): void {
  groupsCache = groups;
  persist(CREATED_GROUPS_KEY, groups);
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

/** Binds the encrypted database and loads (and migrates) stored groups. */
export async function hydrateCreatedGroups(db: CreatedGroupsPersistence): Promise<void> {
  persistence = db;
  groupsCache = await hydrateOne(db, CREATED_GROUPS_KEY, parseGroups, (v) => v.length === 0);
  historiesCache = await hydrateOne(
    db,
    CREATED_GROUP_HISTORIES_KEY,
    parseHistories,
    (v) => Object.keys(v).length === 0,
  );
}

/** Forgets the vault and cached data (lock/logout). Stored data is untouched. */
export function resetCreatedGroupsStore(): void {
  persistence = null;
  groupsCache = null;
  historiesCache = null;
}
