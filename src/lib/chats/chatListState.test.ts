import { beforeEach, describe, expect, it } from 'vitest';
import {
  ARCHIVED_KEY,
  PINNED_KEY,
  hydrateChatListState,
  loadArchivedChatIds,
  loadPinnedChatIds,
  resetChatListState,
  saveArchivedChatIds,
  savePinnedChatIds,
  type ChatListPersistence,
} from './chatListState';

describe('chatListState', () => {
  beforeEach(() => {
    resetChatListState(true);
    localStorage.clear();
  });

  it('uses the fallback pins until something is saved', () => {
    expect([...loadPinnedChatIds(['a'])]).toEqual(['a']);
  });

  it('keeps an explicitly empty pin list instead of the fallback', () => {
    savePinnedChatIds(new Set());
    expect(loadPinnedChatIds(['a']).size).toBe(0);
  });

  it('round-trips pinned and archived ids independently', () => {
    savePinnedChatIds(new Set(['p1', 'p2']));
    saveArchivedChatIds(new Set(['x']));
    expect([...loadPinnedChatIds()].sort()).toEqual(['p1', 'p2']);
    expect([...loadArchivedChatIds()]).toEqual(['x']);
  });

  it('ignores corrupt or non-array data and non-string entries', () => {
    localStorage.setItem('nova_chats_archived', '{oops');
    expect(loadArchivedChatIds().size).toBe(0);
    localStorage.setItem('nova_chats_pinned', JSON.stringify({ a: 1 }));
    expect(loadPinnedChatIds(['f']).has('f')).toBe(true);
    localStorage.setItem('nova_chats_pinned', JSON.stringify(['ok', 5, null]));
    expect([...loadPinnedChatIds()]).toEqual(['ok']);
  });
});


describe('chatListState vault persistence', () => {
  beforeEach(() => {
    resetChatListState(true);
    localStorage.clear();
  });

  function makeDb(initial: Record<string, unknown> = {}) {
    const data = new Map<string, unknown>(Object.entries(initial));
    const db: ChatListPersistence & { data: Map<string, unknown>; failSave: boolean; ready: boolean } = {
      data,
      failSave: false,
      ready: true,
      isReady: () => db.ready,
      loadSetting: async <T,>(key: string) => (data.has(key) ? (data.get(key) as T) : null),
      saveSetting: async (key, value) => {
        if (db.failSave) throw new Error('db write failed');
        data.set(key, JSON.parse(JSON.stringify(value)));
      },
    };
    return db;
  }
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('migrates legacy ids into the vault and removes the plaintext copy', async () => {
    localStorage.setItem(PINNED_KEY, JSON.stringify(['a']));
    localStorage.setItem(ARCHIVED_KEY, JSON.stringify(['b']));
    const db = makeDb();
    await hydrateChatListState(db);
    expect(db.data.get(PINNED_KEY)).toEqual(['a']);
    expect(db.data.get(ARCHIVED_KEY)).toEqual(['b']);
    expect(localStorage.getItem(PINNED_KEY)).toBeNull();
    expect([...loadPinnedChatIds(['fallback'])]).toEqual(['a']);
    expect([...loadArchivedChatIds()]).toEqual(['b']);
  });

  it('keeps the fallback pins when nothing was ever saved', async () => {
    await hydrateChatListState(makeDb());
    expect([...loadPinnedChatIds(['demo'])]).toEqual(['demo']);
  });

  it('writes to the vault after hydration and never falls back to plaintext on failure', async () => {
    const db = makeDb();
    await hydrateChatListState(db);
    savePinnedChatIds(new Set(['x']));
    await flush();
    expect(db.data.get(PINNED_KEY)).toEqual(['x']);
    expect(localStorage.getItem(PINNED_KEY)).toBeNull();
    db.failSave = true;
    saveArchivedChatIds(new Set(['y']));
    await flush();
    expect(localStorage.getItem(ARCHIVED_KEY)).toBeNull();
    expect([...loadArchivedChatIds()]).toEqual(['y']);
  });

  it('does not write plaintext after the vault is reset on lock', async () => {
    const db = makeDb();
    await hydrateChatListState(db);
    resetChatListState();
    savePinnedChatIds(new Set(['locked']));
    saveArchivedChatIds(new Set(['private']));
    expect(localStorage.getItem(PINNED_KEY)).toBeNull();
    expect(localStorage.getItem(ARCHIVED_KEY)).toBeNull();
  });

  it('does not write plaintext when the bound vault is temporarily unavailable', async () => {
    const db = makeDb();
    await hydrateChatListState(db);
    db.ready = false;
    savePinnedChatIds(new Set(['locked']));
    saveArchivedChatIds(new Set(['private']));
    expect(localStorage.getItem(PINNED_KEY)).toBeNull();
    expect(localStorage.getItem(ARCHIVED_KEY)).toBeNull();
  });

  it('keeps legacy ids if the migration write fails', async () => {
    localStorage.setItem(PINNED_KEY, JSON.stringify(['a']));
    const db = makeDb();
    db.failSave = true;
    await expect(hydrateChatListState(db)).rejects.toThrow('db write failed');
    expect(localStorage.getItem(PINNED_KEY)).not.toBeNull();
  });
});
