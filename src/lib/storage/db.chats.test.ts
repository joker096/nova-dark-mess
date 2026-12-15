/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it } from 'vitest';
import { indexedDB as fakeIndexedDB, IDBKeyRange as fakeIDBKeyRange } from 'fake-indexeddb';

(globalThis as unknown as { indexedDB?: IDBFactory }).indexedDB = fakeIndexedDB as unknown as IDBFactory;
(globalThis as unknown as { IDBKeyRange?: unknown }).IDBKeyRange = fakeIDBKeyRange;

import { EncryptedDatabase } from './db';
import {
  getCreatedGroups,
  hydrateCreatedGroups,
  resetCreatedGroupsStore,
  setCreatedGroups,
} from '../chats/createdGroupsStore';
import type { ChatItem } from '../../types/messenger';

const DB_NAME = 'NovaDarkMessengerDB';

async function testKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function deleteDb(): Promise<void> {
  await new Promise<void>((resolve) => {
    const req = fakeIndexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

let current: EncryptedDatabase | null = null;
async function open(key?: CryptoKey): Promise<EncryptedDatabase> {
  const db = new EncryptedDatabase();
  await db.initializeWithKey(key ?? (await testKey()));
  current = db;
  return db;
}

describe('EncryptedDatabase chat index', () => {
  afterEach(async () => {
    current?.close();
    current = null;
    await deleteDb();
  });

  it('round-trips, overwrites and deletes chat entries', async () => {
    const db = await open();
    await db.saveChat('c1', { id: 'c1', name: 'One' });
    await db.saveChat('c2', { id: 'c2', name: 'Two' });
    await db.saveChat('c1', { id: 'c1', name: 'One renamed' });
    const chats = await db.loadChats<{ name: string }>();
    expect(chats.map((c) => c.id).sort()).toEqual(['c1', 'c2']);
    expect(chats.find((c) => c.id === 'c1')?.value.name).toBe('One renamed');
    await db.deleteChat('c2');
    expect((await db.loadChats()).map((c) => c.id)).toEqual(['c1']);
  });

  it('stores chat entries encrypted at rest', async () => {
    const db = await open();
    await db.saveChat('secret-chat', { name: 'Very Private Group' });
    db.close();
    const raw = await new Promise<string>((resolve, reject) => {
      const req = fakeIndexedDB.open(DB_NAME);
      req.onsuccess = () => {
        const tx = req.result.transaction('chat_index', 'readonly');
        const all = tx.objectStore('chat_index').getAll();
        all.onsuccess = () => {
          req.result.close();
          resolve(JSON.stringify(all.result));
        };
        all.onerror = () => reject(all.error);
      };
      req.onerror = () => reject(req.error);
    });
    expect(raw).not.toContain('Very Private Group');
    expect(raw).not.toContain('secret-chat'.repeat(2));
  });

  it('upgrades a v2 database without losing existing records', async () => {
    await new Promise<void>((resolve, reject) => {
      const req = fakeIndexedDB.open(DB_NAME, 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        const messages = db.createObjectStore('encrypted_messages', { keyPath: 'id' });
        messages.createIndex('chatId', 'chatId', { unique: false });
        db.createObjectStore('ratchet_sessions', { keyPath: 'key' });
        db.createObjectStore('prekey_store', { keyPath: 'key' });
        db.createObjectStore('security_settings', { keyPath: 'key' });
      };
      req.onsuccess = () => {
        const tx = req.result.transaction('security_settings', 'readwrite');
        tx.objectStore('security_settings').put({ key: 'legacy', marker: 'kept' });
        tx.oncomplete = () => {
          req.result.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });

    const db = await open();
    expect(await db.loadChats()).toEqual([]);
    await db.saveChat('after-upgrade', { ok: true });
    expect((await db.loadChats()).map((c) => c.id)).toEqual(['after-upgrade']);
    db.close();

    const marker = await new Promise<unknown>((resolve, reject) => {
      const req = fakeIndexedDB.open(DB_NAME);
      req.onsuccess = () => {
        const get = req.result.transaction('security_settings', 'readonly').objectStore('security_settings').get('legacy');
        get.onsuccess = () => {
          req.result.close();
          resolve(get.result);
        };
        get.onerror = () => reject(get.error);
      };
      req.onerror = () => reject(req.error);
    });
    expect(marker).toEqual({ key: 'legacy', marker: 'kept' });
  });

  it('includes chats in snapshots and restores them', async () => {
    const key = await testKey();
    const db = await open(key);
    await db.saveChat('c1', { id: 'c1' });
    const snapshot = await db.exportSnapshot();
    expect(snapshot.chats).toEqual([{ key: 'c1', value: { id: 'c1' } }]);

    await db.saveChat('c2', { id: 'c2' });
    await db.importSnapshot(snapshot);
    expect((await db.loadChats()).map((c) => c.id)).toEqual(['c1']);
  });

  it('restores backups made before schema v3 with an empty chat list', async () => {
    const db = await open();
    await db.saveChat('c1', { id: 'c1' });
    const snapshot = await db.exportSnapshot();
    delete snapshot.chats;
    await db.importSnapshot(snapshot);
    expect(await db.loadChats()).toEqual([]);
  });

  it('rejects malformed chat records before touching live data', async () => {
    const db = await open();
    await db.saveChat('keep', { id: 'keep' });
    const snapshot = await db.exportSnapshot();
    snapshot.chats = [{ key: '', value: 1 }];
    await expect(db.importSnapshot(snapshot)).rejects.toThrow(/invalid/i);
    expect((await db.loadChats()).map((c) => c.id)).toEqual(['keep']);
  });

  it('clearAll wipes the chat index', async () => {
    const db = await open();
    await db.saveChat('c1', { id: 'c1' });
    await db.clearAll();
    expect(await db.loadChats()).toEqual([]);
  });

  it('persists created groups through the real encrypted database', async () => {
    const key = await testKey();
    const group: ChatItem = { id: 'g-real', name: 'Real', avatar: '', snippet: '', time: '', type: 'group' };
    resetCreatedGroupsStore(true);
    localStorage.clear();
    const first = await open(key);
    await hydrateCreatedGroups(first);
    setCreatedGroups([group]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(localStorage.getItem('nova_created_groups')).toBeNull();
    first.close();

    resetCreatedGroupsStore();
    const second = await open(key);
    await hydrateCreatedGroups(second);
    expect(getCreatedGroups()).toEqual([group]);
    resetCreatedGroupsStore();
  });
});
