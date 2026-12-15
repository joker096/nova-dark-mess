import { beforeEach, describe, expect, it } from 'vitest';
import {
  CREATED_GROUPS_KEY,
  CREATED_GROUP_HISTORIES_KEY,
  getCreatedGroupHistories,
  getCreatedGroups,
  hydrateCreatedGroups,
  resetCreatedGroupsStore,
  setCreatedGroupHistories,
  setCreatedGroups,
  type CreatedGroupsPersistence,
} from './createdGroupsStore';
import type { ChatItem, ChatMessage } from '../../types/messenger';

function makeDb(ready = true, initial: Record<string, unknown> = {}) {
  const data = new Map<string, unknown>(Object.entries(initial));
  const db: CreatedGroupsPersistence & { data: Map<string, unknown>; ready: boolean; failSave: boolean } = {
    data,
    ready,
    failSave: false,
    isReady: () => db.ready,
    loadSetting: async <T,>(key: string) => (data.has(key) ? (data.get(key) as T) : null),
    saveSetting: async (key, value) => {
      if (db.failSave) throw new Error('db write failed');
      data.set(key, JSON.parse(JSON.stringify(value)));
    },
  };
  return db;
}

const group = (id: string): ChatItem => ({ id, name: id, avatar: '', snippet: '', time: '', type: 'group' });
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createdGroupsStore', () => {
  beforeEach(() => {
    resetCreatedGroupsStore();
    localStorage.clear();
  });

  it('falls back to localStorage while no vault is bound', () => {
    setCreatedGroups([group('g1')]);
    expect(JSON.parse(localStorage.getItem(CREATED_GROUPS_KEY)!)).toHaveLength(1);
    resetCreatedGroupsStore();
    expect(getCreatedGroups().map((g) => g.id)).toEqual(['g1']);
  });

  it('migrates legacy plaintext data into the vault and removes it', async () => {
    localStorage.setItem(CREATED_GROUPS_KEY, JSON.stringify([group('old')]));
    localStorage.setItem(
      CREATED_GROUP_HISTORIES_KEY,
      JSON.stringify({ old: [{ id: 'm1', text: 'hi' }] }),
    );
    const db = makeDb();
    await hydrateCreatedGroups(db);
    expect((db.data.get(CREATED_GROUPS_KEY) as ChatItem[]).map((g) => g.id)).toEqual(['old']);
    expect(db.data.has(CREATED_GROUP_HISTORIES_KEY)).toBe(true);
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(localStorage.getItem(CREATED_GROUP_HISTORIES_KEY)).toBeNull();
    expect(getCreatedGroups().map((g) => g.id)).toEqual(['old']);
  });

  it('keeps legacy data when the vault write fails during migration', async () => {
    localStorage.setItem(CREATED_GROUPS_KEY, JSON.stringify([group('old')]));
    const db = makeDb();
    db.failSave = true;
    await expect(hydrateCreatedGroups(db)).rejects.toThrow('db write failed');
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).not.toBeNull();
  });

  it('prefers vault data over leftover plaintext and cleans it up', async () => {
    localStorage.setItem(CREATED_GROUPS_KEY, JSON.stringify([group('stale')]));
    const db = makeDb(true, { [CREATED_GROUPS_KEY]: [group('vault')] });
    await hydrateCreatedGroups(db);
    expect(getCreatedGroups().map((g) => g.id)).toEqual(['vault']);
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
  });

  it('writes to the vault, not localStorage, once hydrated', async () => {
    const db = makeDb();
    await hydrateCreatedGroups(db);
    setCreatedGroups([group('new')]);
    const history = { new: [{ id: 'm1', text: 'x' } as unknown as ChatMessage] };
    setCreatedGroupHistories(history);
    await flush();
    expect((db.data.get(CREATED_GROUPS_KEY) as ChatItem[]).map((g) => g.id)).toEqual(['new']);
    expect(db.data.has(CREATED_GROUP_HISTORIES_KEY)).toBe(true);
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(getCreatedGroupHistories()).toBe(history);
  });

  it('falls back to localStorage if a vault write fails after hydration', async () => {
    const db = makeDb();
    await hydrateCreatedGroups(db);
    db.failSave = true;
    setCreatedGroups([group('g')]);
    await flush();
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).not.toBeNull();
  });

  it('ignores malformed stored values', async () => {
    const db = makeDb(true, { [CREATED_GROUPS_KEY]: { not: 'an array' }, [CREATED_GROUP_HISTORIES_KEY]: [1] });
    await hydrateCreatedGroups(db);
    expect(getCreatedGroups()).toEqual([]);
    expect(getCreatedGroupHistories()).toEqual({});
  });
});
