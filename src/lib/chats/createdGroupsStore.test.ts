import { beforeEach, describe, expect, it, vi } from 'vitest';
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

function makeDb(ready = true, initial: Record<string, unknown> = {}, chats: ChatItem[] = []) {
  const data = new Map<string, unknown>(Object.entries(initial));
  const chatIndex = new Map<string, unknown>(chats.map((chat) => [chat.id, chat]));
  const db = {
    data,
    chatIndex,
    ready,
    failSave: false,
    isReady: () => db.ready,
    loadSetting: async <T,>(key: string) => (data.has(key) ? (data.get(key) as T) : null),
    saveSetting: async (key: string, value: unknown) => {
      if (db.failSave) throw new Error('db write failed');
      data.set(key, JSON.parse(JSON.stringify(value)));
    },
    deleteSetting: async (key: string) => {
      data.delete(key);
    },
    saveChat: async (id: string, value: unknown) => {
      if (db.failSave) throw new Error('db write failed');
      chatIndex.set(id, JSON.parse(JSON.stringify(value)));
    },
    loadChats: async <T,>() => [...chatIndex].map(([id, value]) => ({ id, value: value as T })),
    deleteChat: async (id: string) => {
      chatIndex.delete(id);
    },
  };
  return db satisfies CreatedGroupsPersistence & Record<string, unknown>;
}

const group = (id: string): ChatItem => ({ id, name: id, avatar: '', snippet: '', time: '', type: 'group' });
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createdGroupsStore', () => {
  beforeEach(() => {
    resetCreatedGroupsStore(true);
    localStorage.clear();
    vi.restoreAllMocks();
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
    expect([...db.chatIndex.keys()]).toEqual(['old']);
    expect(db.data.has(CREATED_GROUP_HISTORIES_KEY)).toBe(true);
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(localStorage.getItem(CREATED_GROUP_HISTORIES_KEY)).toBeNull();
    expect(getCreatedGroups().map((g) => g.id)).toEqual(['old']);
  });

  it('migrates the single-setting copy into one chat record per group', async () => {
    const db = makeDb(true, { [CREATED_GROUPS_KEY]: [group('a'), group('b')] });
    await hydrateCreatedGroups(db);
    expect([...db.chatIndex.keys()].sort()).toEqual(['a', 'b']);
    expect(db.data.has(CREATED_GROUPS_KEY)).toBe(false);
    expect(getCreatedGroups().map((g) => g.id).sort()).toEqual(['a', 'b']);
  });

  it('prefers the chat index per id and still recovers groups an interrupted migration missed', async () => {
    localStorage.setItem(CREATED_GROUPS_KEY, JSON.stringify([group('stale-only')]));
    const renamed = { ...group('both'), name: 'from-index' };
    const db = makeDb(true, { [CREATED_GROUPS_KEY]: [group('both'), group('left-behind')] }, [renamed]);
    await hydrateCreatedGroups(db);
    const ids = getCreatedGroups().map((g) => g.id).sort();
    expect(ids).toEqual(['both', 'left-behind', 'stale-only']);
    expect(getCreatedGroups().find((g) => g.id === 'both')?.name).toBe('from-index');
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(db.data.has(CREATED_GROUPS_KEY)).toBe(false);
  });

  it('keeps legacy data when the vault write fails during migration', async () => {
    localStorage.setItem(CREATED_GROUPS_KEY, JSON.stringify([group('old')]));
    const db = makeDb();
    db.failSave = true;
    await expect(hydrateCreatedGroups(db)).rejects.toThrow('db write failed');
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).not.toBeNull();
  });

  it('writes to the vault, not localStorage, once hydrated', async () => {
    const db = makeDb();
    await hydrateCreatedGroups(db);
    setCreatedGroups([group('new')]);
    const history = { new: [{ id: 'm1', text: 'x' } as unknown as ChatMessage] };
    setCreatedGroupHistories(history);
    await flush();
    expect([...db.chatIndex.keys()]).toEqual(['new']);
    expect(db.data.has(CREATED_GROUP_HISTORIES_KEY)).toBe(true);
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(getCreatedGroupHistories()).toBe(history);
  });

  it('does not write plaintext when a vault group write fails after hydration', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const db = makeDb();
    await hydrateCreatedGroups(db);
    db.failSave = true;
    setCreatedGroups([group('g')]);
    await flush();
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    expect(getCreatedGroups().map((item) => item.id)).toEqual(['g']);
  });

  it('does not write plaintext after the vault is reset on lock', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const db = makeDb();
    await hydrateCreatedGroups(db);
    resetCreatedGroupsStore();
    setCreatedGroups([group('after-lock')]);
    setCreatedGroupHistories({ 'after-lock': [{ id: 'm1', text: 'private' } as unknown as ChatMessage] });
    await flush();
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(localStorage.getItem(CREATED_GROUP_HISTORIES_KEY)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('does not write plaintext when a bound vault is temporarily unavailable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const db = makeDb();
    await hydrateCreatedGroups(db);
    db.ready = false;
    setCreatedGroups([group('locked')]);
    setCreatedGroupHistories({ locked: [{ id: 'm1', text: 'private' } as unknown as ChatMessage] });
    await flush();
    expect(localStorage.getItem(CREATED_GROUPS_KEY)).toBeNull();
    expect(localStorage.getItem(CREATED_GROUP_HISTORIES_KEY)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('does not write plaintext when a vault history write fails after hydration', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const db = makeDb();
    await hydrateCreatedGroups(db);
    db.failSave = true;
    const history = { g: [{ id: 'm1', text: 'secret text' } as unknown as ChatMessage] };
    setCreatedGroupHistories(history);
    await flush();
    expect(localStorage.getItem(CREATED_GROUP_HISTORIES_KEY)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    expect(getCreatedGroupHistories()).toBe(history);
  });

  it('writes only changed groups and deletes removed ones', async () => {
    const db = makeDb(true, {}, [group('keep'), group('drop')]);
    await hydrateCreatedGroups(db);
    setCreatedGroups([group('keep'), { ...group('new'), name: 'N' }]);
    await flush();
    expect([...db.chatIndex.keys()].sort()).toEqual(['keep', 'new']);
  });

  it('ignores malformed stored values', async () => {
    const db = makeDb(true, { [CREATED_GROUPS_KEY]: { not: 'an array' }, [CREATED_GROUP_HISTORIES_KEY]: [1] });
    await hydrateCreatedGroups(db);
    expect(getCreatedGroups()).toEqual([]);
    expect(getCreatedGroupHistories()).toEqual({});
  });
});
