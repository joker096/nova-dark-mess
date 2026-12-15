/// <reference types="vitest/globals" />

import { describe, expect, it, vi } from 'vitest';
import {
  attachmentStorageKey,
  createReceivedAttachmentMessageId,
  createAttachmentObjectUrl,
  createAttachmentObjectUrlFromChunks,
  cleanupOrphanedAttachmentChunks,
  createReceivedAttachmentObjectUrl,
  deleteReceivedAttachment,
  loadReceivedAttachment,
  persistReceivedAttachment,
  persistReceivedAttachmentChunks,
} from './attachmentPersistence';

function createStore() {
  const values = new Map<string, unknown>();
  const timestamps = new Map<string, number>();
  return {
    values,
    timestamps,
    saveSetting: vi.fn(async (key: string, value: unknown) => {
      values.set(key, value);
      timestamps.set(key, Date.now());
    }),
    // vi.fn() drops the generic of EncryptedAttachmentStore.loadSetting<T>;
    // Promise<any> keeps the mock assignable to the interface.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    loadSetting: vi.fn(async (key: string): Promise<any> => values.get(key) ?? null),
    deleteSetting: vi.fn(async (key: string) => {
      values.delete(key);
      timestamps.delete(key);
    }),
    listSettingRecords: vi.fn(async (prefix: string) =>
      [...values.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((key) => ({ key, updatedAt: timestamps.get(key) ?? Date.now() })),
    ),
  };
}

describe('encrypted received attachment persistence', () => {
  it('derives distinct stable message IDs for the same transfer ID in different chats', async () => {
    const first = await createReceivedAttachmentMessageId('chat-A', 'same-transfer');
    const second = await createReceivedAttachmentMessageId('chat-B', 'same-transfer');
    const repeated = await createReceivedAttachmentMessageId('chat-A', 'same-transfer');

    expect(first).not.toBe(second);
    expect(first).toBe(repeated);
    expect(first).toMatch(/^received-file-[a-f0-9]{64}$/);
  });

  it('isolates identical remote transfer IDs across chats and preserves the other attachment on deletion', async () => {
    const store = createStore();
    const transferId = 'attacker-controlled-transfer-id';
    const firstBytes = new Uint8Array([1, 2, 3]);
    const secondBytes = new Uint8Array([7, 8, 9]);

    const firstKey = await persistReceivedAttachmentChunks(
      transferId, 'first.bin', 'application/octet-stream', [firstBytes], firstBytes.length, store, 'chat-A',
    );
    const secondKey = await persistReceivedAttachmentChunks(
      transferId, 'second.bin', 'application/octet-stream', [secondBytes], secondBytes.length, store, 'chat-B',
    );

    expect(firstKey).not.toBe(secondKey);
    expect(firstKey).toBe(attachmentStorageKey(transferId, 'chat-A'));
    expect(secondKey).toBe(attachmentStorageKey(transferId, 'chat-B'));
    expect(await loadReceivedAttachment(firstKey, store)).toEqual({
      name: 'first.bin', mimeType: 'application/octet-stream', data: firstBytes,
    });
    expect(await loadReceivedAttachment(secondKey, store)).toEqual({
      name: 'second.bin', mimeType: 'application/octet-stream', data: secondBytes,
    });

    await deleteReceivedAttachment(firstKey, store);
    expect(await loadReceivedAttachment(firstKey, store)).toBeNull();
    expect(await loadReceivedAttachment(secondKey, store)).toEqual({
      name: 'second.bin', mimeType: 'application/octet-stream', data: secondBytes,
    });
  });

  it('round-trips binary data and metadata through encrypted chunks', async () => {
    const store = createStore();
    const bytes = new Uint8Array([0, 1, 2, 127, 128, 255]);
    const key = await persistReceivedAttachment('transfer-1', 'report.pdf', 'application/pdf', bytes, store);
    expect(key).toBe(attachmentStorageKey('transfer-1'));
    expect(store.saveSetting).toHaveBeenCalledTimes(2);
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    expect(store.saveSetting.mock.calls[0][0]).toBe(`${prefix}:chunk:0`);
    expect(store.saveSetting.mock.calls[1][0]).toBe(key);
    const restored = await loadReceivedAttachment(key, store);
    expect(restored).toEqual({ name: 'report.pdf', mimeType: 'application/pdf', data: bytes });
  });

  it('splits large files into bounded chunks and restores their exact byte order', async () => {
    const store = createStore();
    const bytes = new Uint8Array(1024 * 1024 + 37);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = i % 251;
    const key = await persistReceivedAttachment('large-transfer', 'large.bin', 'application/octet-stream', bytes, store);

    expect(store.saveSetting).toHaveBeenCalledTimes(3);
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    expect(store.saveSetting.mock.calls.map(([savedKey]) => savedKey)).toEqual([
      `${prefix}:chunk:0`,
      `${prefix}:chunk:1`,
      key,
    ]);
    const restored = await loadReceivedAttachment(key, store);
    expect(restored?.data).toEqual(bytes);
  });

  it('persists arbitrary verified transfer chunks through a bounded staging buffer', async () => {
    const store = createStore();
    const first = new Uint8Array(600 * 1024);
    const second = new Uint8Array(424 * 1024 + 37);
    for (let i = 0; i < first.length; i += 1) first[i] = i % 251;
    for (let i = 0; i < second.length; i += 1) second[i] = (i + 17) % 251;
    const expected = new Uint8Array(first.length + second.length);
    expected.set(first);
    expected.set(second, first.length);

    const key = await persistReceivedAttachmentChunks(
      'chunk-stream',
      'stream.bin',
      'application/octet-stream',
      [first, second],
      expected.length,
      store,
    );

    expect(store.saveSetting).toHaveBeenCalledTimes(3);
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    expect(store.saveSetting.mock.calls.map(([savedKey]) => savedKey)).toEqual([
      `${prefix}:chunk:0`,
      `${prefix}:chunk:1`,
      key,
    ]);
    expect((await loadReceivedAttachment(key, store))?.data).toEqual(expected);
    expect(first[0]).toBe(0);
    expect(second[0]).toBe(17);
  });

  it('preserves a previously committed attachment when a retry fails mid-write', async () => {
    const store = createStore();
    const key = await persistReceivedAttachmentChunks(
      'retry-safe',
      'original.bin',
      'application/octet-stream',
      [new Uint8Array([1, 2, 3, 4])],
      4,
      store,
    );
    const original = await loadReceivedAttachment(key, store);
    const originalManifest = store.values.get(key);

    store.saveSetting
      .mockImplementationOnce(async (chunkKey, value) => { store.values.set(chunkKey, value); })
      .mockImplementationOnce(async () => { throw new Error('secure storage locked'); });

    await expect(
      persistReceivedAttachmentChunks(
        'retry-safe',
        'replacement.bin',
        'application/octet-stream',
        [new Uint8Array(1024 * 1024), new Uint8Array([9])],
        1024 * 1024 + 1,
        store,
      ),
    ).rejects.toThrow('secure storage locked');

    expect(store.values.get(key)).toEqual(originalManifest);
    expect(await loadReceivedAttachment(key, store)).toEqual(original);
  });

  it('replaces the committed manifest only after all new chunks are written', async () => {
    const store = createStore();
    const key = await persistReceivedAttachmentChunks(
      'atomic-replace',
      'before.bin',
      'application/octet-stream',
      [new Uint8Array([1, 2])],
      2,
      store,
    );
    const oldManifest = store.values.get(key);

    await persistReceivedAttachmentChunks(
      'atomic-replace',
      'after.bin',
      'application/octet-stream',
      [new Uint8Array([7, 8, 9])],
      3,
      store,
    );

    expect(store.values.get(key)).not.toEqual(oldManifest);
    expect(await loadReceivedAttachment(key, store)).toEqual({
      name: 'after.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([7, 8, 9]),
    });
  });

  it('keeps the newly committed streamed attachment when obsolete chunk cleanup fails', async () => {
    const store = createStore();
    const key = await persistReceivedAttachmentChunks(
      'cleanup-failure', 'old.bin', 'application/octet-stream', [new Uint8Array([1, 2])], 2, store,
    );
    const oldPrefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    store.deleteSetting.mockRejectedValueOnce(new Error('temporary cleanup failure'));

    await expect(persistReceivedAttachmentChunks(
      'cleanup-failure', 'new.bin', 'application/octet-stream', [new Uint8Array([7, 8, 9])], 3, store,
    )).resolves.toBe(key);

    expect(await loadReceivedAttachment(key, store)).toEqual({
      name: 'new.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([7, 8, 9]),
    });
    expect(store.values.has(oldPrefix + ':chunk:0')).toBe(true);
  });

  it('keeps the newly committed regular attachment when obsolete chunk cleanup fails', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment(
      'cleanup-failure-regular', 'old.bin', 'application/octet-stream', new Uint8Array([1, 2]), store,
    );
    store.deleteSetting.mockRejectedValueOnce(new Error('temporary cleanup failure'));

    await expect(persistReceivedAttachment(
      'cleanup-failure-regular', 'new.bin', 'application/octet-stream', new Uint8Array([7, 8, 9]), store,
    )).resolves.toBe(key);

    expect(await loadReceivedAttachment(key, store)).toEqual({
      name: 'new.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([7, 8, 9]),
    });
  });

  it('creates a Blob URL directly from chunk views without requiring a contiguous buffer', () => {
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:chunked-attachment');
    const chunks = [new Uint8Array([1, 2]), new Uint8Array([3, 4, 5])];
    const url = createAttachmentObjectUrlFromChunks(chunks, 'image/png');
    expect(url).toBe('blob:chunked-attachment');
    const blob = create.mock.calls[0][0] as Blob;
    expect(blob.size).toBe(5);
    expect(blob.type).toBe('image/png');
    create.mockRestore();
  });

  it('rejects invalid identifiers and files over the configured storage limit', async () => {
    const store = createStore();
    await expect(persistReceivedAttachment('', 'x', 'text/plain', new Uint8Array(), store)).rejects.toThrow();
    const oversized = Object.create(Uint8Array.prototype) as Uint8Array;
    Object.defineProperty(oversized, 'byteLength', { value: 100 * 1024 * 1024 + 1 });
    await expect(persistReceivedAttachment('x', 'large.bin', 'application/octet-stream', oversized, store)).rejects.toThrow();
    expect(store.saveSetting).not.toHaveBeenCalled();
  });

  it('does not expose a partial attachment when a chunk write fails', async () => {
    const store = createStore();
    store.saveSetting.mockImplementationOnce(async () => { throw new Error('quota exceeded'); });
    await expect(
      persistReceivedAttachment('partial', 'partial.bin', 'application/octet-stream', new Uint8Array([1, 2]), store),
    ).rejects.toThrow('quota exceeded');
    expect(store.values.has(attachmentStorageKey('partial'))).toBe(false);
    expect(store.deleteSetting.mock.calls.some(([deletedKey]) =>
      deletedKey.startsWith(`${attachmentStorageKey('partial')}:staging:`) && deletedKey.endsWith(':chunk:0'),
    )).toBe(true);
  });

  it('removes every attempted chunk when streamed attachment persistence fails', async () => {
    const store = createStore();
    store.saveSetting
      .mockImplementationOnce(async (key, value) => { store.values.set(key, value); })
      .mockImplementationOnce(async () => { throw new Error('quota exceeded'); });
    const first = new Uint8Array(1024 * 1024);
    const second = new Uint8Array(12);
    await expect(
      persistReceivedAttachmentChunks(
        'stream-failure',
        'failed.bin',
        'application/octet-stream',
        [first, second],
        first.length + second.length,
        store,
      ),
    ).rejects.toThrow('quota exceeded');

    const key = attachmentStorageKey('stream-failure');
    expect(store.values.has(key)).toBe(false);
    expect([...store.values.keys()].some((storedKey) => storedKey.startsWith(`${key}:staging:`))).toBe(false);
  });

  it('keeps the previous attachment when a manifest write is rejected before commit', async () => {
    const store = createStore();
    const key = await persistReceivedAttachmentChunks(
      'manifest-not-committed',
      'original.bin',
      'application/octet-stream',
      [new Uint8Array([1, 2, 3])],
      3,
      store,
    );
    const original = await loadReceivedAttachment(key, store);
    const originalSave = store.saveSetting.getMockImplementation()!;
    store.saveSetting.mockImplementation(async (savedKey, value) => {
      if (savedKey === key) throw new Error('manifest write rejected before commit');
      return originalSave(savedKey, value);
    });

    await expect(persistReceivedAttachmentChunks(
      'manifest-not-committed',
      'replacement.bin',
      'application/octet-stream',
      [new Uint8Array([8, 9])],
      2,
      store,
    )).rejects.toThrow('manifest write rejected before commit');

    expect(await loadReceivedAttachment(key, store)).toEqual(original);
    const committed = store.values.get(key) as { chunkPrefix: string };
    expect([...store.values.keys()].filter((storedKey) =>
      storedKey.startsWith(`${key}:staging:`) && storedKey.endsWith(':chunk:0'),
    )).toEqual([`${committed.chunkPrefix}:chunk:0`]);
  });

  it('treats a manifest write that rejects after commit as committed', async () => {
    const store = createStore();
    const key = attachmentStorageKey('ambiguous-commit');
    store.saveSetting.mockImplementation(async (savedKey, value) => {
      store.values.set(savedKey, value);
      store.timestamps.set(savedKey, Date.now());
      if (savedKey === key) throw new Error('connection dropped after commit');
    });

    await expect(persistReceivedAttachmentChunks(
      'ambiguous-commit',
      'committed.bin',
      'application/octet-stream',
      [new Uint8Array([4, 5, 6])],
      3,
      store,
    )).resolves.toBe(key);

    expect(await loadReceivedAttachment(key, store)).toEqual({
      name: 'committed.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([4, 5, 6]),
    });
  });

  it('retains staged chunks when manifest commit status cannot be read back', async () => {
    const store = createStore();
    const key = attachmentStorageKey('uncertain-commit');
    const originalLoad = store.loadSetting.getMockImplementation()!;
    let manifestReads = 0;
    store.loadSetting.mockImplementation(async <T>(readKey: string) => {
      if (readKey === key && ++manifestReads === 2) {
        throw new Error('storage unavailable during commit verification');
      }
      return originalLoad(readKey) as Promise<T | null>;
    });
    store.saveSetting.mockImplementation(async (savedKey, value) => {
      store.values.set(savedKey, value);
      store.timestamps.set(savedKey, Date.now());
      if (savedKey === key) throw new Error('connection dropped after commit');
    });

    await expect(persistReceivedAttachmentChunks(
      'uncertain-commit',
      'recoverable.bin',
      'application/octet-stream',
      [new Uint8Array([7, 8, 9])],
      3,
      store,
    )).rejects.toThrow(/commit state is unknown/i);

    const manifest = store.values.get(key) as { chunkPrefix: string; chunkCount: number };
    expect(store.values.has(`${manifest.chunkPrefix}:chunk:0`)).toBe(true);
    expect(await loadReceivedAttachment(key, store)).toEqual({
      name: 'recoverable.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([7, 8, 9]),
    });
  });

  it('returns null for unrelated keys and malformed stored records', async () => {
    const store = createStore();
    expect(await loadReceivedAttachment('other:key', store)).toBeNull();
    store.values.set(attachmentStorageKey('broken'), { version: 99 });
    expect(await loadReceivedAttachment(attachmentStorageKey('broken'), store)).toBeNull();
  });

  it('rejects a missing or truncated chunk instead of returning corrupt bytes', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment('missing-chunk', 'a.bin', 'application/octet-stream', new Uint8Array([7, 8]), store);
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    store.values.delete(`${prefix}:chunk:0`);
    await expect(loadReceivedAttachment(key, store)).rejects.toThrow('missing or invalid');
  });

  it('deletes only keys in the received-attachment namespace and all owned chunks', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment('delete-me', 'a.bin', 'application/octet-stream', new Uint8Array([7]), store);
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    await deleteReceivedAttachment('security:master-key', store);
    expect(store.deleteSetting).not.toHaveBeenCalled();
    await deleteReceivedAttachment(key, store);
    expect(store.values.has(key)).toBe(false);
    expect(store.values.has(`${prefix}:chunk:0`)).toBe(false);
  });

  it('preserves the manifest and chunks when the manifest read fails during deletion', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment(
      'delete-read-failure',
      'a.bin',
      'application/octet-stream',
      new Uint8Array([1, 2, 3]),
      store,
    );
    store.loadSetting.mockRejectedValueOnce(new Error('storage temporarily unavailable'));

    await expect(deleteReceivedAttachment(key, store)).rejects.toThrow('storage temporarily unavailable');
    expect(store.values.has(key)).toBe(true);
    const prefix = (store.values.get(key) as { chunkPrefix?: string }).chunkPrefix ?? key;
    expect(store.values.has(`${prefix}:chunk:0`)).toBe(true);
    expect(store.deleteSetting).not.toHaveBeenCalled();
  });

  it('keeps the manifest for retry when any chunk deletion fails', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment(
      'delete-retry',
      'a.bin',
      'application/octet-stream',
      new Uint8Array([4, 5, 6]),
      store,
    );
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    store.deleteSetting.mockRejectedValueOnce(new Error('temporary delete failure'));

    await expect(deleteReceivedAttachment(key, store)).rejects.toThrow('could not be deleted');
    expect(store.values.has(key)).toBe(true);

    await expect(deleteReceivedAttachment(key, store)).resolves.toBeUndefined();
    expect(store.values.has(key)).toBe(false);
    expect(store.values.has(`${prefix}:chunk:0`)).toBe(false);
  });

  it('refuses to delete a malformed manifest whose chunk ownership cannot be trusted', async () => {
    const store = createStore();
    const key = attachmentStorageKey('malformed-delete');
    store.values.set(key, { version: 99 });
    store.values.set(`${key}:chunk:0`, { version: 1, index: 0 });

    await expect(deleteReceivedAttachment(key, store)).rejects.toThrow('manifest is invalid');
    expect(store.values.has(key)).toBe(true);
    expect(store.values.has(`${key}:chunk:0`)).toBe(true);
    expect(store.deleteSetting).not.toHaveBeenCalled();
  });

  it('rejects a manifest that points into another attachment namespace', async () => {
    const store = createStore();
    const firstKey = await persistReceivedAttachment(
      'owner-a', 'a.bin', 'application/octet-stream', new Uint8Array([1]), store,
    );
    const secondKey = await persistReceivedAttachment(
      'owner-b', 'b.bin', 'application/octet-stream', new Uint8Array([2]), store,
    );
    const secondPrefix = (store.values.get(secondKey) as { chunkPrefix: string }).chunkPrefix;
    const firstManifest = store.values.get(firstKey) as { chunkPrefix: string };
    store.values.set(firstKey, { ...firstManifest, chunkPrefix: secondPrefix });

    expect(await loadReceivedAttachment(firstKey, store)).toBeNull();
    await expect(deleteReceivedAttachment(firstKey, store)).rejects.toThrow('manifest is invalid');
    expect(await loadReceivedAttachment(secondKey, store)).toEqual({
      name: 'b.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([2]),
    });
  });

  it('continues to read attachments written with the previous UUID staging prefix', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment(
      'legacy-staging-id', 'legacy.bin', 'application/octet-stream', new Uint8Array([3, 4, 5]), store,
    );
    const manifest = store.values.get(key) as { chunkPrefix: string };
    const oldPrefix = key + ':staging:123e4567-e89b-12d3-a456-426614174000';
    const chunk = store.values.get(manifest.chunkPrefix + ':chunk:0');
    store.values.delete(manifest.chunkPrefix + ':chunk:0');
    store.values.set(oldPrefix + ':chunk:0', chunk);
    store.values.set(key, { ...manifest, chunkPrefix: oldPrefix });

    expect(await loadReceivedAttachment(key, store)).toEqual({
      name: 'legacy.bin',
      mimeType: 'application/octet-stream',
      data: new Uint8Array([3, 4, 5]),
    });
  });

  it('rejects a staging prefix with a malformed random suffix', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment(
      'bad-staging-suffix', 'a.bin', 'application/octet-stream', new Uint8Array([1]), store,
    );
    const manifest = store.values.get(key) as { chunkPrefix: string };
    store.values.set(key, { ...manifest, chunkPrefix: key + ':staging:not-random' });

    expect(await loadReceivedAttachment(key, store)).toBeNull();
    await expect(deleteReceivedAttachment(key, store)).rejects.toThrow('manifest is invalid');
  });

  it('continues to read attachments written by the previous single-record format', async () => {
    const store = createStore();
    const key = 'received_attachment_v1:legacy-transfer';
    store.values.set(key, {
      version: 1,
      name: 'legacy.txt',
      mimeType: 'text/plain',
      size: 3,
      base64: btoa('old'),
    });
    const restored = await loadReceivedAttachment(key, store);
    expect(restored).toEqual({
      name: 'legacy.txt',
      mimeType: 'text/plain',
      data: new Uint8Array([111, 108, 100]),
    });
  });

  it('deletes exact direct chunks from the legacy v2 layout when its manifest is missing', async () => {
    const store = createStore();
    const key = attachmentStorageKey('legacy-direct-chunks');
    const directChunk = `${key}:chunk:0`;
    const malformedChild = `${key}:chunk:0:extra`;
    const otherTransferChunk = `${attachmentStorageKey('another-transfer')}:chunk:0`;
    store.values.set(directChunk, { version: 1 });
    store.values.set(malformedChild, { version: 1 });
    store.values.set(otherTransferChunk, { version: 1 });

    await deleteReceivedAttachment(key, store);

    expect(store.values.has(directChunk)).toBe(false);
    expect(store.values.has(key)).toBe(false);
    expect(store.values.has(malformedChild)).toBe(true);
    expect(store.values.has(otherTransferChunk)).toBe(true);
  });

  it('does not sweep legacy v1 records or committed v2 manifests', async () => {
    const store = createStore();
    const legacyKey = 'received_attachment_v1:old-transfer';
    const committedKey = attachmentStorageKey('committed-transfer');
    const committedChunk = `${committedKey}:chunk:0`;
    store.values.set(legacyKey, {
      version: 1,
      name: 'old.txt',
      mimeType: 'text/plain',
      size: 1,
      base64: 'YQ==',
    });
    store.values.set(committedKey, {
      version: 2,
      name: 'new.bin',
      mimeType: 'application/octet-stream',
      size: 1,
      chunkBytes: 1024 * 1024,
      chunkCount: 1,
    });
    store.values.set(committedChunk, { version: 1, index: 0, byteLength: 1, base64: 'YQ==' });
    store.timestamps.set(legacyKey, 1_000);
    store.timestamps.set(committedKey, 1_000);
    store.timestamps.set(committedChunk, 1_000);

    await cleanupOrphanedAttachmentChunks(store, 10_000_000, 5_000);

    expect(store.values.has(legacyKey)).toBe(true);
    expect(store.values.has(committedKey)).toBe(true);
    expect(store.values.has(committedChunk)).toBe(true);
  });

  it('rejects oversized encoded chunks before base64 decoding', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment('oversized-record', 'a.bin', 'application/octet-stream', new Uint8Array([1, 2]), store);
    const prefix = (store.values.get(key) as { chunkPrefix: string }).chunkPrefix;
    store.values.set(`${prefix}:chunk:0`, {
      version: 1,
      index: 0,
      byteLength: 2,
      base64: 'A'.repeat(100_000),
    });
    await expect(loadReceivedAttachment(key, store)).rejects.toThrow('missing or invalid');
  });

  it('restores a Blob URL from persisted chunks without calling the contiguous loader', async () => {
    const store = createStore();
    const bytes = new Uint8Array(1024 * 1024 + 29);
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = index % 239;
    const key = await persistReceivedAttachment(
      'restore-blob',
      'restored.bin',
      'application/octet-stream',
      bytes,
      store,
    );
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:restored-chunks');
    // Count only the reads made by the restore itself: persisting verifies its
    // manifest commit, which is not what this test pins down.
    vi.mocked(store.loadSetting).mockClear();
    const restored = await createReceivedAttachmentObjectUrl(key, store);

    expect(restored).toEqual({
      name: 'restored.bin',
      mimeType: 'application/octet-stream',
      url: 'blob:restored-chunks',
    });
    const blob = create.mock.calls[0][0] as Blob;
    expect(blob.size).toBe(bytes.byteLength);
    expect(blob.type).toBe('application/octet-stream');
    expect(store.loadSetting).toHaveBeenCalledTimes(3);
    create.mockRestore();
  });

  it('restores Blob URLs from chat-scoped v3 attachment keys after reopening a chat', async () => {
    const store = createStore();
    const bytes = new Uint8Array([10, 20, 30, 40]);
    const key = await persistReceivedAttachmentChunks(
      'same-transfer',
      'chat-file.bin',
      'application/octet-stream',
      [bytes],
      bytes.length,
      store,
      'chat-A',
    );
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:chat-scoped-attachment');

    const restored = await createReceivedAttachmentObjectUrl(key, store);

    expect(key).toBe(attachmentStorageKey('same-transfer', 'chat-A'));
    expect(restored).toEqual({
      name: 'chat-file.bin',
      mimeType: 'application/octet-stream',
      url: 'blob:chat-scoped-attachment',
    });
    const blob = create.mock.calls[0][0] as Blob;
    expect(blob.size).toBe(bytes.byteLength);
    expect(blob.type).toBe('application/octet-stream');
    create.mockRestore();
  });

  it('creates a downloadable object URL with the requested MIME type', () => {
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-attachment');
    const url = createAttachmentObjectUrl(new Uint8Array([1, 2]), 'image/png');
    expect(url).toBe('blob:test-attachment');
    expect(create).toHaveBeenCalledOnce();
    create.mockRestore();
  });
  it('removes stale staging chunks only when their namespace is not committed', async () => {
    const store = createStore();
    const owner = attachmentStorageKey('orphan-staging');
    const stalePrefix = `${owner}:staging:${'a'.repeat(32)}`;
    const activePrefix = `${owner}:staging:${'b'.repeat(32)}`;
    const staleChunk = `${stalePrefix}:chunk:0`;
    const activeChunk = `${activePrefix}:chunk:0`;
    store.values.set(staleChunk, { version: 1, index: 0, byteLength: 1, base64: 'AQ==' });
    store.values.set(activeChunk, { version: 1, index: 0, byteLength: 1, base64: 'AQ==' });
    store.values.set(owner, {
      version: 2,
      name: 'live.bin',
      mimeType: 'application/octet-stream',
      size: 1,
      chunkBytes: 1024 * 1024,
      chunkCount: 1,
      chunkPrefix: activePrefix,
    });
    const old = 1_000;
    store.timestamps.set(staleChunk, old);
    store.timestamps.set(activeChunk, old);
    store.timestamps.set(owner, old);

    const deleted = await cleanupOrphanedAttachmentChunks(store, 10_000_000, 5_000);

    expect(deleted).toBe(1);
    expect(store.values.has(staleChunk)).toBe(false);
    expect(store.values.has(activeChunk)).toBe(true);
    expect(store.values.has(owner)).toBe(true);
  });

  it('retries a staging chunk when an individual deletion fails', async () => {
    const store = createStore();
    const owner = attachmentStorageKey('retry-orphan');
    const chunk = `${owner}:staging:${'e'.repeat(32)}:chunk:0`;
    store.values.set(chunk, { version: 1 });
    store.timestamps.set(chunk, 1_000);
    store.deleteSetting.mockRejectedValueOnce(new Error('temporary storage failure'));

    const firstPass = await cleanupOrphanedAttachmentChunks(store, 10_000, 5_000);
    expect(firstPass).toBe(0);
    expect(store.values.has(chunk)).toBe(true);

    const secondPass = await cleanupOrphanedAttachmentChunks(store, 10_000, 5_000);
    expect(secondPass).toBe(1);
    expect(store.values.has(chunk)).toBe(false);
  });

  it('keeps recent staging chunks and refuses cleanup when a manifest is corrupt', async () => {
    const store = createStore();
    const recentOwner = attachmentStorageKey('recent-staging');
    const corruptOwner = attachmentStorageKey('corrupt-staging');
    const recentChunk = `${recentOwner}:staging:${'c'.repeat(32)}:chunk:0`;
    const corruptChunk = `${corruptOwner}:staging:${'d'.repeat(32)}:chunk:0`;
    store.values.set(recentChunk, { version: 1 });
    store.values.set(corruptChunk, { version: 1 });
    store.values.set(corruptOwner, { version: 999 });
    store.timestamps.set(recentChunk, 9_500);
    store.timestamps.set(corruptChunk, 1_000);
    store.timestamps.set(corruptOwner, 1_000);

    const deleted = await cleanupOrphanedAttachmentChunks(store, 10_000, 5_000);

    expect(deleted).toBe(0);
    expect(store.values.has(recentChunk)).toBe(true);
    expect(store.values.has(corruptChunk)).toBe(true);
  });

});
