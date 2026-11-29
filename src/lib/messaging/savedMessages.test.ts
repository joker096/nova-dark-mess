/// <reference types="vitest/globals" />

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  getSavedMessages,
  isSaved,
  saveMessage,
  unsaveMessage,
  subscribeSavedChanges,
} from './savedMessages';

const STORAGE_PREFIX = 'nova_saved_';

const entry: Parameters<typeof saveMessage>[0] = {
  chatId: 'chat-1',
  chatName: 'Katie',
  messageId: 'msg-1',
  text: 'Hello there',
  senderId: 'me',
  createdAt: 1_000_000_000_000,
};

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('saved messages', () => {
  it('starts empty', () => {
    expect(getSavedMessages()).toEqual([]);
  });

  it('saves and reloads a message', () => {
    saveMessage(entry);
    expect(isSaved('chat-1', 'msg-1')).toBe(true);
    const saved = getSavedMessages();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      chatId: 'chat-1',
      chatName: 'Katie',
      messageId: 'msg-1',
      text: 'Hello there',
      senderId: 'me',
    });
    expect(typeof saved[0].savedAt).toBe('number');
  });

  it('unsaves a message', () => {
    saveMessage(entry);
    unsaveMessage('chat-1', 'msg-1');
    expect(isSaved('chat-1', 'msg-1')).toBe(false);
    expect(getSavedMessages()).toHaveLength(0);
  });

  it('keeps idempotent on re-save', () => {
    saveMessage(entry);
    saveMessage(entry);
    expect(getSavedMessages()).toHaveLength(1);
  });

  it('survives page reload via localStorage', () => {
    saveMessage(entry);
    // Simulate a fresh module read by re-reading storage directly.
    const raw = localStorage.getItem(`${STORAGE_PREFIX}chat-1:msg-1`);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed.text).toBe('Hello there');
    expect(parsed.savedAt).toBeGreaterThan(0);
  });

  it('dispatches change events on save and unsave', () => {
    const listener = vi.fn();
    const unsub = subscribeSavedChanges(listener);
    saveMessage(entry);
    unsaveMessage('chat-1', 'msg-1');
    expect(listener).toHaveBeenCalledTimes(2);
    unsub();
    saveMessage(entry);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('ignores corrupt storage entries', () => {
    localStorage.setItem(`${STORAGE_PREFIX}bad:msg`, '{not-json');
    saveMessage(entry);
    expect(getSavedMessages()).toHaveLength(1);
  });
});
