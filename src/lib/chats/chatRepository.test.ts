import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { chatRepository } from './chatRepository';
import { MOCK_CHATS } from '../../data/mockMessengerData';
import type { ChatMessage } from '../../types/messenger';

describe('chatRepository', () => {
  it('exposes chats and looks them up by id', () => {
    const first = MOCK_CHATS[0];
    expect(chatRepository.listChats()).toBe(MOCK_CHATS);
    expect(chatRepository.getChat(first.id)).toBe(first);
    expect(chatRepository.getChat('does-not-exist')).toBeUndefined();
  });

  it('sums unread counters', () => {
    const expected = MOCK_CHATS.reduce((acc, chat) => acc + (chat.unreadCount || 0), 0);
    expect(chatRepository.totalUnread()).toBe(expected);
  });

  it('returns an empty list for chats without history', () => {
    expect(chatRepository.getMessages('no-such-chat')).toEqual([]);
  });

  it('sets, appends and deletes a chat history', () => {
    const id = 'repo-test-chat';
    const msg = (n: number) => ({ id: `m${n}`, text: `t${n}` }) as unknown as ChatMessage;
    try {
      chatRepository.setMessages(id, [msg(1)]);
      chatRepository.appendMessages(id, [msg(2)]);
      expect(chatRepository.getMessages(id).map((m) => m.id)).toEqual(['m1', 'm2']);
      expect(chatRepository.getHistories()[id]).toHaveLength(2);
    } finally {
      chatRepository.deleteHistory(id);
    }
    expect(chatRepository.getMessages(id)).toEqual([]);
    expect(id in chatRepository.getHistories()).toBe(false);
  });

  it('clears decrypted P2P histories without clearing demo histories', () => {
    const directId = 'nova_pk_0123456789abcdef';
    const demoId = MOCK_CHATS[0].id;
    const msg = { id: 'wipe-message', text: 'private P2P history' } as unknown as ChatMessage;
    const demoMessage = { id: 'demo-message', text: 'demo history' } as unknown as ChatMessage;
    chatRepository.setMessages(directId, [msg]);
    chatRepository.setMessages(demoId, [demoMessage]);

    chatRepository.clearDirectHistories();

    expect(chatRepository.getMessages(directId)).toEqual([]);
    expect(directId in chatRepository.getHistories()).toBe(false);
    expect(chatRepository.getMessages(demoId)).toEqual([demoMessage]);
    chatRepository.deleteHistory(demoId);
  });

  it('serves contact profiles', () => {
    const [id] = Object.keys(chatRepository.listProfiles());
    expect(chatRepository.getProfile(id)).toBe(chatRepository.listProfiles()[id]);
    expect(chatRepository.getProfile('nobody')).toBeUndefined();
  });
});

describe('chat data access boundary', () => {
  const ROOT = path.resolve(__dirname, '../..');
  const ALLOWED = new Set(['lib/chats/chatRepository.ts', 'data/mockMessengerData.ts']);
  const FORBIDDEN = /\b(MOCK_CHATS|CONTACT_PROFILES|CONVERSATION_HISTORIES|appendConversationHistory)\b/;

  function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, out);
      else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) out.push(full);
    }
    return out;
  }

  it('keeps mock chat data behind chatRepository', () => {
    const offenders = walk(ROOT)
      .map((file) => path.relative(ROOT, file).replace(/\\/g, '/'))
      .filter((rel) => !ALLOWED.has(rel))
      .filter((rel) => FORBIDDEN.test(fs.readFileSync(path.join(ROOT, rel), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
