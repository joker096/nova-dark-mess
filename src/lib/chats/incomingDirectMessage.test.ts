import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { withChatLifecycleLock } from '../storage/chatLifecycleLock';

const { db, repository } = vi.hoisted(() => ({
  db: { isReady: vi.fn(), loadChat: vi.fn(), saveEncryptedMessageWithSessionKey: vi.fn() },
  repository: { appendMessages: vi.fn(), getChat: vi.fn() },
}));

vi.mock('../storage/db', () => ({ dbInstance: db }));
vi.mock('./chatRepository', () => ({ chatRepository: repository }));

import { persistIncomingDirectMessage, persistIncomingDirectMessageWhileLifecycleLocked, resolveIncomingDirectChatId } from './incomingDirectMessage';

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
    vi.unstubAllGlobals();
  });

  it('persists encrypted data before publishing the UI event', async () => {
    db.isReady.mockReturnValue(true);
    db.loadChat.mockResolvedValue({ id: 'nova_pk_0123456789abcdef', type: 'direct' });
    vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });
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

  it('persists through a mapped chat ID while locking and validating the canonical peer', async () => {
    const peer = 'nova_pk_0123456789abcdef';
    db.isReady.mockReturnValue(true);
    db.loadChat.mockResolvedValue({ id: peer, type: 'direct' });
    vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });

    const message = await persistIncomingDirectMessage('mapped-chat', peer, 'mapped hello', { ratchet: 'next' });

    expect(db.loadChat).toHaveBeenCalledWith(`direct:${peer}`);
    expect(db.saveEncryptedMessageWithSessionKey).toHaveBeenCalledWith(
      'mapped-chat',
      message.id,
      JSON.stringify({ kind: 'chat-message-v1', message }),
      `p2p:${peer}`,
      { ratchet: 'next' },
      undefined,
      undefined,
    );
    expect(repository.appendMessages).toHaveBeenCalledWith('mapped-chat', [message]);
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
    db.loadChat.mockResolvedValue({ id: 'nova_pk_0123456789abcdef', type: 'direct' });
    vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });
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


describe('incoming direct-message lifecycle serialization', () => {
  const peer = 'nova_pk_0123456789abcdef';

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  function installSerialWebLocks(): string[] {
    const requestedNames: string[] = [];
    const queues = new Map<string, Promise<void>>();
    vi.stubGlobal('navigator', {
      locks: {
        async request<T>(name: string, callback: () => Promise<T> | T): Promise<T> {
          requestedNames.push(name);
          const previous = queues.get(name) ?? Promise.resolve();
          let release!: () => void;
          const gate = new Promise<void>((resolve) => { release = resolve; });
          const tail = previous.then(() => gate);
          queues.set(name, tail);
          await previous;
          try {
            return await callback();
          } finally {
            release();
            if (queues.get(name) === tail) queues.delete(name);
          }
        },
      },
    });
    return requestedNames;
  }

  it('persists under the P2P manager lifecycle lock without reacquiring it', async () => {
    const requestedNames = installSerialWebLocks();
    db.isReady.mockReturnValue(true);
    db.loadChat.mockResolvedValue({ id: peer, type: 'direct' });
    db.saveEncryptedMessageWithSessionKey.mockResolvedValue(undefined);

    const message = await withChatLifecycleLock(peer, () =>
      persistIncomingDirectMessageWhileLifecycleLocked(peer, peer, 'hello under lock', { ratchet: 'next' }),
    );

    expect(requestedNames).toEqual([`nova-chat-lifecycle:${peer}`]);
    expect(db.loadChat).toHaveBeenCalledWith(`direct:${peer}`);
    expect(db.saveEncryptedMessageWithSessionKey).toHaveBeenCalledWith(
      peer,
      message.id,
      JSON.stringify({ kind: 'chat-message-v1', message }),
      `p2p:${peer}`,
      { ratchet: 'next' },
      undefined,
      undefined,
    );
    expect(repository.appendMessages).toHaveBeenCalledWith(peer, [message]);
  });

  it('serializes inbound persistence before a later contact deletion', async () => {
    installSerialWebLocks();
    db.isReady.mockReturnValue(true);
    db.loadChat.mockResolvedValue({ id: peer, type: 'direct' });
    let releaseSave!: () => void;
    let enteredSave!: () => void;
    const saveEntered = new Promise<void>((resolve) => { enteredSave = resolve; });
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    db.saveEncryptedMessageWithSessionKey.mockImplementation(async () => {
      enteredSave();
      await saveGate;
    });

    const incoming = persistIncomingDirectMessage(peer, peer, 'hello', { ratchet: 'next' });
    await saveEntered;
    let deletionRan = false;
    const deletion = withChatLifecycleLock(peer, async () => { deletionRan = true; });
    await Promise.resolve();
    expect(deletionRan).toBe(false);
    releaseSave();
    await incoming;
    await deletion;
    expect(deletionRan).toBe(true);
    expect(repository.appendMessages).toHaveBeenCalledTimes(1);
  });

  it('rejects inbound persistence when contact deletion acquired the lock first', async () => {
    installSerialWebLocks();
    db.isReady.mockReturnValue(true);
    let releaseDelete!: () => void;
    let enteredDelete!: () => void;
    const deleteEntered = new Promise<void>((resolve) => { enteredDelete = resolve; });
    const deleteGate = new Promise<void>((resolve) => { releaseDelete = resolve; });
    let contactExists = true;
    db.loadChat.mockImplementation(async () => contactExists ? { id: peer, type: 'direct' } : null);

    const deletion = withChatLifecycleLock(peer, async () => {
      enteredDelete();
      await deleteGate;
      contactExists = false;
    });
    await deleteEntered;
    const incoming = persistIncomingDirectMessage(peer, peer, 'must be rejected', { ratchet: 'next' });
    releaseDelete();
    await deletion;
    await expect(incoming).rejects.toThrow(/contact has been removed/i);
    expect(db.saveEncryptedMessageWithSessionKey).not.toHaveBeenCalled();
    expect(repository.appendMessages).not.toHaveBeenCalled();
  });
});
