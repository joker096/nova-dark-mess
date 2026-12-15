import { beforeEach, describe, expect, it } from 'vitest';
import {
  HIDDEN_CHATS_KEY,
  getHiddenChatIds,
  hydrateHiddenChats,
  isChatHidden,
  resetHiddenChats,
  setChatHidden,
} from './hiddenChatsStore';

function makeDb(initial?: unknown) {
  const settings = new Map<string, unknown>();
  if (initial !== undefined) settings.set(HIDDEN_CHATS_KEY, initial);
  return {
    settings,
    isReady: () => true,
    loadSetting: async <T,>(k: string) => (settings.get(k) as T) ?? null,
    saveSetting: async (k: string, v: unknown) => void settings.set(k, v),
  };
}

describe('hiddenChatsStore', () => {
  beforeEach(() => {
    resetHiddenChats();
    localStorage.clear();
  });

  it('hides nothing and refuses to hide without a vault', () => {
    expect(setChatHidden('a', true)).toBe(false);
    expect(isChatHidden('a')).toBe(false);
    expect(localStorage.length).toBe(0);
  });

  it('hydrates, persists to the vault and never to localStorage', async () => {
    const db = makeDb(['a', 5, 'b']);
    await hydrateHiddenChats(db);
    expect([...getHiddenChatIds()].sort()).toEqual(['a', 'b']);
    expect(setChatHidden('c', true)).toBe(true);
    expect(setChatHidden('a', false)).toBe(true);
    expect((db.settings.get(HIDDEN_CHATS_KEY) as string[]).sort()).toEqual(['b', 'c']);
    expect(localStorage.length).toBe(0);
  });

  it('rolls back when the vault write fails', async () => {
    const db = { ...makeDb(), saveSetting: async () => { throw new Error('x'); } };
    await hydrateHiddenChats(db);
    setChatHidden('a', true);
    await new Promise((r) => setTimeout(r, 0));
    expect(isChatHidden('a')).toBe(false);
  });

  it('forgets everything on reset (lock)', async () => {
    await hydrateHiddenChats(makeDb(['a']));
    resetHiddenChats();
    expect(isChatHidden('a')).toBe(false);
  });
});
