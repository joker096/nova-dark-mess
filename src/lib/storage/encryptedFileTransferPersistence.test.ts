import { beforeEach, describe, expect, it, vi } from 'vitest';

const { records, saveSetting, loadSetting, deleteSetting, listSettingRecords, ready } = vi.hoisted(() => {
  const records = new Map<string, unknown>();
  return {
    records,
    saveSetting: vi.fn(async (key: string, value: unknown) => { records.set(key, value); }),
    loadSetting: vi.fn(async <T>(key: string) => (records.get(key) as T | undefined) ?? null),
    deleteSetting: vi.fn(async (key: string) => { records.delete(key); }),
    listSettingRecords: vi.fn(async (prefix: string) =>
      [...records.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key, updatedAt: 1 })),
    ),
    ready: vi.fn(() => true),
  };
});

vi.mock('./db', () => ({
  dbInstance: { isReady: ready, saveSetting, loadSetting, deleteSetting, listSettingRecords },
}));

import { EncryptedFileTransferPersistence } from './encryptedFileTransferPersistence';
import type { SerializedTransferState } from '../p2p/fileTransfer';

function state(chunks: Record<string, string>): SerializedTransferState {
  return {
    version: 1,
    outgoing: [],
    incoming: [{
      meta: {
        transferId: 'transfer-1',
        fileName: 'sample.bin',
        fileSize: 8,
        chunkSize: 4,
        totalChunks: 2,
        sha256: 'a'.repeat(64),
      },
      peer: 'peer-fingerprint',
      chunks,
      received: Object.keys(chunks).map(Number),
    }],
  };
}

describe('EncryptedFileTransferPersistence', () => {
  beforeEach(() => {
    records.clear();
    saveSetting.mockClear();
    loadSetting.mockClear();
    deleteSetting.mockClear();
    listSettingRecords.mockClear();
    ready.mockReturnValue(true);
  });


  it('round-trips durable receipts for completed incoming transfers', async () => {
    const receipt = {
      meta: {
        transferId: 'completed-transfer',
        fileName: 'complete.bin',
        fileSize: 4,
        chunkSize: 4,
        totalChunks: 1,
        sha256: 'b'.repeat(64),
      },
      peer: 'peer-fingerprint',
    };
    const persistence = new EncryptedFileTransferPersistence('chat-A');

    await persistence.saveState({
      version: 1,
      incoming: [],
      outgoing: [],
      completedIncoming: [receipt],
    });

    const restored = await new EncryptedFileTransferPersistence('chat-A').loadState();
    expect(restored?.completedIncoming).toEqual([receipt]);
  });

  it('writes chunk records independently and does not rewrite unchanged chunks', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==' }));

    saveSetting.mockClear();
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));

    const chunkWrites = saveSetting.mock.calls
      .map(([key]) => key)
      .filter((key) => key.includes(':chunk:'));
    expect(chunkWrites).toHaveLength(1);
    expect(chunkWrites[0]).toMatch(/:chunk:[a-f0-9]{64}$/);
  });

  it('restores only the indexed chunks after constructing a new adapter', async () => {
    const original = new EncryptedFileTransferPersistence('chat-A');
    await original.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));

    const restored = await new EncryptedFileTransferPersistence('chat-A').loadState();
    expect(restored?.incoming).toHaveLength(1);
    expect(restored?.incoming[0].chunks).toEqual({ '0': 'YWJjZA==', '1': 'ZWZnaA==' });
    expect(restored?.incoming[0].received).toEqual([0, 1]);
  });

  it('restores a partially received incoming transfer without requiring future chunks', async () => {
    const original = new EncryptedFileTransferPersistence('chat-A');
    await original.saveState(state({ '0': 'YWJjZA==' }));

    const restored = await new EncryptedFileTransferPersistence('chat-A').loadState();
    expect(restored?.incoming).toHaveLength(1);
    expect(restored?.incoming[0].received).toEqual([0]);
    expect(restored?.incoming[0].chunks).toEqual({ '0': 'YWJjZA==' });
  });

  it('isolates transfer records between chats', async () => {
    await new EncryptedFileTransferPersistence('chat-A').saveState(state({ '0': 'YWJjZA==' }));
    const otherChat = await new EncryptedFileTransferPersistence('chat-B').loadState();
    expect(otherChat).toBeNull();
  });

  it('keeps the previous generation readable when preparing a replacement fails', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const before = await new EncryptedFileTransferPersistence('chat-A').loadState();
    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      if (key.endsWith(':meta')) throw new Error('simulated metadata write failure');
      records.set(key, value);
    });

    await expect(persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' })))
      .rejects.toThrow('simulated metadata write failure');
    saveSetting.mockImplementation(async (key: string, value: unknown) => { records.set(key, value); });

    const restored = await new EncryptedFileTransferPersistence('chat-A').loadState();
    expect(restored).toEqual(before);
  });

  it('retains old immutable generations after the new index is committed', async () => {
    // This test covers browsers without Web Locks: the old generation must
    // remain available because cross-tab-safe garbage collection is unavailable.
    vi.stubGlobal('navigator', {});
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const oldMetaKeys = [...records.keys()].filter((key) => key.includes(':g2:') && key.endsWith(':meta'));
    await persistence.saveState({ version: 1, incoming: [], outgoing: [] });
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    expect(records.get(indexKey!) as {version:number;transfers:unknown[]}).toMatchObject({version:2,transfers:[]});
    if (typeof navigator !== 'undefined' && 'locks' in navigator && navigator.locks) {
      expect(oldMetaKeys.every((key) => records.has(key))).toBe(false);
    } else {
      expect(oldMetaKeys.every((key) => records.has(key))).toBe(true);
    }
    expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).toEqual({version:1,incoming:[],outgoing:[]});
  });

  it('removes the active index before clearing current generation metadata', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'))!;
    const root = indexKey.slice(0, -':index'.length);
    vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });
    try {
      await persistence.clearState();
      expect(await persistence.loadState()).toBeNull();
      expect([...records.keys()].some((key) => key.endsWith(':index'))).toBe(false);
      expect([...records.keys()].some((key) => key.includes(':g2:') && key.endsWith(':meta'))).toBe(false);
      // The hashed namespace is private to this chat, so every old generation
      // and content-addressed chunk is reclaimed by the explicit delete.
      expect([...records.keys()].some((key) => key.startsWith(root))).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('retries interrupted transfer cleanup from its durable deletion marker', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-retry-clear');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'))!;
    const root = indexKey.slice(0, -':index'.length);
    const chunkKey = [...records.keys()].find((key) => key.startsWith(`${root}:chunk:`))!;
    const originalDelete = deleteSetting.getMockImplementation()!;
    let failOnce = true;
    deleteSetting.mockImplementation(async (key: string) => {
      if (key === chunkKey && failOnce) {
        failOnce = false;
        throw new Error('temporary chunk delete failure');
      }
      await originalDelete(key);
    });
    vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });

    try {
      await expect(persistence.clearState()).rejects.toThrow(/could not be deleted/i);
      expect(records.has(`${root}:deleting`)).toBe(true);
      expect(records.has(chunkKey)).toBe(true);
      vi.stubGlobal('navigator', {});
      await expect(persistence.loadState()).rejects.toThrow(/cross-context locking is unavailable/i);
      expect(records.has(`${root}:deleting`)).toBe(true);
      vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });
      await expect(persistence.loadState()).resolves.toBeNull();
      expect([...records.keys()].some((key) => key.startsWith(root))).toBe(false);
    } finally {
      deleteSetting.mockImplementation(originalDelete);
      vi.unstubAllGlobals();
    }
  });

  it('does not expose the raw chat identifier in IndexedDB record keys', async () => {
    await new EncryptedFileTransferPersistence('private-chat-id').saveState(state({ '0': 'YWJjZA==' }));
    expect([...records.keys()].some((key) => key.includes('private-chat-id'))).toBe(false);
  });

  it('rejects an indexed transfer with a missing chunk instead of restoring it as complete', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const index = records.get(indexKey!) as {transfers:Array<{direction:string;transferId:string;generation:string}>};
    const entry = index.transfers[0];
    const base = [...records.keys()].find((key) => key.includes(`:g2:${entry.generation}:`) && key.endsWith(':meta'));
    const metadata = records.get(base!) as {chunkRefs:Record<string,string>};
    const missingChunkKey = Object.values(metadata.chunkRefs).map((digest) => `${[...records.keys()].find((key) => key.endsWith(':index'))!.split(':index')[0]}:chunk:${digest}`)[1];
    expect(missingChunkKey).toBeDefined();
    records.delete(missingChunkKey!);

    await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
      .rejects.toThrow('missing or corrupted');
  });

  it('rejects a chunk whose content no longer matches its immutable digest', async () => {
    await new EncryptedFileTransferPersistence('chat-A').saveState(state({ '0': 'YWJjZA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const index = records.get(indexKey!) as {transfers:Array<{direction:string;transferId:string;generation:string}>};
    const entry = index.transfers[0];
    const metaKey = [...records.keys()].find((key) => key.includes(`:g2:${entry.generation}:`) && key.endsWith(':meta'));
    const metadata = records.get(metaKey!) as {chunkRefs:Record<string,string>};
    const digest = metadata.chunkRefs['0'];
    const root = indexKey!.slice(0, -':index'.length);
    records.set(`${root}:chunk:${digest}`, 'YWJjZQ==');

    await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
      .rejects.toThrow('missing or corrupted');
  });

  it('fails closed on a malformed index entry instead of silently dropping the transfer', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    expect(indexKey).toBeDefined();
    const index = records.get(indexKey!) as { version: number; transfers: unknown[] };
    index.transfers[0] = { direction: 'unknown', transferId: 'transfer-1' };
    records.set(indexKey!, index);

    await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
      .rejects.toThrow('Invalid persisted transfer generation entry');
  });

  it('rejects duplicate index entries instead of restoring duplicate transfer records', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    expect(indexKey).toBeDefined();
    const index = records.get(indexKey!) as { version: number; transfers: unknown[] };
    index.transfers.push(index.transfers[0]);
    records.set(indexKey!, index);

    await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
      .rejects.toThrow('Duplicate persisted transfer index entry');
  });

  it('fails closed while secure storage is locked', async () => {
    ready.mockReturnValue(false);
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await expect(persistence.loadState()).rejects.toThrow('Secure storage is locked');
  });

  it('serializes concurrent saves and clear across adapters for the same chat', async () => {
    const first = new EncryptedFileTransferPersistence('chat-A');
    const second = new EncryptedFileTransferPersistence('chat-A');
    let entered!: () => void;
    let release!: () => void;
    const enteredWrite = new Promise<void>((resolve) => { entered = resolve; });
    const blockedWrite = new Promise<void>((resolve) => { release = resolve; });
    const originalSave = async (key: string, value: unknown) => { records.set(key, value); };
    vi.stubGlobal('navigator', { locks: { request: async (_name: string, callback: () => Promise<unknown>) => callback() } });
    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      if (key.endsWith(':meta')) {
        entered();
        await blockedWrite;
      }
      records.set(key, value);
    });

    try {
      const firstSave = first.saveState(state({ '0': 'YWJjZA==' }));
      await enteredWrite;
      let clearFinished = false;
      const clear = second.clearState().then(() => { clearFinished = true; });
      await Promise.resolve();
      expect(clearFinished).toBe(false);
      release();
      await Promise.all([firstSave, clear]);
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).toBeNull();
    } finally {
      release();
      saveSetting.mockImplementation(originalSave);
      vi.unstubAllGlobals();
    }
  });

  it('makes readers wait for an in-progress generation commit', async () => {
    const writer = new EncryptedFileTransferPersistence('chat-A');
    const reader = new EncryptedFileTransferPersistence('chat-A');
    let entered!: () => void;
    let release!: () => void;
    const enteredWrite = new Promise<void>((resolve) => { entered = resolve; });
    const blockedWrite = new Promise<void>((resolve) => { release = resolve; });
    const originalSave = async (key: string, value: unknown) => { records.set(key, value); };
    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      if (key.endsWith(':meta')) {
        entered();
        await blockedWrite;
      }
      records.set(key, value);
    });

    try {
      const saving = writer.saveState(state({ '0': 'YWJjZA==' }));
      await enteredWrite;
      let readFinished = false;
      const reading = reader.loadState().then((value) => {
        readFinished = true;
        return value;
      });
      await Promise.resolve();
      expect(readFinished).toBe(false);
      release();
      await saving;
      const restored = await reading;
      expect(restored?.incoming[0].chunks).toEqual({ '0': 'YWJjZA==' });
    } finally {
      release();
      saveSetting.mockImplementation(originalSave);
    }
  });

  it('keeps a committed save successful when orphan cleanup fails', async () => {
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const oldMetaKeys = [...records.keys()].filter((key) => key.includes(':g2:') && key.endsWith(':meta'));
    expect(oldMetaKeys.length).toBeGreaterThan(0);

    deleteSetting.mockImplementation(async () => {
      throw new Error('simulated cleanup interruption');
    });
    try {
      await expect(persistence.saveState({ version: 1, incoming: [], outgoing: [] })).resolves.toBeUndefined();
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState())
        .toEqual({ version: 1, incoming: [], outgoing: [] });
      expect(oldMetaKeys.every((key) => records.has(key))).toBe(true);
    } finally {
      deleteSetting.mockImplementation(async (key: string) => { records.delete(key); });
      vi.unstubAllGlobals();
    }
  });

  it('does not sweep the previous generation when the newly committed index graph is corrupt', async () => {
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const previousMetaKeys = [...records.keys()].filter((key) => key.includes(':g2:') && key.endsWith(':meta'));
    const previousChunkKeys = [...records.keys()].filter((key) => key.includes(':chunk:'));
    const normalSave = async (key: string, value: unknown) => { records.set(key, value); };

    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      records.set(key, value);
      if (key.endsWith(':index')) {
        const index = value as { transfers: Array<{ generation: string; direction: string; transferId: string }> };
        const active = index.transfers[0];
        if (active) {
          const metaKey = [...records.keys()].find((candidate) =>
            candidate.includes(`:g2:${active.generation}:`) && candidate.endsWith(':meta'),
          );
          if (metaKey) {
            const metadata = records.get(metaKey) as { chunkRefs: Record<string, string> };
            metadata.chunkRefs = {};
            records.set(metaKey, metadata);
          }
        }
      }
    });

    try {
      await expect(persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' }))).resolves.toBeUndefined();
      expect(previousMetaKeys.every((key) => records.has(key))).toBe(true);
      expect(previousChunkKeys.every((key) => records.has(key))).toBe(true);
      await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
        .rejects.toThrow('missing a required chunk reference');
    } finally {
      saveSetting.mockImplementation(normalSave);
      vi.unstubAllGlobals();
    }
  });

  it('keeps the previous index authoritative when the generation pointer write fails', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const previous = await new EncryptedFileTransferPersistence('chat-A').loadState();
    const previousIndex = [...records.entries()].find(([key]) => key.endsWith(':index'))?.[1];
    const committedWrites = async (key: string, value: unknown) => { records.set(key, value); };
    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      if (key.endsWith(':index')) throw new Error('simulated index commit failure');
      records.set(key, value);
    });

    try {
      await expect(persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' })))
        .rejects.toThrow('simulated index commit failure');
      const currentIndex = [...records.entries()].find(([key]) => key.endsWith(':index'))?.[1];
      expect(currentIndex).toEqual(previousIndex);
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).toEqual(previous);
    } finally {
      saveSetting.mockImplementation(committedWrites);
    }
  });

  it('migrates a restored V1 transfer to V2 before retiring legacy records', async () => {
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
    const chatId = 'legacy-chat';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chatId));
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const root = `p2p_file_transfer_v1:${fingerprint}`;
    const base = `${root}:incoming:transfer-1`;
    const meta = {
      transferId: 'transfer-1',
      fileName: 'sample.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: 'a'.repeat(64),
    };
    const completedReceipt = {
      meta: {
        transferId: 'already-completed',
        fileName: 'done.bin',
        fileSize: 4,
        chunkSize: 4,
        totalChunks: 1,
        sha256: 'e'.repeat(64),
      },
      peer: 'peer-fingerprint',
    };
    records.set(`${root}:index`, {
      version: 1,
      transfers: [{ direction: 'incoming', transferId: 'transfer-1' }],
      completedIncoming: [completedReceipt],
    });
    records.set(`${base}:meta`, { meta, peer: 'peer-fingerprint', received: [0, 1] });
    records.set(`${base}:chunk:0`, 'YWJjZA==');
    records.set(`${base}:chunk:1`, 'ZWZnaA==');

    const persistence = new EncryptedFileTransferPersistence(chatId);
    const restoredV1 = await persistence.loadState();
    expect(restoredV1?.incoming[0].chunks).toEqual({ '0': 'YWJjZA==', '1': 'ZWZnaA==' });

    try {
      await persistence.saveState(restoredV1!);
      const index = records.get(`${root}:index`) as { version: number; transfers: unknown[] };
      expect(index.version).toBe(2);
      expect(index.transfers).toHaveLength(1);
      expect(records.has(`${base}:meta`)).toBe(false);
      expect(records.has(`${base}:chunk:0`)).toBe(false);
      expect(records.has(`${base}:chunk:1`)).toBe(false);
      const restoredV2 = await new EncryptedFileTransferPersistence(chatId).loadState();
      expect(restoredV2?.incoming[0].chunks).toEqual({ '0': 'YWJjZA==', '1': 'ZWZnaA==' });
      expect(restoredV2?.completedIncoming).toEqual([completedReceipt]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects invalid outgoing progress metadata before replacing the active index', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const previousIndex = records.get(indexKey!);
    await expect(persistence.saveState({
      version: 1,
      incoming: [],
      outgoing: [{
        meta: {
          transferId: 'outgoing-1',
          fileName: 'sample.bin',
          fileSize: 4,
          chunkSize: 4,
          totalChunks: 1,
          sha256: 'b'.repeat(64),
        },
        recipient: 'peer-fingerprint',
        chunks: ['YWJjZA=='],
        acked: [0, 0],
        sent: [0],
      }],
    })).rejects.toThrow('Invalid outgoing transfer metadata');
    expect(records.get(indexKey!)).toEqual(previousIndex);
    expect(await new EncryptedFileTransferPersistence('chat-A').loadState())
      .toEqual(await persistence.loadState());
  });

  it('fails closed when cross-context lock acquisition is denied', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const previousIndex = records.get(indexKey!);
    const previousState = await new EncryptedFileTransferPersistence('chat-A').loadState();
    saveSetting.mockClear();
    vi.stubGlobal('navigator', {
      locks: {
        request: async () => { throw new Error('lock acquisition denied'); },
      },
    });

    try {
      await expect(persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' })))
        .rejects.toThrow('lock acquisition denied');
      expect(saveSetting).not.toHaveBeenCalled();
      expect(records.get(indexKey!)).toEqual(previousIndex);
      vi.unstubAllGlobals();
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).toEqual(previousState);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not clear the active pointer when cross-context lock acquisition fails', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const previousIndex = records.get(indexKey!);
    deleteSetting.mockClear();
    vi.stubGlobal('navigator', {
      locks: {
        request: async () => { throw new Error('lock acquisition denied'); },
      },
    });

    try {
      await expect(persistence.clearState()).rejects.toThrow('lock acquisition denied');
      expect(deleteSetting).not.toHaveBeenCalled();
      expect(records.get(indexKey!)).toEqual(previousIndex);
      vi.unstubAllGlobals();
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).not.toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects malformed completed receipts before replacing the active generation', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const previousIndex = records.get(indexKey!);

    await expect(persistence.saveState({
      version: 1,
      incoming: [],
      outgoing: [],
      completedIncoming: [{
        meta: {
          transferId: 'receipt-1',
          fileName: '',
          fileSize: 4,
          chunkSize: 4,
          totalChunks: 1,
          sha256: 'c'.repeat(64),
        },
        peer: 'peer-fingerprint',
      }],
    })).rejects.toThrow('Invalid transfer state');

    expect(records.get(indexKey!)).toEqual(previousIndex);
    expect(await new EncryptedFileTransferPersistence('chat-A').loadState())
      .toEqual(await persistence.loadState());
  });

  it('fails closed when a persisted completed receipt has invalid file metadata', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState({ version: 1, incoming: [], outgoing: [] });
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const index = records.get(indexKey!) as { version: number; transfers: unknown[]; completedIncoming?: unknown[] };
    index.completedIncoming = [{
      meta: { transferId: 'receipt-1', fileName: '', fileSize: -1 },
      peer: 'peer-fingerprint',
    }];
    records.set(indexKey!, index);

    await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
      .rejects.toThrow('Invalid persisted transfer index');
  });

  it('rejects acknowledgements for chunks that were never sent', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const previousIndex = records.get(indexKey!);
    await expect(persistence.saveState({
      version: 1,
      incoming: [],
      outgoing: [{
        meta: {
          transferId: 'outgoing-unsent-ack',
          fileName: 'sample.bin',
          fileSize: 8,
          chunkSize: 4,
          totalChunks: 2,
          sha256: 'd'.repeat(64),
        },
        recipient: 'peer-fingerprint',
        chunks: ['YWJjZA==', 'ZWZnaA=='],
        sent: [0],
        acked: [1],
      }],
    })).rejects.toThrow('Invalid outgoing transfer metadata');
    expect(records.get(indexKey!)).toEqual(previousIndex);
  });

  it('rejects malformed completed receipts while reading legacy V1 state', async () => {
    const chatId = 'legacy-invalid-receipt';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chatId));
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const root = `p2p_file_transfer_v1:${fingerprint}`;
    records.set(`${root}:index`, {
      version: 1,
      transfers: [],
      completedIncoming: [{
        meta: { transferId: 'receipt-1', fileName: '', fileSize: -1 },
        peer: 'peer-fingerprint',
      }],
    });

    await expect(new EncryptedFileTransferPersistence(chatId).loadState())
      .rejects.toThrow('Invalid persisted transfer index');
  });

  it('refuses to clear active transfer state when Web Locks are unavailable', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    const previousIndex = records.get(indexKey!);
    deleteSetting.mockClear();
    vi.stubGlobal('navigator', {});
    try {
      await expect(persistence.clearState())
        .rejects.toThrow('Cross-context locking is unavailable');
      expect(deleteSetting).not.toHaveBeenCalled();
      expect(records.get(indexKey!)).toEqual(previousIndex);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects legacy outgoing acknowledgements for chunks never sent', async () => {
    const chatId = 'legacy-unsent-ack';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chatId));
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const root = `p2p_file_transfer_v1:${fingerprint}`;
    const base = `${root}:outgoing:legacy-outgoing`;
    const meta = {
      transferId: 'legacy-outgoing',
      fileName: 'sample.bin',
      fileSize: 4,
      chunkSize: 4,
      totalChunks: 1,
      sha256: 'f'.repeat(64),
    };
    records.set(`${root}:index`, {
      version: 1,
      transfers: [{ direction: 'outgoing', transferId: 'legacy-outgoing' }],
    });
    records.set(`${base}:meta`, {
      meta,
      recipient: 'peer-fingerprint',
      acked: [0],
      sent: [],
    });
    records.set(`${base}:chunk:0`, 'YWJjZA==');

    await expect(new EncryptedFileTransferPersistence(chatId).loadState())
      .rejects.toThrow('Invalid persisted outgoing transfer metadata');
  });

  it('keeps the previous generation readable and reclaims an orphan chunk after a partial chunk write', async () => {
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const previous = await persistence.loadState();
    const previousIndex = [...records.entries()].find(([key]) => key.endsWith(':index'))?.[1];
    const normalSave = async (key: string, value: unknown) => { records.set(key, value); };
    let chunkWrites = 0;
    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      if (key.includes(':chunk:') && ++chunkWrites === 2) {
        throw new Error('simulated second chunk write interruption');
      }
      records.set(key, value);
    });

    try {
      await expect(persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' })))
        .rejects.toThrow('simulated second chunk write interruption');
      expect([...records.entries()].find(([key]) => key.endsWith(':index'))?.[1]).toEqual(previousIndex);
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).toEqual(previous);
      expect([...records.keys()].filter((key) => key.includes(':chunk:'))).toHaveLength(3);

      saveSetting.mockImplementation(normalSave);
      await persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' }));
      expect(await persistence.loadState()).toMatchObject({
        incoming: [{ chunks: { '0': 'bmV3MQ==', '1': 'bmV3Mg==' } }],
      });
      expect([...records.keys()].filter((key) => key.includes(':chunk:'))).toHaveLength(2);
    } finally {
      saveSetting.mockImplementation(normalSave);
      vi.unstubAllGlobals();
    }
  });

  it('keeps the previous generation readable after metadata failure and reclaims its orphan chunk on retry', async () => {
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const previous = await persistence.loadState();
    const previousIndex = [...records.entries()].find(([key]) => key.endsWith(':index'))?.[1];
    const normalSave = async (key: string, value: unknown) => { records.set(key, value); };
    saveSetting.mockImplementation(async (key: string, value: unknown) => {
      if (key.endsWith(':meta')) throw new Error('simulated metadata write interruption');
      records.set(key, value);
    });

    try {
      await expect(persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' })))
        .rejects.toThrow('simulated metadata write interruption');
      expect([...records.entries()].find(([key]) => key.endsWith(':index'))?.[1]).toEqual(previousIndex);
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState()).toEqual(previous);

      saveSetting.mockImplementation(normalSave);
      await persistence.saveState(state({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' }));
      const active = await persistence.loadState();
      expect(active?.incoming[0].chunks).toEqual({ '0': 'bmV3MQ==', '1': 'bmV3Mg==' });
      const activeChunkKeys = new Set(
        [...records.keys()].filter((key) => key.includes(':chunk:')),
      );
      const activeState = await persistence.loadState();
      expect(activeState).toEqual(active);
      expect(activeChunkKeys.size).toBe(2);
    } finally {
      saveSetting.mockImplementation(normalSave);
      vi.unstubAllGlobals();
    }
  });

  it('repairs a corrupted content-addressed chunk before committing its reference', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const chunkKey = [...records.keys()].find((key) => key.includes(':chunk:'));
    expect(chunkKey).toBeDefined();
    records.set(chunkKey!, 'corrupted-value');

    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    expect(await new EncryptedFileTransferPersistence('chat-A').loadState())
      .toEqual(await persistence.loadState());
  });

  it('retries interrupted garbage collection without deleting the active generation', async () => {
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const normalDelete = async (key: string) => { records.delete(key); };
    let failOnce = true;
    deleteSetting.mockImplementation(async (key: string) => {
      if (failOnce && key.includes(':g2:') && key.endsWith(':meta')) {
        failOnce = false;
        throw new Error('simulated GC interruption');
      }
      records.delete(key);
    });

    try {
      await expect(persistence.saveState({ version: 1, incoming: [], outgoing: [] }))
        .resolves.toBeUndefined();
      expect(await new EncryptedFileTransferPersistence('chat-A').loadState())
        .toEqual({ version: 1, incoming: [], outgoing: [] });
      deleteSetting.mockImplementation(normalDelete);
      await persistence.saveState({ version: 1, incoming: [], outgoing: [] });
      expect([...records.keys()].some((key) => key.includes(':g2:') && key.endsWith(':meta'))).toBe(false);
      expect([...records.keys()].some((key) => key.includes(':chunk:'))).toBe(false);
    } finally {
      deleteSetting.mockImplementation(normalDelete);
      vi.unstubAllGlobals();
    }
  });

  it('propagates encrypted chunk read failures instead of treating storage as empty', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'))!;
    const chunkKey = [...records.keys()].find((key) => key.includes(':chunk:'))!;
    const originalLoad = async <T>(key: string) => (records.get(key) as T | undefined) ?? null;
    loadSetting.mockImplementation(async <T>(key: string) => {
      if (key === chunkKey) throw new Error('simulated encrypted chunk decryption failure');
      return (records.get(key) as T | undefined) ?? null;
    });

    try {
      await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
        .rejects.toThrow('simulated encrypted chunk decryption failure');
      expect(records.has(indexKey)).toBe(true);
      expect(records.has(chunkKey)).toBe(true);
    } finally {
      loadSetting.mockImplementation(originalLoad);
    }
  });

  it('propagates encrypted metadata read failures and preserves the committed index', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'))!;
    const metadataKey = [...records.keys()].find((key) => key.includes(':g2:') && key.endsWith(':meta'))!;
    const originalLoad = async <T>(key: string) => (records.get(key) as T | undefined) ?? null;
    loadSetting.mockImplementation(async <T>(key: string) => {
      if (key === metadataKey) throw new Error('simulated encrypted metadata decryption failure');
      return (records.get(key) as T | undefined) ?? null;
    });

    try {
      await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
        .rejects.toThrow('simulated encrypted metadata decryption failure');
      expect(records.has(indexKey)).toBe(true);
      expect(records.has(metadataKey)).toBe(true);
    } finally {
      loadSetting.mockImplementation(originalLoad);
    }
  });

});
