/// <reference types="vitest/globals" />

import { describe, expect, it, vi } from 'vitest';
import {
  attachmentStorageKey,
  createAttachmentObjectUrl,
  createAttachmentObjectUrlFromChunks,
  createReceivedAttachmentObjectUrl,
  deleteReceivedAttachment,
  loadReceivedAttachment,
  persistReceivedAttachment,
  persistReceivedAttachmentChunks,
} from './attachmentPersistence';

function createStore() {
  const values = new Map<string, unknown>();
  return {
    values,
    saveSetting: vi.fn(async (key: string, value: unknown) => { values.set(key, value); }),
    loadSetting: vi.fn(async <T>(key: string) => (values.get(key) as T | undefined) ?? null),
    deleteSetting: vi.fn(async (key: string) => { values.delete(key); }),
  };
}

describe('encrypted received attachment persistence', () => {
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
    await deleteReceivedAttachment('security:master-key', store);
    expect(store.deleteSetting).not.toHaveBeenCalled();
    await deleteReceivedAttachment(key, store);
    expect(store.values.has(key)).toBe(false);
    const prefix = (store.values.get(key) as { chunkPrefix?: string } | undefined)?.chunkPrefix ?? key;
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
    store.deleteSetting.mockRejectedValueOnce(new Error('temporary delete failure'));

    await expect(deleteReceivedAttachment(key, store)).rejects.toThrow('could not be deleted');
    expect(store.values.has(key)).toBe(true);

    await expect(deleteReceivedAttachment(key, store)).resolves.toBeUndefined();
    expect(store.values.has(key)).toBe(false);
    const prefix = (store.values.get(key) as { chunkPrefix?: string } | undefined)?.chunkPrefix ?? key;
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

  it('creates a downloadable object URL with the requested MIME type', () => {
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-attachment');
    const url = createAttachmentObjectUrl(new Uint8Array([1, 2]), 'image/png');
    expect(url).toBe('blob:test-attachment');
    expect(create).toHaveBeenCalledOnce();
    create.mockRestore();
  });
});
