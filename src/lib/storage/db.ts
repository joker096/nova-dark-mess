import { encryptAESGCM, decryptAESGCM, EncryptedData } from '../crypto/aes';
import { deriveKeyFromPassphrase } from './kdf';

const DB_NAME = 'NovaDarkMessengerDB';
const DB_VERSION = 3;
const STORE_MESSAGES = 'encrypted_messages';
const STORE_SESSIONS = 'ratchet_sessions';
const STORE_PREKEYS = 'prekey_store';
const STORE_SETTINGS = 'security_settings';
/** Encrypted chat list entries (one record per chat id). Added in schema v3. */
const STORE_CHATS = 'chat_index';

function zip<T, U>(a: T[], b: U[]): Array<[T, U]> {
  const len = Math.min(a.length, b.length);
  const out: Array<[T, U]> = new Array(len);
  for (let i = 0; i < len; i++) out[i] = [a[i], b[i]];
  return out;
}

export interface StoredEncryptedMessage {
  id: string;
  chatId: string;
  encryptedData: EncryptedData;
  timestamp: number;
  expiresAt?: number;
  /** Durable cleanup work marker for tombstones whose attachment cleanup is pending. */
  cleanupPending?: boolean;
}

export interface ExpiredEncryptedMessage {
  id: string;
  chatId: string;
  payload: string;
  expiresAt?: number;
  cleanupPending?: boolean;
}

interface StoredEncryptedRecord {
  key: string;
  id?: string; // Set when the store uses a different keyPath (e.g. STORE_MESSAGES uses 'id')
  encryptedData: EncryptedData;
  updatedAt: number;
}

export interface DatabaseSnapshot {
  messages: Array<{
    id: string;
    chatId: string;
    timestamp: number;
    payload: string;
    expiresAt?: number;
    cleanupPending?: boolean;
  }>;
  sessions: Array<{ key: string; value: unknown }>;
  prekeys: Array<{ key: string; value: unknown }>;
  settings: Array<{ key: string; value: unknown }>;
  /** Absent in backups made before schema v3. */
  chats?: Array<{ key: string; value: unknown }>;
}

export class EncryptedDatabase {
  private db: IDBDatabase | null = null;
  private masterKey: CryptoKey | null = null;
  private openGeneration = 0;
  private readonly chatWriteEpochs = new Map<string, number>();
  private readonly deletingChats = new Set<string>();

  private captureChatWriteEpoch(chatId: string): number {
    if (this.deletingChats.has(chatId)) throw new Error('Chat data is being deleted.');
    return this.chatWriteEpochs.get(chatId) ?? 0;
  }

  private assertChatWriteEpoch(chatId: string, epoch: number, db: IDBDatabase, masterKey: CryptoKey): void {
    if (this.db !== db || this.masterKey !== masterKey || this.deletingChats.has(chatId) || (this.chatWriteEpochs.get(chatId) ?? 0) !== epoch) {
      throw new Error('Chat data changed while the encrypted write was in progress.');
    }
  }

  public isReady(): boolean {
    return this.db !== null && this.masterKey !== null;
  }

  public close(): void {
    // Invalidate any open() request that has not completed yet. Otherwise an
    // older asynchronous open can resurrect a connection after logout/lock.
    this.openGeneration += 1;
    this.db?.close();
    this.db = null;
    this.masterKey = null;
  }

  public async initialize(passphrase: string, salt?: Uint8Array): Promise<void> {
    const saltValue = salt ?? crypto.getRandomValues(new Uint8Array(16));
    const masterKey = await deriveKeyFromPassphrase(passphrase, saltValue);
    return this.initializeWithKey(masterKey);
  }

  public async initializeWithKey(masterKey: CryptoKey): Promise<void> {
    this.close();
    const generation = this.openGeneration;
    this.masterKey = masterKey;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_MESSAGES)) {
          const store = db.createObjectStore(STORE_MESSAGES, { keyPath: 'id' });
          store.createIndex('chatId', 'chatId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
          db.createObjectStore(STORE_SESSIONS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_PREKEYS)) {
          db.createObjectStore(STORE_PREKEYS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_CHATS)) {
          db.createObjectStore(STORE_CHATS, { keyPath: 'key' });
        }
      };

      request.onsuccess = (event) => {
        const openedDb = (event.target as IDBOpenDBRequest).result;
        // A lock, logout, or newer initialization may have happened while
        // IndexedDB was opening. Never allow this stale request to revive it.
        if (generation !== this.openGeneration) {
          openedDb.close();
          reject(new Error('Database initialization was superseded.'));
          return;
        }

        openedDb.onversionchange = () => {
          if (this.db !== openedDb) return;
          openedDb.close();
          this.db = null;
          this.masterKey = null;
          this.openGeneration += 1;
        };
        this.db = openedDb;

        // Expired messages are retained until the chat layer can durably
        // tombstone them and clean any linked encrypted attachment. Deleting
        // ciphertext here would orphan attachments before their storage keys
        // can be recovered from the message payload.
        if (
          generation !== this.openGeneration ||
          this.db !== openedDb ||
          this.masterKey !== masterKey
        ) {
          reject(new Error('Database initialization was superseded.'));
          return;
        }
        resolve();
      };

      request.onerror = (event) => {
        if (generation === this.openGeneration) {
          this.db = null;
          this.masterKey = null;
        }
        reject((event.target as IDBOpenDBRequest).error ?? new Error('Database open failed.'));
      };
    });
  }

  private putEncryptedRecord(storeName: string, key: string, plaintext: string): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) return Promise.reject(new Error('DB not initialized'));

    return encryptAESGCM(plaintext, masterKey).then(
      (encryptedData) =>
        new Promise<void>((resolve, reject) => {
          // Encryption is asynchronous; the user may lock/close the vault
          // before it finishes. Do not write using a retired connection.
          if (this.db !== db || this.masterKey !== masterKey) {
            reject(new Error('Database connection changed during encryption.'));
            return;
          }
          let tx: IDBTransaction;
          try {
            tx = db.transaction(storeName, 'readwrite');
            const record: StoredEncryptedRecord = { key, encryptedData, updatedAt: Date.now() };
            tx.objectStore(storeName).put(record);
          } catch (error) {
            reject(error);
            return;
          }
          // Request success only means the request was queued/applied. The
          // transaction's complete event is the durable commit boundary.
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Encrypted record write failed.'));
          tx.onabort = () => reject(tx.error ?? new Error('Encrypted record write aborted.'));
        })
    );
  }

  /**
   * Writes multiple encrypted records in a single IndexedDB transaction.
   * Reduces transaction overhead compared to calling `putEncryptedRecord`
   * repeatedly.
   */
  public batchPutEncryptedRecords(
    storeName: string,
    entries: Array<{ key: string; plaintext: string }>,
  ): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) return Promise.reject(new Error('DB not initialized'));
    if (entries.length === 0) return Promise.resolve();

    return Promise.all(entries.map((e) => encryptAESGCM(e.plaintext, masterKey))).then(
      (encryptedDataList) =>
        new Promise<void>((resolve, reject) => {
          if (this.db !== db || this.masterKey !== masterKey) {
            reject(new Error('Database connection changed during encryption.'));
            return;
          }
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          for (const [entry, encryptedData] of zip(entries, encryptedDataList)) {
            const record: StoredEncryptedRecord = {
              key: entry.key,
              id: entry.key,
              encryptedData,
              updatedAt: Date.now(),
            };
            store.put(record);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error ?? new Error('Batch write transaction aborted'));
        })
    );
  }

  private getEncryptedRecord(storeName: string, key: string): Promise<string | null> {
    if (!this.db || !this.masterKey) return Promise.reject(new Error('DB not initialized'));

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = async () => {
        const record = req.result as StoredEncryptedRecord | undefined;
        if (!record) {
          resolve(null);
          return;
        }
        try {
          resolve(await decryptAESGCM(record.encryptedData, this.masterKey!));
        } catch (err) {
          reject(err);
        }
      };
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * Reads multiple encrypted records in a single IndexedDB transaction.
   * Returns a map keyed by record key; missing keys are absent from the map.
   */
  public batchGetEncryptedRecords(
    storeName: string,
    keys: string[],
  ): Promise<Map<string, string>> {
    if (!this.db || !this.masterKey) return Promise.reject(new Error('DB not initialized'));
    if (keys.length === 0) return Promise.resolve(new Map());

    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const results = new Map<string, string>();
      let pending = keys.length;

      for (const key of keys) {
        const req = store.get(key);
        req.onsuccess = async () => {
          const record = req.result as StoredEncryptedRecord | undefined;
          if (record) {
            try {
              results.set(key, await decryptAESGCM(record.encryptedData, this.masterKey!));
            } catch (err) {
              reject(err);
              return;
            }
          }
          pending -= 1;
          if (pending === 0) resolve(results);
        };
        req.onerror = () => reject(req.error);
      }
    });
  }

  private deleteRecord(storeName: string, key: string): Promise<void> {
    if (!this.db) return Promise.reject(new Error('DB not initialized'));
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Database delete transaction aborted'));
    });
  }

  public async saveEncryptedMessage(
    chatId: string,
    messageId: string,
    payloadJson: string,
    expiresAt?: number,
    cleanupPending = false,
  ): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const chatWriteEpoch = this.captureChatWriteEpoch(chatId);
    if (expiresAt !== undefined && !Number.isFinite(expiresAt)) {
      throw new Error('Message expiration must be a finite timestamp.');
    }
    const encryptedData = await encryptAESGCM(payloadJson, masterKey);
    this.assertChatWriteEpoch(chatId, chatWriteEpoch, db, masterKey);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MESSAGES, 'readwrite');
      const record: StoredEncryptedMessage = {
        id: messageId,
        chatId,
        encryptedData,
        timestamp: Date.now(),
        expiresAt,
        cleanupPending: cleanupPending || undefined,
      };
      const req = tx.objectStore(STORE_MESSAGES).put(record);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Message write transaction aborted'));
    });
  }

  public saveEncryptedMessageWithSession(
    chatId: string,
    messageId: string,
    payloadJson: string,
    session: unknown,
    expiresAt?: number,
  ): Promise<void> {
    return this.saveEncryptedMessageWithSessionKey(
      chatId, messageId, payloadJson, chatId, session, expiresAt,
    );
  }

  /** Atomically commits a message and ratchet session under a distinct session key. */
  public async saveEncryptedMessageWithSessionKey(
    chatId: string,
    messageId: string,
    payloadJson: string,
    sessionKey: string,
    session: unknown,
    expiresAt?: number,
    preKeyStore?: unknown,
  ): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const chatWriteEpoch = this.captureChatWriteEpoch(chatId);
    if (expiresAt !== undefined && !Number.isFinite(expiresAt)) {
      throw new Error('Message expiration must be a finite timestamp.');
    }

    const updatedAt = Date.now();
    const [encryptedData, encryptedSessionData, encryptedPreKeyData] = await Promise.all([
      encryptAESGCM(payloadJson, masterKey),
      encryptAESGCM(JSON.stringify(session), masterKey),
      preKeyStore === undefined ? Promise.resolve(null) : encryptAESGCM(JSON.stringify(preKeyStore), masterKey),
    ]);
    this.assertChatWriteEpoch(chatId, chatWriteEpoch, db, masterKey);

    return new Promise((resolve, reject) => {
      let tx: IDBTransaction;
      try {
        tx = db.transaction(
          encryptedPreKeyData ? [STORE_MESSAGES, STORE_SESSIONS, STORE_PREKEYS] : [STORE_MESSAGES, STORE_SESSIONS],
          'readwrite',
        );
        tx.objectStore(STORE_MESSAGES).put({
          id: messageId, chatId, encryptedData, timestamp: updatedAt, expiresAt,
        } satisfies StoredEncryptedMessage);
        tx.objectStore(STORE_SESSIONS).put({
          key: sessionKey, encryptedData: encryptedSessionData, updatedAt,
        } satisfies StoredEncryptedRecord);
        if (encryptedPreKeyData) {
          tx.objectStore(STORE_PREKEYS).put({
            key: 'self', encryptedData: encryptedPreKeyData, updatedAt,
          } satisfies StoredEncryptedRecord);
        }
      } catch (error) {
        reject(error);
        return;
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Encrypted message/session transaction aborted'));
    });
  }

  public async getEncryptedMessages(chatId: string): Promise<string[]> {
    if (!this.db || !this.masterKey) throw new Error('DB not initialized');
    // Do not purge expired rows here: the chat lifecycle must first read the
    // attachment storage key and commit a durable cleanup tombstone.
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(STORE_MESSAGES, 'readonly');
      const index = tx.objectStore(STORE_MESSAGES).index('chatId');
      const req = index.getAll(IDBKeyRange.only(chatId));

      req.onsuccess = async () => {
        const records = req.result as StoredEncryptedMessage[];
        try {
          const decryptedList: string[] = [];
          for (const rec of records.sort((a, b) => a.timestamp - b.timestamp)) {
            decryptedList.push(await decryptAESGCM(rec.encryptedData, this.masterKey!));
          }
          resolve(decryptedList);
        } catch (err) {
          reject(err);
        }
      };
      req.onerror = () => reject(req.error);
    });
  }


  /**
   * Returns expired message payloads without deleting them. The caller must
   * commit a durable tombstone and clean linked attachment storage first.
   */
  public async getExpiredEncryptedMessages(now = Date.now()): Promise<ExpiredEncryptedMessage[]> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');

    const records = await new Promise<StoredEncryptedMessage[]>((resolve, reject) => {
      const tx = db.transaction(STORE_MESSAGES, 'readonly');
      const request = tx.objectStore(STORE_MESSAGES).getAll();
      request.onsuccess = () => {
        const expired = (request.result as StoredEncryptedMessage[]).filter(
          (record) => record.cleanupPending === true || (record.expiresAt !== undefined && record.expiresAt <= now),
        );
        resolve(expired);
      };
      request.onerror = () => reject(request.error);
      tx.onerror = () => reject(tx.error);
    });

    if (this.db !== db || this.masterKey !== masterKey) {
      throw new Error('Database connection changed during expired-message scan.');
    }

    const expired: ExpiredEncryptedMessage[] = [];
    for (const record of records) {
      try {
        expired.push({
          id: record.id,
          chatId: record.chatId,
          expiresAt: record.expiresAt,
          cleanupPending: record.cleanupPending,
          payload: await decryptAESGCM(record.encryptedData, masterKey),
        });
      } catch (error) {
        // One damaged ciphertext must not prevent cleanup of unrelated expired
        // messages. Leave this record untouched for recovery/diagnostics.
        console.warn('Skipping undecryptable expired message record:', record.id, error);
      }
    }
    if (this.db !== db || this.masterKey !== masterKey) {
      throw new Error('Database connection changed during expired-message decryption.');
    }
    return expired;
  }

  public deleteEncryptedMessage(messageId: string): Promise<void> {
    return this.deleteRecord(STORE_MESSAGES, messageId);
  }


  /**
   * Atomically stores a new ratchet state and the exact ciphertexts that must
   * be delivered with that state. Encryption happens before opening the IDB
   * transaction so no asynchronous crypto work can auto-close the transaction.
   */
  public async saveSessionAndPendingPayloads(
    sessionKey: string,
    session: unknown,
    pendingKey: string,
    payloads: unknown[],
    preKeyStore?: unknown,
  ): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const chatWriteEpoch = this.captureChatWriteEpoch(sessionKey);

    const [encryptedSession, encryptedPending, encryptedPreKeys] = await Promise.all([
      encryptAESGCM(JSON.stringify(session), masterKey),
      payloads.length > 0
        ? encryptAESGCM(JSON.stringify(payloads), masterKey)
        : Promise.resolve(null),
      preKeyStore === undefined
        ? Promise.resolve(null)
        : encryptAESGCM(JSON.stringify(preKeyStore), masterKey),
    ]);
    this.assertChatWriteEpoch(sessionKey, chatWriteEpoch, db, masterKey);

    return new Promise((resolve, reject) => {
      let tx: IDBTransaction | null = null;
      try {
        const stores = encryptedPreKeys
          ? [STORE_SESSIONS, STORE_SETTINGS, STORE_PREKEYS]
          : [STORE_SESSIONS, STORE_SETTINGS];
        const transaction = db.transaction(stores, 'readwrite');
        tx = transaction;
        const updatedAt = Date.now();
        transaction.objectStore(STORE_SESSIONS).put({
          key: sessionKey,
          encryptedData: encryptedSession,
          updatedAt,
        } satisfies StoredEncryptedRecord);

        const pendingStore = transaction.objectStore(STORE_SETTINGS);
        if (encryptedPending) {
          pendingStore.put({
            key: pendingKey,
            encryptedData: encryptedPending,
            updatedAt,
          } satisfies StoredEncryptedRecord);
        } else {
          pendingStore.delete(pendingKey);
        }
        if (encryptedPreKeys) {
          transaction.objectStore(STORE_PREKEYS).put({
            key: 'self',
            encryptedData: encryptedPreKeys,
            updatedAt,
          } satisfies StoredEncryptedRecord);
        }
      } catch (error) {
        try { tx?.abort(); } catch { /* transaction may already be inactive */ }
        reject(error);
        return;
      }
      const transaction = tx;
      if (!transaction) return;
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Ratchet/outbox transaction failed.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Ratchet/outbox transaction aborted.'));
    });
  }

  public async saveSession(chatId: string, session: unknown): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const chatWriteEpoch = this.captureChatWriteEpoch(chatId);
    const encryptedData = await encryptAESGCM(JSON.stringify(session), masterKey);
    this.assertChatWriteEpoch(chatId, chatWriteEpoch, db, masterKey);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SESSIONS, 'readwrite');
      tx.objectStore(STORE_SESSIONS).put({ key: chatId, encryptedData, updatedAt: Date.now() } satisfies StoredEncryptedRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Ratchet session write transaction aborted'));
    });
  }

  public async loadSession<T>(chatId: string): Promise<T | null> {
    const value = await this.getEncryptedRecord(STORE_SESSIONS, chatId);
    return value ? (JSON.parse(value) as T) : null;
  }

  public deleteSession(chatId: string): Promise<void> {
    return this.deleteRecord(STORE_SESSIONS, chatId);
  }

  public savePreKeyStore(owner: string, store: unknown): Promise<void> {
    return this.putEncryptedRecord(STORE_PREKEYS, owner, JSON.stringify(store));
  }

  public async loadPreKeyStore<T>(owner: string): Promise<T | null> {
    const value = await this.getEncryptedRecord(STORE_PREKEYS, owner);
    return value ? (JSON.parse(value) as T) : null;
  }

  public saveSetting(key: string, value: unknown): Promise<void> {
    return this.putEncryptedRecord(STORE_SETTINGS, key, JSON.stringify(value));
  }

  /** Persist the P2P retry queue while honoring per-peer deletion epochs. */
  public async savePendingPayloads(key: string, payloads: unknown[]): Promise<void> {
    const match = /^p2p_pending:[^:]+:(nova_pk_[0-9a-f]{16})$/i.exec(key);
    if (!match) throw new Error('Invalid P2P pending-payload storage key.');
    if (payloads.length === 0) return this.deleteSetting(key);
    const chatId = match[1].toLowerCase();
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const chatWriteEpoch = this.captureChatWriteEpoch(chatId);
    const encryptedData = await encryptAESGCM(JSON.stringify(payloads), masterKey);
    this.assertChatWriteEpoch(chatId, chatWriteEpoch, db, masterKey);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({ key, encryptedData, updatedAt: Date.now() } satisfies StoredEncryptedRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('P2P pending-payload write transaction aborted'));
    });
  }

  public async loadSetting<T>(key: string): Promise<T | null> {
    const value = await this.getEncryptedRecord(STORE_SETTINGS, key);
    return value ? (JSON.parse(value) as T) : null;
  }

  /** Stores one chat list entry (encrypted). `chatId` is the record key. */
  public saveChat(chatId: string, value: unknown): Promise<void> {
    return this.putEncryptedRecord(STORE_CHATS, chatId, JSON.stringify(value));
  }

  /** Read one encrypted chat-index entry; absence means the contact is not active. */
  public async loadChat<T>(chatId: string): Promise<T | null> {
    const value = await this.getEncryptedRecord(STORE_CHATS, chatId);
    return value ? (JSON.parse(value) as T) : null;
  }

  /** Loads every stored chat list entry, in no particular order. */
  public async loadChats<T>(): Promise<Array<{ id: string; value: T }>> {
    const masterKey = this.masterKey;
    if (!this.db || !masterKey) throw new Error('DB not initialized');
    const records = await this.getAllRecords(STORE_CHATS);
    const output: Array<{ id: string; value: T }> = [];
    for (const record of records) {
      output.push({
        id: record.key,
        value: JSON.parse(await decryptAESGCM(record.encryptedData, masterKey)) as T,
      });
    }
    return output;
  }

  public deleteChat(chatId: string): Promise<void> {
    return this.deleteRecord(STORE_CHATS, chatId);
  }

  /**
   * Atomically removes one chat's encrypted message rows, ratchet session,
   * and chat-index entry. The message index scopes deletion to this chat only.
   */
  public async deleteChatData(chatId: string, sessionKey: string, pendingKey: string, chatRecordKey: string): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const writeKeys = [...new Set([chatId, sessionKey])];
    if (writeKeys.some((key) => this.deletingChats.has(key))) {
      throw new Error('Chat data deletion is already in progress.');
    }
    writeKeys.forEach((key) => {
      this.deletingChats.add(key);
      this.chatWriteEpochs.set(key, (this.chatWriteEpochs.get(key) ?? 0) + 1);
    });

    try {
      // Snapshot and decrypt the target chat's rows while its write epoch is
      // fenced. The cleanup job is committed atomically with their deletion.
      const rows = await new Promise<StoredEncryptedMessage[]>((resolve, reject) => {
        let tx: IDBTransaction;
        try {
          tx = db.transaction(STORE_MESSAGES, 'readonly');
          const request = tx.objectStore(STORE_MESSAGES).index('chatId').openCursor(IDBKeyRange.only(chatId));
          const found: StoredEncryptedMessage[] = [];
          request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            found.push(cursor.value as StoredEncryptedMessage);
            cursor.continue();
          };
          request.onerror = () => reject(request.error ?? new Error('Could not read chat messages for cleanup.'));
          tx.oncomplete = () => resolve(found);
          tx.onerror = () => reject(tx.error ?? new Error('Chat message snapshot failed.'));
          tx.onabort = () => reject(tx.error ?? new Error('Chat message snapshot aborted.'));
        } catch (error) {
          reject(error);
        }
      });
      if (this.db !== db || this.masterKey !== masterKey) {
        throw new Error('Database connection changed while preparing chat deletion.');
      }

      const attachmentKeys = new Set<string>();
      for (const row of rows) {
        if (!row?.encryptedData) throw new Error('Invalid encrypted chat message row; refusing unsafe deletion.');
        const plaintext = await decryptAESGCM(row.encryptedData, masterKey);
        let payload: unknown;
        try { payload = JSON.parse(plaintext); } catch {
          throw new Error('A chat message could not be parsed; refusing deletion without attachment inventory.');
        }
        if (!payload || typeof payload !== 'object') continue;
        const envelope = payload as { kind?: unknown; message?: unknown; storageKey?: unknown };
        // A tombstone can still own an attachment whose physical cleanup was
        // interrupted. Chat deletion must inherit that pending cleanup too.
        if (envelope.kind === 'chat-message-deleted-v1') {
          const tombstoneKey = envelope.storageKey;
          if (tombstoneKey === undefined) continue;
          if (typeof tombstoneKey !== 'string' ||
              tombstoneKey.length > 8192 ||
              !(tombstoneKey.startsWith('received_attachment_v3:') || tombstoneKey.startsWith('received_attachment_v2:') || tombstoneKey.startsWith('received_attachment_v1:'))) {
            throw new Error('Invalid attachment tombstone key; refusing unsafe chat deletion.');
          }
          attachmentKeys.add(tombstoneKey);
          if (attachmentKeys.size > 4096) throw new Error('Too many attachment records for safe chat deletion.');
          continue;
        }
        if (envelope.kind !== 'chat-message-v1' || !envelope.message || typeof envelope.message !== 'object') continue;
        const document = (envelope.message as { document?: unknown }).document;
        if (!document || typeof document !== 'object') continue;
        const storageKey = (document as { storageKey?: unknown }).storageKey;
        if (storageKey === undefined) continue;
        if (typeof storageKey !== 'string' ||
            storageKey.length > 8192 ||
            !(storageKey.startsWith('received_attachment_v3:') || storageKey.startsWith('received_attachment_v2:') || storageKey.startsWith('received_attachment_v1:'))) {
          throw new Error('Invalid attachment storage key; refusing unsafe chat deletion.');
        }
        attachmentKeys.add(storageKey);
        if (attachmentKeys.size > 4096) throw new Error('Too many attachment records for safe chat deletion.');
      }

      const cleanupKey = `chat_delete_cleanup_v1:${crypto.randomUUID()}`;
      const cleanupRecord = {
        version: 1,
        chatId,
        attachmentKeys: [...attachmentKeys],
        transferCleanupPending: true,
      };
      const encryptedCleanup = await encryptAESGCM(JSON.stringify(cleanupRecord), masterKey);
      if (this.db !== db || this.masterKey !== masterKey) {
        throw new Error('Database connection changed while preparing chat cleanup.');
      }

      await new Promise<void>((resolve, reject) => {
        let tx: IDBTransaction;
        try {
          tx = db.transaction([STORE_MESSAGES, STORE_SESSIONS, STORE_CHATS, STORE_SETTINGS], 'readwrite');
          const messages = tx.objectStore(STORE_MESSAGES);
          const index = messages.index('chatId');
          const cursorRequest = index.openCursor(IDBKeyRange.only(chatId));
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            cursor.delete();
            cursor.continue();
          };
          cursorRequest.onerror = () => {
            try { tx.abort(); } catch { /* transaction may already be inactive */ }
            reject(cursorRequest.error ?? new Error('Could not enumerate chat messages for deletion.'));
          };

          tx.objectStore(STORE_SESSIONS).delete(sessionKey);
          tx.objectStore(STORE_SETTINGS).delete(pendingKey);
          tx.objectStore(STORE_CHATS).delete(chatRecordKey);
          tx.objectStore(STORE_SETTINGS).put({
            key: cleanupKey,
            encryptedData: encryptedCleanup,
            updatedAt: Date.now(),
          } satisfies StoredEncryptedRecord);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Chat data deletion transaction failed.'));
          tx.onabort = () => reject(tx.error ?? new Error('Chat data deletion transaction aborted.'));
        } catch (error) {
          reject(error);
        }
      });
    } finally {
      writeKeys.forEach((key) => this.deletingChats.delete(key));
    }
  }

  /**
   * Enumerate attachment references that remain in encrypted chat history.
   * Attachment storage keys are retained until their final owning message is gone.
   */
  public async getReferencedAttachmentKeys(): Promise<Set<string>> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const records = await this.getAllRecords(STORE_MESSAGES);
    if (this.db !== db || this.masterKey !== masterKey) {
      throw new Error('Database connection changed during attachment reference scan.');
    }
    const referenced = new Set<string>();
    for (const record of records) {
      const row = record as StoredEncryptedRecord & { chatId?: string };
      if (!row.encryptedData) throw new Error('Invalid encrypted message row during attachment reference scan.');
      const plaintext = await decryptAESGCM(row.encryptedData, masterKey);
      let payload: unknown;
      try { payload = JSON.parse(plaintext); } catch {
        throw new Error('A remaining chat message could not be parsed during attachment reference scan.');
      }
      if (!payload || typeof payload !== 'object') continue;
      const envelope = payload as { kind?: unknown; message?: unknown; storageKey?: unknown };
      // Deleted-message tombstones represent pending deletion, not live
      // ownership. Counting them as references would make two cleanup jobs
      // for the same attachment keep each other alive indefinitely.
      if (envelope.kind === 'chat-message-deleted-v1') continue;
      const message = envelope.kind === 'chat-message-v1'
        ? envelope.message
        : (envelope.message && typeof envelope.message === 'object' ? envelope.message : payload);
      if (!message || typeof message !== 'object') continue;
      const document = (message as { document?: unknown }).document;
      if (!document || typeof document !== 'object') continue;
      const key = (document as { storageKey?: unknown }).storageKey;
      if (key === undefined) continue;
      if (typeof key !== 'string' || key.length > 8192 ||
          !(key.startsWith('received_attachment_v3:') || key.startsWith('received_attachment_v2:') || key.startsWith('received_attachment_v1:'))) {
        throw new Error('Invalid attachment reference in remaining chat history.');
      }
      referenced.add(key);
    }
    return referenced;
  }

  public deleteSetting(key: string): Promise<void> {
    return this.deleteRecord(STORE_SETTINGS, key);
  }

  /** Lists encrypted setting keys and write timestamps without decrypting values. */
  public async listSettingRecords(prefix: string): Promise<Array<{ key: string; updatedAt: number }>> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');
    const records = await new Promise<Array<{ key: string; updatedAt: number }>>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const request = tx.objectStore(STORE_SETTINGS).openCursor();
      const matches: Array<{ key: string; updatedAt: number }> = [];
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const record = cursor.value as StoredEncryptedRecord;
        if (typeof record.key === 'string' && record.key.startsWith(prefix)) {
          matches.push({ key: record.key, updatedAt: record.updatedAt });
        }
        cursor.continue();
      };
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => resolve(matches);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Settings scan aborted'));
    });
    if (this.db !== db || this.masterKey !== masterKey) {
      throw new Error('Database connection changed during settings scan.');
    }
    return records;
  }

  private getAllRecords(storeName: string): Promise<StoredEncryptedRecord[]> {
    if (!this.db) return Promise.reject(new Error('DB not initialized'));
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result as StoredEncryptedRecord[]);
      req.onerror = () => reject(req.error);
    });
  }

  public async exportSnapshot(): Promise<DatabaseSnapshot> {
    if (!this.db || !this.masterKey) throw new Error('DB not initialized');
    // Export preserves expired rows so attachment-aware cleanup can run after restore.
    const messages = await new Promise<DatabaseSnapshot['messages']>((resolve, reject) => {
      const tx = this.db!.transaction(STORE_MESSAGES, 'readonly');
      const req = tx.objectStore(STORE_MESSAGES).getAll();
      req.onsuccess = async () => {
        try {
          const records = req.result as StoredEncryptedMessage[];
          const output: DatabaseSnapshot['messages'] = [];
          for (const record of records) {
            output.push({
              id: record.id,
              chatId: record.chatId,
              timestamp: record.timestamp,
              payload: await decryptAESGCM(record.encryptedData, this.masterKey!),
              expiresAt: record.expiresAt,
              cleanupPending: record.cleanupPending,
            });
          }
          resolve(output);
        } catch (err) {
          reject(err);
        }
      };
      req.onerror = () => reject(req.error);
    });

    const decryptRecords = async (
      storeName: string
    ): Promise<Array<{ key: string; value: unknown }>> => {
      const records = await this.getAllRecords(storeName);
      const output: Array<{ key: string; value: unknown }> = [];
      for (const record of records) {
        const plaintext = await decryptAESGCM(record.encryptedData, this.masterKey!);
        output.push({ key: record.key, value: JSON.parse(plaintext) });
      }
      return output;
    };

    return {
      messages,
      sessions: await decryptRecords(STORE_SESSIONS),
      prekeys: await decryptRecords(STORE_PREKEYS),
      settings: await decryptRecords(STORE_SETTINGS),
      chats: await decryptRecords(STORE_CHATS),
    };
  }

  public async importSnapshot(snapshot: DatabaseSnapshot): Promise<void> {
    const db = this.db;
    const masterKey = this.masterKey;
    if (!db || !masterKey) throw new Error('DB not initialized');

    // Validate the entire snapshot before touching the live database. A
    // truncated or malformed backup must never clear otherwise recoverable data.
    const isRecord = (value: unknown): value is Record<string, unknown> =>
      value !== null && typeof value === 'object' && !Array.isArray(value);
    const validateEntries = (entries: unknown, label: string): Array<{ key: string; value: unknown }> => {
      if (!Array.isArray(entries) || entries.length > 100_000) {
        throw new Error(`Backup contains invalid ${label} records`);
      }
      const seen = new Set<string>();
      return entries.map((entry) => {
        if (!isRecord(entry) || typeof entry.key !== 'string' ||
            entry.key.length < 1 || entry.key.length > 2048 || seen.has(entry.key)) {
          throw new Error(`Backup contains invalid or duplicate ${label} keys`);
        }
        seen.add(entry.key);
        return { key: entry.key, value: entry.value };
      });
    };

    if (!isRecord(snapshot) || !Array.isArray(snapshot.messages) || snapshot.messages.length > 100_000) {
      throw new Error('Backup contains invalid messages');
    }
    const messageIds = new Set<string>();
    const messages = snapshot.messages.map((message) => {
      if (!isRecord(message) || typeof message.id !== 'string' || !message.id ||
          message.id.length > 512 || messageIds.has(message.id) ||
          typeof message.chatId !== 'string' || !message.chatId || message.chatId.length > 512 ||
          typeof message.payload !== 'string' || !Number.isFinite(message.timestamp) ||
          (message.expiresAt !== undefined && !Number.isFinite(message.expiresAt)) ||
          (message.cleanupPending !== undefined && typeof message.cleanupPending !== 'boolean')) {
        throw new Error('Backup contains invalid or duplicate message records');
      }
      messageIds.add(message.id);
      return message;
    });
    const sessions = validateEntries(snapshot.sessions, 'session');
    const prekeys = validateEntries(snapshot.prekeys, 'prekey');
    const settings = validateEntries(snapshot.settings, 'setting');
    // Backups from before schema v3 have no chat list; restore then leaves it empty.
    const chats = snapshot.chats === undefined ? [] : validateEntries(snapshot.chats, 'chat');

    // Prepare ciphertext before opening the transaction. IndexedDB transactions
    // can auto-close while WebCrypto awaits, so encryption must happen first.
    const messageRecords = await Promise.all(messages.map(async (message): Promise<StoredEncryptedMessage> => ({
      id: message.id,
      chatId: message.chatId,
      timestamp: message.timestamp,
      expiresAt: message.expiresAt,
      cleanupPending: message.cleanupPending,
      encryptedData: await encryptAESGCM(message.payload, masterKey),
    })));
    const encryptEntries = async (entries: Array<{ key: string; value: unknown }>) =>
      Promise.all(entries.map(async (entry): Promise<StoredEncryptedRecord> => {
        let plaintext: string;
        try {
          plaintext = JSON.stringify(entry.value);
        } catch {
          throw new Error('Backup contains a non-serializable encrypted record');
        }
        if (plaintext === undefined) throw new Error('Backup contains an invalid encrypted record');
        return {
          key: entry.key,
          encryptedData: await encryptAESGCM(plaintext, masterKey),
          updatedAt: Date.now(),
        };
      }));
    const [sessionRecords, prekeyRecords, settingRecords, chatRecords] = await Promise.all([
      encryptEntries(sessions),
      encryptEntries(prekeys),
      encryptEntries(settings),
      encryptEntries(chats),
    ]);

    if (this.db !== db || this.masterKey !== masterKey) {
      throw new Error('Database connection changed during backup restore.');
    }

    // One transaction swaps all stores. Any quota, constraint, or I/O failure
    // aborts the transaction and preserves the previous database contents.
    await new Promise<void>((resolve, reject) => {
      const stores = [STORE_MESSAGES, STORE_SESSIONS, STORE_PREKEYS, STORE_SETTINGS, STORE_CHATS];
      const tx = db.transaction(stores, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Backup restore transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('Backup restore transaction aborted'));
      try {
        for (const storeName of stores) tx.objectStore(storeName).clear();
        const messageStore = tx.objectStore(STORE_MESSAGES);
        const sessionStore = tx.objectStore(STORE_SESSIONS);
        const prekeyStore = tx.objectStore(STORE_PREKEYS);
        const settingStore = tx.objectStore(STORE_SETTINGS);
        messageRecords.forEach((record) => messageStore.put(record));
        sessionRecords.forEach((record) => sessionStore.put(record));
        prekeyRecords.forEach((record) => prekeyStore.put(record));
        settingRecords.forEach((record) => settingStore.put(record));
        const chatStore = tx.objectStore(STORE_CHATS);
        chatRecords.forEach((record) => chatStore.put(record));
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
    // Keep imported expired rows until the chat lifecycle can clean linked attachments.
  }

  private async clearStores(storeNames: string[]): Promise<void> {
    if (!this.db) return;
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction(storeNames, 'readwrite');
      storeNames.forEach((store) => tx.objectStore(store).clear());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public clearSessions(): Promise<void> {
    return this.clearStores([STORE_SESSIONS]);
  }

  public clearPreKeys(): Promise<void> {
    return this.clearStores([STORE_PREKEYS]);
  }

  public async clearAll(): Promise<void> {
    if (!this.db) return;
    return new Promise((resolve, reject) => {
      const stores = [STORE_MESSAGES, STORE_SESSIONS, STORE_PREKEYS, STORE_SETTINGS, STORE_CHATS];
      const tx = this.db!.transaction(stores, 'readwrite');
      stores.forEach((store) => tx.objectStore(store).clear());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const dbInstance = new EncryptedDatabase();
