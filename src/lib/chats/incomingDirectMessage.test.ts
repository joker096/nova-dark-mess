import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';

const { db, repository } = vi.hoisted(() => ({
  db: { isReady: vi.fn(), saveEncryptedMessageWithSessionKey: vi.fn() },
  repository: { appendMessages: vi.fn(), getChat: vi.fn() },
}));

vi.mock('../storage/db', () => ({ dbInstance: db }));
vi.mock('./chatRepository', () => ({ chatRepository: repository }));

import { persistIncomingDirectMessage, resolveIncomingDirectChatId } from './incomingDirectMessage';

describe('resolveIncomingDirectChatId', () => {
  it('uses the existing chat-to-fingerprint mapping when present', () => {
    expect(resolveIncomingDirectChatId('peer-fp', { 'mapped-chat': 'peer-fp' })).toBe('mapped-chat');
  });

  it('resolves a canonical direct chat ID before the chat screen has mounted', () => {
    repository.getChat.mockReturnValue({ id: 'nova_pk_0123456789abcdef', type: 'direct' });
    expect(resolveIncomingDirectChatId('nova_pk_0123456789abcdef', {})).toBe('nova_pk_0123456789abcdef');
  });

  it('does not route unknown peers into an unrelated chat', () => {
    repository.getChat.mockReturnValue(undefined);
    expect(resolveIncomingDirectChatId('unknown-peer', {})).toBeNull();
  });
});

describe('persistIncomingDirectMessage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('persists encrypted data before publishing the UI event', async () => {
    db.isReady.mockReturnValue(true);
    const order: string[] = [];
    db.saveEncryptedMessageWithSessionKey.mockImplementation(async () => { order.push('saved'); });
    repository.appendMessages.mockImplementation(() => { order.push('cached'); });
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ message: ChatMessage }>).detail;
      expect(detail.message.text).toBe('hello');
      order.push('published');
    };
    window.addEventListener('nova:p2p:message', listener);
    try {
      const message = await persistIncomingDirectMessage(
        'nova_pk_0123456789abcdef',
        'nova_pk_0123456789abcdef',
        'hello',
        { ratchet: 'next' },
        { signedPreKey: { keyId: 1 }, oneTimePreKeys: [] },
      );
      expect(order).toEqual(['saved', 'cached', 'published']);
      expect(db.saveEncryptedMessageWithSessionKey).toHaveBeenCalledWith(
        'nova_pk_0123456789abcdef',
        message.id,
        JSON.stringify({ kind: 'chat-message-v1', message }),
        'p2p:nova_pk_0123456789abcdef',
        { ratchet: 'next' },
        undefined,
        { signedPreKey: { keyId: 1 }, oneTimePreKeys: [] },
      );
      expect(repository.appendMessages).toHaveBeenCalledWith(
        'nova_pk_0123456789abcdef',
        [message],
      );
    } finally {
      window.removeEventListener('nova:p2p:message', listener);
    }
  });

  it('does not publish or cache when the encrypted vault is unavailable', async () => {
    db.isReady.mockReturnValue(false);
    const listener = vi.fn();
    window.addEventListener('nova:p2p:message', listener);
    try {
      await expect(persistIncomingDirectMessage(
        'nova_pk_0123456789abcdef',
        'nova_pk_0123456789abcdef',
        'must not be lost',
        { ratchet: 'next' },
      )).rejects.toThrow(/encrypted vault is unavailable/i);
      expect(db.saveEncryptedMessageWithSessionKey).not.toHaveBeenCalled();
      expect(repository.appendMessages).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('nova:p2p:message', listener);
    }
  });

  it('does not publish or cache when encrypted persistence fails', async () => {
    db.isReady.mockReturnValue(true);
    db.saveEncryptedMessageWithSessionKey.mockRejectedValue(new Error('transaction aborted'));
    const listener = vi.fn();
    window.addEventListener('nova:p2p:message', listener);
    try {
      await expect(persistIncomingDirectMessage(
        'nova_pk_0123456789abcdef',
        'nova_pk_0123456789abcdef',
        'retry me',
        { ratchet: 'next' },
      )).rejects.toThrow(/transaction aborted/i);
      expect(repository.appendMessages).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('nova:p2p:message', listener);
    }
  });
});
