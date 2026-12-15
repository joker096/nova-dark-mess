import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';

const { db, repository } = vi.hoisted(() => ({
  db: { isReady: vi.fn(), saveEncryptedMessage: vi.fn() },
  repository: { appendMessages: vi.fn() },
}));

vi.mock('../storage/db', () => ({ dbInstance: db }));
vi.mock('./chatRepository', () => ({ chatRepository: repository }));

import { persistIncomingDirectMessage } from './incomingDirectMessage';

describe('persistIncomingDirectMessage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('persists encrypted data before publishing the UI event', async () => {
    db.isReady.mockReturnValue(true);
    const order: string[] = [];
    db.saveEncryptedMessage.mockImplementation(async () => { order.push('saved'); });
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
      );
      expect(order).toEqual(['saved', 'cached', 'published']);
      expect(db.saveEncryptedMessage).toHaveBeenCalledWith(
        'nova_pk_0123456789abcdef',
        message.id,
        JSON.stringify({ kind: 'chat-message-v1', message }),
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
      )).rejects.toThrow(/encrypted vault is unavailable/i);
      expect(db.saveEncryptedMessage).not.toHaveBeenCalled();
      expect(repository.appendMessages).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('nova:p2p:message', listener);
    }
  });

  it('does not publish or cache when encrypted persistence fails', async () => {
    db.isReady.mockReturnValue(true);
    db.saveEncryptedMessage.mockRejectedValue(new Error('transaction aborted'));
    const listener = vi.fn();
    window.addEventListener('nova:p2p:message', listener);
    try {
      await expect(persistIncomingDirectMessage(
        'nova_pk_0123456789abcdef',
        'nova_pk_0123456789abcdef',
        'retry me',
      )).rejects.toThrow(/transaction aborted/i);
      expect(repository.appendMessages).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('nova:p2p:message', listener);
    }
  });
});
