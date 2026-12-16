/// <reference types="vitest/globals" />

import { describe, it, expect, vi } from 'vitest';
import { indexedDB as fakeIndexedDB, IDBKeyRange as fakeIDBKeyRange } from 'fake-indexeddb';

// Install fake IndexedDB before importing the module that uses it.
(globalThis as unknown as { indexedDB?: IDBFactory }).indexedDB =
  fakeIndexedDB as unknown as IDBFactory;

// EncryptedDatabase.getEncryptedMessages queries index.getAll(IDBKeyRange.only(...)).
// Use fake-indexeddb's real IDBKeyRange: a hand-rolled shim matched every row,
// so lookups by chat id returned messages from other chats.
(globalThis as unknown as { IDBKeyRange?: unknown }).IDBKeyRange = fakeIDBKeyRange;

import { EncryptedDatabase } from './db';

const TEST_PASSPHRASE = 'test-passphrase-123';

const DB_NAME = 'NovaDarkMessengerDB';

async function deriveTestKey(): Promise<CryptoKey> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(TEST_PASSPHRASE),
    'PBKDF2',
    false,
    ['deriveKey'],
  ).then((key) =>
    crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256',
      },
      key,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    ),
  );
}

let currentDb: EncryptedDatabase | null = null;

async function openDb(): Promise<EncryptedDatabase> {
  const db = new EncryptedDatabase();
  const masterKey = await deriveTestKey();
  await db.initializeWithKey(masterKey);
  currentDb = db;
  return db;
}

describe('EncryptedDatabase', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    // Close the database connection and delete the database between tests
    // to avoid cross-test contamination (each test uses a different master key).
    if (currentDb) {
      currentDb.close();
      currentDb = null;
    }
    const idb = (globalThis as unknown as { indexedDB?: IDBFactory }).indexedDB;
    if (idb) {
      await new Promise<void>((resolve) => {
        const req = idb.deleteDatabase(DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
        setTimeout(() => resolve(), 1000);
      });
    }
  });

  it('rejects an encrypted message/session write that finishes after chat deletion', async () => {
    const db = await openDb();
    const chatId = 'nova_pk_0123456789abcdef';
    const sessionKey = `p2p:${chatId}`;
    const pendingKey = `p2p_pending:nova_pk_aaaaaaaaaaaaaaaa:${chatId}`;
    await db.saveChat(`direct:${chatId}`, { id: chatId, type: 'direct' });

    const originalEncrypt = crypto.subtle.encrypt.bind(crypto.subtle);
    let releaseEncryption!: () => void;
    const encryptionGate = new Promise<void>((resolve) => { releaseEncryption = resolve; });
    const encryptSpy = vi.spyOn(crypto.subtle, 'encrypt');
    let blockNextEncryption = true;
    encryptSpy.mockImplementation((async (...args: Parameters<SubtleCrypto['encrypt']>) => {
      if (blockNextEncryption) {
        blockNextEncryption = false;
        await encryptionGate;
      }
      return originalEncrypt(...args);
    }) as typeof crypto.subtle.encrypt);

    const pendingWrite = db.saveSessionAndPendingPayloads(
      sessionKey,
      { ratchet: 'late-session' },
      pendingKey,
      [{ ciphertext: 'late-payload' }],
    );
    await Promise.resolve();
    await db.deleteChatData(chatId, sessionKey, pendingKey, `direct:${chatId}`);
    releaseEncryption();

    await expect(pendingWrite).rejects.toThrow(/chat data changed/i);
    encryptSpy.mockRestore();
    expect(await db.getEncryptedMessages(chatId)).toEqual([]);
    expect(await db.loadSession(sessionKey)).toBeNull();
    expect(await db.loadSetting(pendingKey)).toBeNull();
  });

  it('atomically deletes only the selected chat messages, ratchet session, and index entry', async () => {
    const db = await openDb();
    const targetChat = 'nova_pk_0123456789abcdef';
    const otherChat = 'nova_pk_fedcba9876543210';

    await db.saveEncryptedMessage(targetChat, 'target-message-1', JSON.stringify({ text: 'target one' }));
    await db.saveEncryptedMessage(targetChat, 'target-message-2', JSON.stringify({ text: 'target two' }));
    await db.saveEncryptedMessage(otherChat, 'other-message-1', JSON.stringify({ text: 'keep this' }));
    const targetSessionKey = `p2p:${targetChat}`;
    const otherSessionKey = `p2p:${otherChat}`;
    const targetPendingKey = `p2p_pending:nova_pk_aaaaaaaaaaaaaaaa:${targetChat}`;
    const otherPendingKey = `p2p_pending:nova_pk_aaaaaaaaaaaaaaaa:${otherChat}`;
    await db.saveSession(targetSessionKey, { ratchet: 'target-session' });
    await db.saveSession(otherSessionKey, { ratchet: 'other-session' });
    await db.savePendingPayloads(targetPendingKey, [{ ciphertext: 'target' }]);
    await db.savePendingPayloads(otherPendingKey, [{ ciphertext: 'keep' }]);
    await db.saveChat(`direct:${targetChat}`, { id: targetChat, type: 'direct' });
    await db.saveChat(`direct:${otherChat}`, { id: otherChat, type: 'direct' });

    await db.deleteChatData(targetChat, targetSessionKey, targetPendingKey, `direct:${targetChat}`);

    expect(await db.getEncryptedMessages(targetChat)).toEqual([]);
    expect((await db.getEncryptedMessages(otherChat)).map((value) => JSON.parse(value))).toEqual([
      { text: 'keep this' },
    ]);
    expect(await db.loadSession(targetSessionKey)).toBeNull();
    expect(await db.loadSession(otherSessionKey)).toEqual({ ratchet: 'other-session' });
    expect(await db.loadSetting(targetPendingKey)).toBeNull();
    expect(await db.loadSetting(otherPendingKey)).toEqual([{ ciphertext: 'keep' }]);
    expect(await db.loadChats()).toEqual([
      { id: `direct:${otherChat}`, value: { id: otherChat, type: 'direct' } },
    ]);
  });

  it('commits an encrypted attachment cleanup job in the same transaction as chat deletion', async () => {
    const db = await openDb();
    const chatId = 'nova_pk_0123456789abcdef';
    const otherChat = 'nova_pk_fedcba9876543210';
    const attachmentKey = 'received_attachment_v2:transfer-owned-by-chat';
    const otherAttachmentKey = 'received_attachment_v2:other-chat-attachment';
    await db.saveEncryptedMessage(chatId, 'file-message', JSON.stringify({
      kind: 'chat-message-v1',
      message: {
        id: 'file-message',
        senderId: 'other',
        time: '12:00',
        document: { name: 'secret.bin', storageKey: attachmentKey },
      },
    }));
    await db.saveEncryptedMessage(otherChat, 'other-file-message', JSON.stringify({
      kind: 'chat-message-v1',
      message: {
        id: 'other-file-message',
        senderId: 'other',
        time: '12:01',
        document: { name: 'keep.bin', storageKey: otherAttachmentKey },
      },
    }));

    await db.deleteChatData(
      chatId,
      `p2p:${chatId}`,
      `p2p_pending:nova_pk_aaaaaaaaaaaaaaaa:${chatId}`,
      `direct:${chatId}`,
    );

    const cleanupJobs = await db.listSettingRecords('chat_delete_cleanup_v1:');
    expect(await db.getEncryptedMessages(chatId)).toEqual([]);
    expect(await db.getEncryptedMessages(otherChat)).toHaveLength(1);
    expect(cleanupJobs).toHaveLength(1);
    expect(await db.loadSetting(cleanupJobs[0].key)).toEqual({
      version: 1,
      chatId,
      attachmentKeys: [attachmentKey],
      transferCleanupPending: true,
    });
  });

  it('finds live attachment references but ignores deleted-message tombstones', async () => {
    const db = await openDb();
    const targetChat = 'nova_pk_0123456789abcdef';
    const otherChat = 'nova_pk_fedcba9876543210';
    const sharedKey = 'received_attachment_v2:shared-transfer';
    const tombstoneKey = 'received_attachment_v1:legacy-transfer';
    await db.saveEncryptedMessage(targetChat, 'target-file', JSON.stringify({
      kind: 'chat-message-v1',
      message: {
        id: 'target-file',
        senderId: 'other',
        time: '12:00',
        document: { storageKey: sharedKey },
      },
    }));
    await db.saveEncryptedMessage(otherChat, 'other-file', JSON.stringify({
      kind: 'chat-message-deleted-v1',
      id: 'other-file',
      storageKey: tombstoneKey,
    }));

    await expect(db.getReferencedAttachmentKeys()).resolves.toEqual(new Set([sharedKey]));
  });

  it('includes cleanup-pending tombstone attachments in the durable chat deletion job', async () => {
    const db = await openDb();
    const chatId = 'nova_pk_0123456789abcdef';
    const tombstoneKey = 'received_attachment_v2:interrupted-delete';
    await db.saveEncryptedMessage(chatId, 'deleted-file-message', JSON.stringify({
      kind: 'chat-message-deleted-v1',
      id: 'deleted-file-message',
      storageKey: tombstoneKey,
    }), undefined, true);

    await db.deleteChatData(
      chatId,
      `p2p:${chatId}`,
      `p2p_pending:nova_pk_aaaaaaaaaaaaaaaa:${chatId}`,
      `direct:${chatId}`,
    );

    const cleanupJobs = await db.listSettingRecords('chat_delete_cleanup_v1:');
    expect(cleanupJobs).toHaveLength(1);
    expect(await db.loadSetting(cleanupJobs[0].key)).toMatchObject({
      chatId,
      attachmentKeys: [tombstoneKey],
      transferCleanupPending: true,
    });
  });

  it('fails closed on malformed attachment references before deleting chat data', async () => {
    const db = await openDb();
    const chatId = 'nova_pk_0123456789abcdef';
    await db.saveEncryptedMessage(chatId, 'bad-file-message', JSON.stringify({
      kind: 'chat-message-v1',
      message: {
        id: 'bad-file-message',
        senderId: 'other',
        time: '12:00',
        document: { storageKey: 'security_settings:unrelated-secret' },
      },
    }));

    await expect(db.deleteChatData(
      chatId,
      `p2p:${chatId}`,
      `p2p_pending:nova_pk_aaaaaaaaaaaaaaaa:${chatId}`,
      `direct:${chatId}`,
    )).rejects.toThrow(/invalid attachment storage key/i);

    expect(await db.getEncryptedMessages(chatId)).toHaveLength(1);
    expect((await db.listSettingRecords('chat_delete_cleanup_v1:'))).toEqual([]);
  });

  it('initializes and round-trips a message', async () => {
    const db = await openDb();
    await db.saveEncryptedMessage('chat-1', 'msg-1', JSON.stringify({ text: 'hello' }));
    const messages = await db.getEncryptedMessages('chat-1');
    expect(messages).toHaveLength(1);
    expect(JSON.parse(messages[0])).toEqual({ text: 'hello' });
  });

  it('lists matching encrypted setting metadata without exposing setting values', async () => {
    const db = await openDb();
    await db.saveSetting('received_attachment_v2:transfer-a:staging:abc:chunk:0', {
      secret: 'must-not-be-returned',
    });
    await db.saveSetting('unrelated-setting', { value: 'hidden' });

    const records = await db.listSettingRecords('received_attachment_v2:');

    expect(records).toHaveLength(1);
    expect(records[0].key).toBe('received_attachment_v2:transfer-a:staging:abc:chunk:0');
    expect(records[0].updatedAt).toEqual(expect.any(Number));
    expect(JSON.stringify(records)).not.toContain('must-not-be-returned');
  });

  it('upserts a retried received-file message by its stable transfer ID', async () => {
    const db = await openDb();
    const messageId = 'received-file-transfer-retry';
    await db.saveEncryptedMessage('chat-1', messageId, JSON.stringify({
      kind: 'chat-message-v1',
      message: { id: messageId, document: { name: 'first.bin', storageKey: 'received_attachment_v2:transfer-retry' } },
    }));
    await db.saveEncryptedMessage('chat-1', messageId, JSON.stringify({
      kind: 'chat-message-v1',
      message: { id: messageId, document: { name: 'first.bin', storageKey: 'received_attachment_v2:transfer-retry' } },
    }));

    const messages = await db.getEncryptedMessages('chat-1');
    expect(messages).toHaveLength(1);
    expect(JSON.parse(messages[0])).toMatchObject({
      kind: 'chat-message-v1',
      message: { id: messageId },
    });
  });

  it('batch writes and reads multiple records in one transaction', async () => {
    const db = await openDb();
    await db.batchPutEncryptedRecords('encrypted_messages', [
      { key: 'k1', plaintext: 'value-1' },
      { key: 'k2', plaintext: 'value-2' },
      { key: 'k3', plaintext: 'value-3' },
    ]);

    const results = await db.batchGetEncryptedRecords('encrypted_messages', ['k1', 'k2', 'k3']);
    expect(results.get('k1')).toBe('value-1');
    expect(results.get('k2')).toBe('value-2');
    expect(results.get('k3')).toBe('value-3');
  });

  it('returns empty map for missing batch keys', async () => {
    const db = await openDb();
    await db.batchPutEncryptedRecords('encrypted_messages', [
      { key: 'k1', plaintext: 'value-1' },
    ]);

    const results = await db.batchGetEncryptedRecords('encrypted_messages', ['k1', 'k2']);
    expect(results.get('k1')).toBe('value-1');
    expect(results.has('k2')).toBe(false);
  });

  it('saves message and session in a single transaction', async () => {
    const db = await openDb();
    await db.saveEncryptedMessageWithSession(
      'chat-1',
      'msg-1',
      JSON.stringify({ text: 'hello' }),
      { ratchet: 'state' },
    );

    const messages = await db.getEncryptedMessages('chat-1');
    expect(messages).toHaveLength(1);

    const session = await db.loadSession('chat-1');
    expect(session).toEqual({ ratchet: 'state' });
  });

  it('atomically saves an incoming message with its namespaced P2P ratchet session', async () => {
    const db = await openDb();
    await db.saveEncryptedMessageWithSessionKey(
      'nova_pk_0123456789abcdef',
      'p2p-message-1',
      JSON.stringify({ kind: 'chat-message-v1', message: { text: 'hello' } }),
      'p2p:nova_pk_0123456789abcdef',
      { ratchet: 'advanced' },
      undefined,
      { signedPreKey: { keyId: 1 }, oneTimePreKeys: [] },
    );

    const messages = await db.getEncryptedMessages('nova_pk_0123456789abcdef');
    expect(messages).toHaveLength(1);
    expect(JSON.parse(messages[0])).toMatchObject({
      kind: 'chat-message-v1',
      message: { text: 'hello' },
    });
    expect(await db.loadSession('p2p:nova_pk_0123456789abcdef')).toEqual({ ratchet: 'advanced' });
    expect(await db.loadPreKeyStore('self')).toEqual({ signedPreKey: { keyId: 1 }, oneTimePreKeys: [] });
    expect(await db.loadSession('nova_pk_0123456789abcdef')).toBeNull();
  });

  it('deletes a message', async () => {
    const db = await openDb();
    await db.saveEncryptedMessage('chat-1', 'msg-1', JSON.stringify({ text: 'hello' }));
    expect((await db.getEncryptedMessages('chat-1'))).toHaveLength(1);

    await db.deleteEncryptedMessage('msg-1');
    expect((await db.getEncryptedMessages('chat-1'))).toHaveLength(0);
  });

  it('retains expired messages on read so linked attachments can be cleaned safely', async () => {
    const db = await openDb();
    const now = Date.now();
    await db.saveEncryptedMessage(
      'chat-1',
      'msg-expired',
      JSON.stringify({ text: 'old' }),
      now - 1000,
    );
    await db.saveEncryptedMessage(
      'chat-1',
      'msg-valid',
      JSON.stringify({ text: 'new' }),
      now + 10000,
    );

    const messages = await db.getEncryptedMessages('chat-1');
    expect(messages).toHaveLength(2);
    expect(messages.map((message) => JSON.parse(message))).toEqual([
      { text: 'old' },
      { text: 'new' },
    ]);
  });

  it('exports a snapshot with all records', async () => {
    const db = await openDb();
    await db.saveEncryptedMessage('chat-1', 'msg-1', JSON.stringify({ text: 'a' }));
    await db.saveSetting('theme', 'dark');
    await db.savePreKeyStore('user-1', { keys: [] });

    const snapshot = await db.exportSnapshot();
    expect(snapshot.messages).toHaveLength(1);
    expect(snapshot.settings).toHaveLength(1);
    expect(snapshot.prekeys).toHaveLength(1);
    expect(snapshot.settings[0].key).toBe('theme');
  });

  it('validates a backup snapshot before replacing existing records', async () => {
    const db = await openDb();
    await db.saveEncryptedMessage('chat-live', 'msg-live', JSON.stringify({ text: 'keep me' }));
    await db.saveSetting('keep-setting', { value: 'original' });

    await expect(db.importSnapshot({
      messages: [{ id: 'duplicate', chatId: 'chat', timestamp: 1, payload: '{}' },
        { id: 'duplicate', chatId: 'chat', timestamp: 2, payload: '{}' }],
      sessions: [],
      prekeys: [],
      settings: [],
    })).rejects.toThrow('Backup contains invalid or duplicate message records');

    expect(await db.getEncryptedMessages('chat-live')).toHaveLength(1);
    expect(await db.loadSetting('keep-setting')).toEqual({ value: 'original' });
  });

  it('atomically replaces messages, sessions, prekeys, and settings from a snapshot', async () => {
    const db = await openDb();
    await db.saveEncryptedMessage('chat-old', 'msg-old', JSON.stringify({ text: 'old' }));
    await db.saveSetting('old-setting', true);

    await db.importSnapshot({
      messages: [{ id: 'msg-new', chatId: 'chat-new', timestamp: 123, payload: JSON.stringify({ text: 'new' }) }],
      sessions: [{ key: 'session-new', value: { ratchet: 1 } }],
      prekeys: [{ key: 'prekey-new', value: { keyId: 2 } }],
      settings: [{ key: 'setting-new', value: { restored: true } }],
    });

    expect(await db.getEncryptedMessages('chat-old')).toHaveLength(0);
    expect(JSON.parse((await db.getEncryptedMessages('chat-new'))[0])).toEqual({ text: 'new' });
    expect(await db.loadSession('session-new')).toEqual({ ratchet: 1 });
    expect(await db.loadPreKeyStore('prekey-new')).toEqual({ keyId: 2 });
    expect(await db.loadSetting('setting-new')).toEqual({ restored: true });
    expect(await db.loadSetting('old-setting')).toBeNull();
  });

  it('deletes a setting from the encrypted store', async () => {
    const db = await openDb();
    await db.saveSetting('p2p_pending:test', [{ id: 'encrypted-payload' }]);
    expect(await db.loadSetting('p2p_pending:test')).toEqual([{ id: 'encrypted-payload' }]);
    await db.deleteSetting('p2p_pending:test');
    expect(await db.loadSetting('p2p_pending:test')).toBeNull();
  });

  it('loads and saves sessions and prekeys', async () => {
    const db = await openDb();
    await db.saveSession('chat-1', { sessionKey: 'abc' });
    const session = await db.loadSession<{ sessionKey: string }>('chat-1');
    expect(session).toEqual({ sessionKey: 'abc' });

    await db.savePreKeyStore('user-1', { publicKey: 'pk' });
    const prekeys = await db.loadPreKeyStore<{ publicKey: string }>('user-1');
    expect(prekeys).toEqual({ publicKey: 'pk' });
  });

  it('reopens an encrypted database with the same master key', async () => {
    const db = new EncryptedDatabase();
    const masterKey = await deriveTestKey();
    await db.initializeWithKey(masterKey);
    await db.saveEncryptedMessage('chat-persisted', 'msg-persisted', JSON.stringify({ text: 'survives restart' }));
    db.close();

    expect(db.isReady()).toBe(false);
    await db.initializeWithKey(masterKey);
    expect(db.isReady()).toBe(true);
    const messages = await db.getEncryptedMessages('chat-persisted');
    expect(messages).toHaveLength(1);
    expect(JSON.parse(messages[0])).toEqual({ text: 'survives restart' });
    db.close();
  });

  it('finds cleanup-pending tombstones without an expiry timestamp', async () => {
    const db = await openDb();
    const tombstone = JSON.stringify({
      kind: 'chat-message-deleted-v1',
      id: 'msg-cleanup-pending',
      storageKey: 'received_attachment_v2:transfer-pending',
    });
    await db.saveEncryptedMessage(
      'chat-cleanup',
      'msg-cleanup-pending',
      tombstone,
      undefined,
      true,
    );

    const pending = await db.getExpiredEncryptedMessages();
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      id: 'msg-cleanup-pending',
      chatId: 'chat-cleanup',
      cleanupPending: true,
      payload: tombstone,
    });
  });

  it('preserves cleanup-pending tombstones through encrypted backup and restore', async () => {
    const db = await openDb();
    const payload = JSON.stringify({
      kind: 'chat-message-deleted-v1',
      id: 'msg-backup-tombstone',
      storageKey: 'received_attachment_v2:transfer-backup',
    });
    await db.saveEncryptedMessage('chat-backup', 'msg-backup-tombstone', payload, undefined, true);

    const snapshot = await db.exportSnapshot();
    expect(snapshot.messages[0].cleanupPending).toBe(true);

    await db.importSnapshot(snapshot);
    const pending = await db.getExpiredEncryptedMessages();
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      id: 'msg-backup-tombstone',
      cleanupPending: true,
      payload,
    });
  });

  it('retains expired ciphertext across database restart for attachment-aware cleanup', async () => {
    const db = new EncryptedDatabase();
    const masterKey = await deriveTestKey();
    await db.initializeWithKey(masterKey);
    await db.saveEncryptedMessage(
      'chat-expiry-restart',
      'msg-expired-restart',
      JSON.stringify({
        kind: 'chat-message-v1',
        message: {
          id: 'msg-expired-restart',
          expiresAt: Date.now() - 1000,
          document: { storageKey: 'received_attachment_v2:transfer-expired' },
        },
      }),
      Date.now() - 1000,
    );
    db.close();

    await db.initializeWithKey(masterKey);
    const messages = await db.getEncryptedMessages('chat-expiry-restart');
    expect(messages).toHaveLength(1);
    expect(JSON.parse(messages[0])).toMatchObject({
      kind: 'chat-message-v1',
      message: {
        id: 'msg-expired-restart',
        document: { storageKey: 'received_attachment_v2:transfer-expired' },
      },
    });
    db.close();
  });

  it('does not resurrect the database when initialization is closed before open completes', async () => {
    const db = new EncryptedDatabase();
    const initialization = db.initializeWithKey(await deriveTestKey());

    // IndexedDB open completes asynchronously. A vault lock/logout between
    // open() and onsuccess must invalidate the pending connection.
    db.close();

    await expect(initialization).rejects.toThrow('superseded');
    expect(db.isReady()).toBe(false);
    db.close();
  });

  it('isReady returns false before initialization', () => {
    const db = new EncryptedDatabase();
    expect(db.isReady()).toBe(false);
  });

  it('atomically stores ratchet state with its encrypted pending ciphertext queue', async () => {
    const db = await openDb();
    const sessionKey = 'p2p:peer-atomic';
    const pendingKey = 'p2p_pending:self:peer-atomic';
    const session = { sendCounter: 7, rootKey: 'test-state' };
    const payloads = [{ ciphertext: 'opaque-ciphertext', counter: 7 }];

    await db.saveSessionAndPendingPayloads(sessionKey, session, pendingKey, payloads);
    expect(await db.loadSession(sessionKey)).toEqual(session);
    expect(await db.loadSetting(pendingKey)).toEqual(payloads);

    const nextSession = { sendCounter: 8, rootKey: 'next-test-state' };
    await db.saveSessionAndPendingPayloads(sessionKey, nextSession, pendingKey, []);
    expect(await db.loadSession(sessionKey)).toEqual(nextSession);
    expect(await db.loadSetting(pendingKey)).toBeNull();
  });

  it('atomically commits ACK outbox removal with one-time prekey consumption', async () => {
    const db = await openDb();
    const sessionKey = 'p2p:peer-ack';
    const pendingKey = 'p2p_pending:self:peer-ack';
    const session = { recvCount: 12, receivedPacketIds: ['ack-packet'] };
    const preKeys = {
      signedPreKey: { keyId: 3 },
      oneTimePreKeys: [{ keyId: 8 }],
    };

    await db.saveSessionAndPendingPayloads(
      sessionKey,
      session,
      pendingKey,
      [],
      preKeys,
    );

    expect(await db.loadSession(sessionKey)).toEqual(session);
    expect(await db.loadSetting(pendingKey)).toBeNull();
    expect(await db.loadPreKeyStore('self')).toEqual(preKeys);
  });

});
