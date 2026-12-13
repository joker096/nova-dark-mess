import { beforeEach, describe, expect, it, vi } from 'vitest';

const { records, saveSetting, loadSetting, deleteSetting, ready } = vi.hoisted(() => {
  const records = new Map<string, unknown>();
  return {
    records,
    saveSetting: vi.fn(async (key: string, value: unknown) => { records.set(key, value); }),
    loadSetting: vi.fn(async <T>(key: string) => (records.get(key) as T | undefined) ?? null),
    deleteSetting: vi.fn(async (key: string) => { records.delete(key); }),
    ready: vi.fn(() => true),
  };
});

vi.mock('./db', () => ({
  dbInstance: { isReady: ready, saveSetting, loadSetting, deleteSetting },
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
    expect(chunkWrites[0]).toContain(':chunk:1');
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

  it('commits the replacement index before deleting records from the previous state', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    expect(indexKey).toBeDefined();

    const deleteOrder: string[] = [];
    deleteSetting.mockImplementation(async (key: string) => {
      deleteOrder.push(key);
      if (key.endsWith(':meta') || key.includes(':chunk:')) {
        const index = records.get(indexKey!) as { transfers: unknown[] };
        expect(index.transfers).toEqual([]);
      }
      records.delete(key);
    });

    await persistence.saveState({ version: 1, incoming: [], outgoing: [] });

    expect(deleteOrder.some((key) => key.endsWith(':meta'))).toBe(true);
    expect(records.get(indexKey!) as { transfers: unknown[] }).toMatchObject({ transfers: [] });
  });

  it('keeps the new index usable when stale-record cleanup fails', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    expect(indexKey).toBeDefined();
    deleteSetting.mockRejectedValueOnce(new Error('temporary cleanup failure'));

    await expect(persistence.saveState({ version: 1, incoming: [], outgoing: [] })).resolves.toBeUndefined();
    expect(records.get(indexKey!) as { transfers: unknown[] }).toMatchObject({ transfers: [] });
    const restored = await new EncryptedFileTransferPersistence('chat-A').loadState();
    expect(restored).toEqual({ version: 1, incoming: [], outgoing: [] });
  });

  it('clears metadata and chunk records for a chat after removing the index pointer', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const indexKey = [...records.keys()].find((key) => key.endsWith(':index'));
    expect(indexKey).toBeDefined();

    deleteSetting.mockImplementation(async (key: string) => {
      if (key.endsWith(':meta') || key.includes(':chunk:')) {
        expect(records.has(indexKey!)).toBe(false);
      }
      records.delete(key);
    });

    await persistence.clearState();
    expect(await persistence.loadState()).toBeNull();
    expect(records.size).toBe(0);
  });

  it('does not expose the raw chat identifier in IndexedDB record keys', async () => {
    await new EncryptedFileTransferPersistence('private-chat-id').saveState(state({ '0': 'YWJjZA==' }));
    expect([...records.keys()].some((key) => key.includes('private-chat-id'))).toBe(false);
  });

  it('rejects an indexed transfer with a missing chunk instead of restoring it as complete', async () => {
    const persistence = new EncryptedFileTransferPersistence('chat-A');
    await persistence.saveState(state({ '0': 'YWJjZA==', '1': 'ZWZnaA==' }));
    const missingChunkKey = [...records.keys()].find((key) => key.includes(':chunk:1'));
    expect(missingChunkKey).toBeDefined();
    records.delete(missingChunkKey!);

    await expect(new EncryptedFileTransferPersistence('chat-A').loadState())
      .rejects.toThrow('missing a required chunk');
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
      .rejects.toThrow('Invalid persisted transfer index entry');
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
});
