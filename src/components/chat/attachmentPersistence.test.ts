/// <reference types="vitest/globals" />

import { describe, expect, it, vi } from 'vitest';
import {
  attachmentStorageKey,
  createAttachmentObjectUrl,
  deleteReceivedAttachment,
  loadReceivedAttachment,
  persistReceivedAttachment,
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
  it('round-trips binary data and metadata through the encrypted settings adapter', async () => {
    const store = createStore();
    const bytes = new Uint8Array([0, 1, 2, 127, 128, 255]);
    const key = await persistReceivedAttachment('transfer-1', 'report.pdf', 'application/pdf', bytes, store);
    expect(key).toBe(attachmentStorageKey('transfer-1'));
    expect(store.saveSetting).toHaveBeenCalledOnce();
    const restored = await loadReceivedAttachment(key, store);
    expect(restored).toEqual({ name: 'report.pdf', mimeType: 'application/pdf', data: bytes });
  });

  it('rejects invalid identifiers and files over the configured storage limit', async () => {
    const store = createStore();
    await expect(persistReceivedAttachment('', 'x', 'text/plain', new Uint8Array(), store)).rejects.toThrow();
    const oversized = Object.create(Uint8Array.prototype) as Uint8Array;
    Object.defineProperty(oversized, 'byteLength', { value: 100 * 1024 * 1024 + 1 });
    await expect(persistReceivedAttachment('x', 'large.bin', 'application/octet-stream', oversized, store)).rejects.toThrow();
    expect(store.saveSetting).not.toHaveBeenCalled();
  });

  it('returns null for unrelated keys and malformed stored records', async () => {
    const store = createStore();
    expect(await loadReceivedAttachment('other:key', store)).toBeNull();
    store.values.set(attachmentStorageKey('broken'), { version: 99 });
    expect(await loadReceivedAttachment(attachmentStorageKey('broken'), store)).toBeNull();
  });

  it('deletes only keys in the received-attachment namespace', async () => {
    const store = createStore();
    const key = await persistReceivedAttachment('delete-me', 'a.bin', 'application/octet-stream', new Uint8Array([7]), store);
    await deleteReceivedAttachment('security:master-key', store);
    expect(store.deleteSetting).not.toHaveBeenCalled();
    await deleteReceivedAttachment(key, store);
    expect(store.values.has(key)).toBe(false);
  });

  it('creates a downloadable object URL with the requested MIME type', () => {
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-attachment');
    const url = createAttachmentObjectUrl(new Uint8Array([1, 2]), 'image/png');
    expect(url).toBe('blob:test-attachment');
    expect(create).toHaveBeenCalledOnce();
    create.mockRestore();
  });
});
