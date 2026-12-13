import { dbInstance } from '../../lib/storage/db';

const ATTACHMENT_KEY_PREFIX = 'received_attachment_v1:';
const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;

export interface EncryptedAttachmentStore {
  saveSetting(key: string, value: unknown): Promise<void>;
  loadSetting<T>(key: string): Promise<T | null>;
  deleteSetting(key: string): Promise<void>;
}

interface StoredAttachmentV1 {
  version: 1;
  name: string;
  mimeType: string;
  size: number;
  base64: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const blockSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += blockSize) {
    const block = bytes.subarray(offset, Math.min(offset + blockSize, bytes.length));
    for (let i = 0; i < block.length; i += 1) binary += String.fromCharCode(block[i]);
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function attachmentStorageKey(transferId: string): string {
  if (!transferId || transferId.length > 128) throw new Error('Invalid attachment transfer ID');
  return ATTACHMENT_KEY_PREFIX + transferId;
}

export async function persistReceivedAttachment(
  transferId: string,
  name: string,
  mimeType: string,
  data: Uint8Array,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<string> {
  if (!(data instanceof Uint8Array) || data.byteLength > MAX_ATTACHMENT_BYTES) {
    throw new Error('Attachment exceeds the supported storage limit');
  }
  const key = attachmentStorageKey(transferId);
  const record: StoredAttachmentV1 = {
    version: 1,
    name: name.slice(0, 255),
    mimeType: mimeType.slice(0, 127) || 'application/octet-stream',
    size: data.byteLength,
    base64: toBase64(data),
  };
  await store.saveSetting(key, record);
  return key;
}

export async function loadReceivedAttachment(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<{ name: string; mimeType: string; data: Uint8Array } | null> {
  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) {
    return null;
  }
  const record = await store.loadSetting<StoredAttachmentV1>(key);
  if (!record || record.version !== 1 || typeof record.name !== 'string' ||
      typeof record.mimeType !== 'string' || !Number.isSafeInteger(record.size) ||
      record.size < 0 || record.size > MAX_ATTACHMENT_BYTES || typeof record.base64 !== 'string') {
    return null;
  }
  const data = fromBase64(record.base64);
  if (data.byteLength !== record.size) throw new Error('Stored attachment size mismatch');
  return { name: record.name, mimeType: record.mimeType, data };
}

export async function deleteReceivedAttachment(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<void> {
  if (!key.startsWith(ATTACHMENT_KEY_PREFIX)) return;
  await store.deleteSetting(key);
}

export function createAttachmentObjectUrl(
  data: Uint8Array,
  mimeType: string,
): string {
  const buffer = data.slice().buffer as ArrayBuffer;
  return URL.createObjectURL(new Blob([buffer], { type: mimeType }));
}
