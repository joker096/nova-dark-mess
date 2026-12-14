import { beforeEach, describe, expect, it } from 'vitest';
import {
  loadArchivedChatIds,
  loadPinnedChatIds,
  saveArchivedChatIds,
  savePinnedChatIds,
} from './chatListState';

describe('chatListState', () => {
  beforeEach(() => localStorage.clear());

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
