import { dbInstance } from '../../lib/storage/db';

const ATTACHMENT_KEY_PREFIX = 'received_attachment_v2:';
const LEGACY_ATTACHMENT_KEY_PREFIX = 'received_attachment_v1:';
const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;
const CHUNK_BYTES = 1024 * 1024;

export interface EncryptedAttachmentStore {
  saveSetting(key: string, value: unknown): Promise<void>;
  loadSetting<T>(key: string): Promise<T | null>;
  deleteSetting(key: string): Promise<void>;
  listSettingRecords?(prefix: string): Promise<Array<{ key: string; updatedAt: number }>>;
}

interface StoredAttachmentManifestV2 {
  version: 2;
  name: string;
  mimeType: string;
  size: number;
  chunkBytes: number;
  chunkCount: number;
  /** Chunk namespace committed by this manifest; absent on legacy v2 records. */
  chunkPrefix?: string;
}

interface StoredAttachmentV1 {
  version: 1;
  name: string;
  mimeType: string;
  size: number;
  base64: string;
}

function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  const blockSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += blockSize) {
    const block = bytes.subarray(offset, Math.min(offset + blockSize, bytes.length));
    parts.push(String.fromCharCode(...block));
  }
  return btoa(parts.join(''));
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isValidTransferId(transferId: string): boolean {
  return typeof transferId === 'string' && transferId.length > 0 && transferId.length <= 128;
}

export function attachmentStorageKey(transferId: string): string {
  if (!isValidTransferId(transferId)) throw new Error('Invalid attachment transfer ID');
  return ATTACHMENT_KEY_PREFIX + transferId;
}

function chunkStorageKey(key: string, index: number): string {
  return `${key}:chunk:${index}`;
}

function createStagingPrefix(key: string): string {
  const random = crypto.getRandomValues(new Uint8Array(16));
  const suffix = Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${key}:staging:${suffix}`;
}

function isValidChunkPrefix(value: unknown, expectedKey?: string): value is string {
  if (typeof value !== 'string') return false;
  const marker = ':staging:';
  const markerIndex = value.lastIndexOf(marker);
  if (markerIndex < 0) return false;
  const ownerKey = value.slice(0, markerIndex);
  if (expectedKey !== undefined) {
    if (ownerKey !== expectedKey) return false;
  } else if (
    !ownerKey.startsWith(ATTACHMENT_KEY_PREFIX) ||
    ownerKey.length <= ATTACHMENT_KEY_PREFIX.length ||
    ownerKey.length > ATTACHMENT_KEY_PREFIX.length + 128
  ) {
    return false;
  }
  const suffix = value.slice(markerIndex + marker.length);
  // Accept the UUID form emitted by the short-lived previous implementation
  // as well as the current compact 128-bit hexadecimal identifier.
  return /^[a-f0-9]{32}$/.test(suffix) ||
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(suffix);
}

function isManifest(value: unknown, expectedKey?: string): value is StoredAttachmentManifestV2 {
  if (!value || typeof value !== 'object') return false;
  const manifest = value as Partial<StoredAttachmentManifestV2>;
  return manifest.version === 2 &&
    typeof manifest.name === 'string' &&
    manifest.name.length <= 255 &&
    typeof manifest.mimeType === 'string' &&
    manifest.mimeType.length <= 127 &&
    Number.isSafeInteger(manifest.size) &&
    (manifest.size as number) >= 0 &&
    (manifest.size as number) <= MAX_ATTACHMENT_BYTES &&
    manifest.chunkBytes === CHUNK_BYTES &&
    Number.isSafeInteger(manifest.chunkCount) &&
    (manifest.chunkCount as number) === Math.ceil((manifest.size as number) / CHUNK_BYTES) &&
    (manifest.chunkCount as number) <= Math.ceil(MAX_ATTACHMENT_BYTES / CHUNK_BYTES) &&
    (manifest.chunkPrefix === undefined || isValidChunkPrefix(manifest.chunkPrefix, expectedKey));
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
  const chunkCount = Math.ceil(data.byteLength / CHUNK_BYTES);
  const previousManifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  const stagingPrefix = createStagingPrefix(key);
  const manifest: StoredAttachmentManifestV2 = {
    version: 2,
    name: name.slice(0, 255),
    mimeType: mimeType.slice(0, 127) || 'application/octet-stream',
    size: data.byteLength,
    chunkBytes: CHUNK_BYTES,
    chunkCount,
    chunkPrefix: stagingPrefix,
  };

  // Write bounded chunks first and the manifest last. The manifest is the
  // commit marker, so a partially written attachment is never loadable.
  try {
    for (let index = 0; index < chunkCount; index += 1) {
      const start = index * CHUNK_BYTES;
      const chunk = data.subarray(start, Math.min(start + CHUNK_BYTES, data.byteLength));
      await store.saveSetting(chunkStorageKey(stagingPrefix, index), {
        version: 1,
        index,
        byteLength: chunk.byteLength,
        base64: toBase64(chunk),
      });
    }
    await store.saveSetting(key, manifest);
  } catch (error) {
    await Promise.all(
      Array.from({ length: chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(stagingPrefix, index)).catch(() => undefined),
      ),
    );
    throw error;
  }

  if (isManifest(previousManifest, key)) {
    const previousPrefix = previousManifest.chunkPrefix ?? key;
    if (previousPrefix !== stagingPrefix) {
      // The new manifest is already committed. Cleanup is best-effort: a
      // failed removal of obsolete chunks must never turn a successful write
      // into a reported failure that makes the caller roll back the new file.
      await Promise.allSettled(Array.from({ length: previousManifest.chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(previousPrefix, index)),
      ));
    }
  }

  return key;
}


/**
 * Persists verified P2P chunks using a bounded 1 MiB staging buffer.
 * The caller's chunk views are never concatenated into a file-sized Uint8Array.
 */
export async function persistReceivedAttachmentChunks(
  transferId: string,
  name: string,
  mimeType: string,
  chunks: readonly Uint8Array[],
  size: number,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<string> {
  if (!Number.isSafeInteger(size) || size < 0 || size > MAX_ATTACHMENT_BYTES ||
      !Array.isArray(chunks) || chunks.some((chunk) => !(chunk instanceof Uint8Array))) {
    throw new Error('Attachment exceeds the supported storage limit');
  }
  const actualSize = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  if (actualSize !== size) throw new Error('Attachment chunk size mismatch');

  const key = attachmentStorageKey(transferId);
  const chunkCount = Math.ceil(size / CHUNK_BYTES);
  const previousManifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  const stagingPrefix = createStagingPrefix(key);
  const manifest: StoredAttachmentManifestV2 = {
    version: 2,
    name: name.slice(0, 255),
    mimeType: mimeType.slice(0, 127) || 'application/octet-stream',
    size,
    chunkBytes: CHUNK_BYTES,
    chunkCount,
    chunkPrefix: stagingPrefix,
  };
  const staging = new Uint8Array(CHUNK_BYTES);
  let stagingLength = 0;
  let chunkIndex = 0;

  const writeChunk = async (bytes: Uint8Array): Promise<void> => {
    await store.saveSetting(chunkStorageKey(stagingPrefix, chunkIndex), {
      version: 1,
      index: chunkIndex,
      byteLength: bytes.byteLength,
      base64: toBase64(bytes),
    });
    chunkIndex += 1;
  };

  try {
    for (const source of chunks) {
      let offset = 0;
      while (offset < source.byteLength) {
        const take = Math.min(CHUNK_BYTES - stagingLength, source.byteLength - offset);
        staging.set(source.subarray(offset, offset + take), stagingLength);
        stagingLength += take;
        offset += take;
        if (stagingLength === CHUNK_BYTES) {
          await writeChunk(staging);
          stagingLength = 0;
        }
      }
    }
    if (stagingLength > 0) await writeChunk(staging.subarray(0, stagingLength));
    if (chunkIndex !== chunkCount) throw new Error('Attachment chunk count mismatch');
    await store.saveSetting(key, manifest);
  } catch (error) {
    await Promise.all(
      Array.from({ length: chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(stagingPrefix, index)).catch(() => undefined),
      ),
    );
    throw error;
  } finally {
    staging.fill(0);
  }

  if (isManifest(previousManifest, key)) {
    const previousPrefix = previousManifest.chunkPrefix ?? key;
    if (previousPrefix !== stagingPrefix) {
      await Promise.all(Array.from({ length: previousManifest.chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(previousPrefix, index)).catch(() => undefined),
      ));
    }
  }

  return key;
}

/** Creates a Blob directly from verified chunk views, without a whole-file typed-array copy. */
export function createAttachmentObjectUrlFromChunks(
  chunks: readonly Uint8Array[],
  mimeType: string,
): string {
  const parts = chunks.map((chunk) => chunk as unknown as BlobPart);
  return URL.createObjectURL(new Blob(parts, { type: mimeType }));
}

export async function loadReceivedAttachment(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<{ name: string; mimeType: string; data: Uint8Array } | null> {
  if (key.startsWith(LEGACY_ATTACHMENT_KEY_PREFIX)) {
    if (key.length > LEGACY_ATTACHMENT_KEY_PREFIX.length + 128) return null;
    const record = await store.loadSetting<StoredAttachmentV1>(key);
    if (!record || record.version !== 1 || typeof record.name !== 'string' || record.name.length > 255 ||
        typeof record.mimeType !== 'string' || record.mimeType.length > 127 || !Number.isSafeInteger(record.size) ||
        record.size < 0 || record.size > MAX_ATTACHMENT_BYTES || typeof record.base64 !== 'string' ||
        record.base64.length > Math.ceil(record.size / 3) * 4) {
      return null;
    }
    const data = fromBase64(record.base64);
    if (data.byteLength !== record.size) throw new Error('Stored attachment size mismatch');
    return { name: record.name, mimeType: record.mimeType, data };
  }

  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) {
    return null;
  }

  const manifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  if (!isManifest(manifest, key)) return null;

  const data = new Uint8Array(manifest.size);
  for (let index = 0; index < manifest.chunkCount; index += 1) {
    const chunkRecord = await store.loadSetting<{
      version: number;
      index: number;
      byteLength: number;
      base64: string;
    }>(chunkStorageKey(manifest.chunkPrefix ?? key, index));
    const expectedLength = Math.min(CHUNK_BYTES, manifest.size - index * CHUNK_BYTES);
    if (!chunkRecord || chunkRecord.version !== 1 || chunkRecord.index !== index ||
        chunkRecord.byteLength !== expectedLength || typeof chunkRecord.base64 !== 'string' ||
        chunkRecord.base64.length > Math.ceil(expectedLength / 3) * 4) {
      throw new Error('Stored attachment chunk is missing or invalid');
    }
    const chunk = fromBase64(chunkRecord.base64);
    if (chunk.byteLength !== expectedLength) throw new Error('Stored attachment chunk size mismatch');
    data.set(chunk, index * CHUNK_BYTES);
  }

  return { name: manifest.name, mimeType: manifest.mimeType, data };
}


/**
 * Rehydrates an attachment into a Blob URL one stored chunk at a time.
 * Unlike loadReceivedAttachment, this does not allocate a contiguous
 * file-sized Uint8Array while reopening a chat.
 */
export async function createReceivedAttachmentObjectUrl(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<{ name: string; mimeType: string; url: string } | null> {
  if (key.startsWith(LEGACY_ATTACHMENT_KEY_PREFIX)) {
    const legacy = await loadReceivedAttachment(key, store);
    if (!legacy) return null;
    return {
      name: legacy.name,
      mimeType: legacy.mimeType,
      url: URL.createObjectURL(new Blob([legacy.data as unknown as BlobPart], { type: legacy.mimeType })),
    };
  }
  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) {
    return null;
  }

  const manifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  if (!isManifest(manifest, key)) return null;
  const parts: BlobPart[] = [];
  let actualSize = 0;
  for (let index = 0; index < manifest.chunkCount; index += 1) {
    const chunkRecord = await store.loadSetting<{
      version: number;
      index: number;
      byteLength: number;
      base64: string;
    }>(chunkStorageKey(manifest.chunkPrefix ?? key, index));
    const expectedLength = Math.min(CHUNK_BYTES, manifest.size - index * CHUNK_BYTES);
    if (!chunkRecord || chunkRecord.version !== 1 || chunkRecord.index !== index ||
        chunkRecord.byteLength !== expectedLength || typeof chunkRecord.base64 !== 'string' ||
        chunkRecord.base64.length > Math.ceil(expectedLength / 3) * 4) {
      throw new Error('Stored attachment chunk is missing or invalid');
    }
    const chunk = fromBase64(chunkRecord.base64);
    if (chunk.byteLength !== expectedLength) throw new Error('Stored attachment chunk size mismatch');
    parts.push(chunk as unknown as BlobPart);
    actualSize += chunk.byteLength;
  }
  if (actualSize !== manifest.size) throw new Error('Stored attachment size mismatch');

  const url = URL.createObjectURL(new Blob(parts, { type: manifest.mimeType }));
  parts.length = 0;
  return { name: manifest.name, mimeType: manifest.mimeType, url };
}

export async function deleteReceivedAttachment(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<void> {
  if (key.startsWith(LEGACY_ATTACHMENT_KEY_PREFIX)) {
    if (key.length > LEGACY_ATTACHMENT_KEY_PREFIX.length + 128) return;
    await store.deleteSetting(key);
    return;
  }
  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) return;

  // Never turn a failed read into "no manifest": doing so would erase the
  // only record of how many chunks belong to this attachment and strand them.
  const manifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  if (manifest !== null) {
    if (!isManifest(manifest, key)) {
      throw new Error('Stored attachment manifest is invalid; refusing unsafe cleanup');
    }

    // Keep the manifest as a retry marker until every chunk has been removed.
    // allSettled lets independent deletes finish, while preserving the record
    // if any storage operation fails.
    const deletions = await Promise.allSettled(
      Array.from({ length: manifest.chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(manifest.chunkPrefix ?? key, index)),
      ),
    );
    const failed = deletions.find((result) => result.status === 'rejected');
    if (failed?.status === 'rejected') {
      throw new Error(
        `One or more attachment chunks could not be deleted: ${String(failed.reason)}`,
      );
    }
  }

  // Older v2 writers stored chunks directly under the owner key before
  // staging namespaces were introduced. If the manifest is absent, enumerate
  // only exact numeric child keys so deleting the attachment also reclaims
  // those legacy chunks without touching another transfer's namespace.
  if (manifest === null && store.listSettingRecords) {
    const legacyChunks = await store.listSettingRecords(`${key}:chunk:`);
    const ownedChunks = legacyChunks
      .map((record) => record.key)
      .filter((chunkKey) => new RegExp(`^${key.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\  // Missing manifest is an already-deleted attachment (or an incomplete
  // write whose rollback removed the marker); deleting it remains idempotent.
  await store.deleteSetting(key);')}:chunk:\\\\d+import { dbInstance } from '../../lib/storage/db';

const ATTACHMENT_KEY_PREFIX = 'received_attachment_v2:';
const LEGACY_ATTACHMENT_KEY_PREFIX = 'received_attachment_v1:';
const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;
const CHUNK_BYTES = 1024 * 1024;

export interface EncryptedAttachmentStore {
  saveSetting(key: string, value: unknown): Promise<void>;
  loadSetting<T>(key: string): Promise<T | null>;
  deleteSetting(key: string): Promise<void>;
  listSettingRecords?(prefix: string): Promise<Array<{ key: string; updatedAt: number }>>;
}

interface StoredAttachmentManifestV2 {
  version: 2;
  name: string;
  mimeType: string;
  size: number;
  chunkBytes: number;
  chunkCount: number;
  /** Chunk namespace committed by this manifest; absent on legacy v2 records. */
  chunkPrefix?: string;
}

interface StoredAttachmentV1 {
  version: 1;
  name: string;
  mimeType: string;
  size: number;
  base64: string;
}

function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  const blockSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += blockSize) {
    const block = bytes.subarray(offset, Math.min(offset + blockSize, bytes.length));
    parts.push(String.fromCharCode(...block));
  }
  return btoa(parts.join(''));
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isValidTransferId(transferId: string): boolean {
  return typeof transferId === 'string' && transferId.length > 0 && transferId.length <= 128;
}

export function attachmentStorageKey(transferId: string): string {
  if (!isValidTransferId(transferId)) throw new Error('Invalid attachment transfer ID');
  return ATTACHMENT_KEY_PREFIX + transferId;
}

function chunkStorageKey(key: string, index: number): string {
  return `${key}:chunk:${index}`;
}

function createStagingPrefix(key: string): string {
  const random = crypto.getRandomValues(new Uint8Array(16));
  const suffix = Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${key}:staging:${suffix}`;
}

function isValidChunkPrefix(value: unknown, expectedKey?: string): value is string {
  if (typeof value !== 'string') return false;
  const marker = ':staging:';
  const markerIndex = value.lastIndexOf(marker);
  if (markerIndex < 0) return false;
  const ownerKey = value.slice(0, markerIndex);
  if (expectedKey !== undefined) {
    if (ownerKey !== expectedKey) return false;
  } else if (
    !ownerKey.startsWith(ATTACHMENT_KEY_PREFIX) ||
    ownerKey.length <= ATTACHMENT_KEY_PREFIX.length ||
    ownerKey.length > ATTACHMENT_KEY_PREFIX.length + 128
  ) {
    return false;
  }
  const suffix = value.slice(markerIndex + marker.length);
  // Accept the UUID form emitted by the short-lived previous implementation
  // as well as the current compact 128-bit hexadecimal identifier.
  return /^[a-f0-9]{32}$/.test(suffix) ||
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(suffix);
}

function isManifest(value: unknown, expectedKey?: string): value is StoredAttachmentManifestV2 {
  if (!value || typeof value !== 'object') return false;
  const manifest = value as Partial<StoredAttachmentManifestV2>;
  return manifest.version === 2 &&
    typeof manifest.name === 'string' &&
    manifest.name.length <= 255 &&
    typeof manifest.mimeType === 'string' &&
    manifest.mimeType.length <= 127 &&
    Number.isSafeInteger(manifest.size) &&
    (manifest.size as number) >= 0 &&
    (manifest.size as number) <= MAX_ATTACHMENT_BYTES &&
    manifest.chunkBytes === CHUNK_BYTES &&
    Number.isSafeInteger(manifest.chunkCount) &&
    (manifest.chunkCount as number) === Math.ceil((manifest.size as number) / CHUNK_BYTES) &&
    (manifest.chunkCount as number) <= Math.ceil(MAX_ATTACHMENT_BYTES / CHUNK_BYTES) &&
    (manifest.chunkPrefix === undefined || isValidChunkPrefix(manifest.chunkPrefix, expectedKey));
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
  const chunkCount = Math.ceil(data.byteLength / CHUNK_BYTES);
  const previousManifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  const stagingPrefix = createStagingPrefix(key);
  const manifest: StoredAttachmentManifestV2 = {
    version: 2,
    name: name.slice(0, 255),
    mimeType: mimeType.slice(0, 127) || 'application/octet-stream',
    size: data.byteLength,
    chunkBytes: CHUNK_BYTES,
    chunkCount,
    chunkPrefix: stagingPrefix,
  };

  // Write bounded chunks first and the manifest last. The manifest is the
  // commit marker, so a partially written attachment is never loadable.
  try {
    for (let index = 0; index < chunkCount; index += 1) {
      const start = index * CHUNK_BYTES;
      const chunk = data.subarray(start, Math.min(start + CHUNK_BYTES, data.byteLength));
      await store.saveSetting(chunkStorageKey(stagingPrefix, index), {
        version: 1,
        index,
        byteLength: chunk.byteLength,
        base64: toBase64(chunk),
      });
    }
    await store.saveSetting(key, manifest);
  } catch (error) {
    await Promise.all(
      Array.from({ length: chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(stagingPrefix, index)).catch(() => undefined),
      ),
    );
    throw error;
  }

  if (isManifest(previousManifest, key)) {
    const previousPrefix = previousManifest.chunkPrefix ?? key;
    if (previousPrefix !== stagingPrefix) {
      // The new manifest is already committed. Cleanup is best-effort: a
      // failed removal of obsolete chunks must never turn a successful write
      // into a reported failure that makes the caller roll back the new file.
      await Promise.allSettled(Array.from({ length: previousManifest.chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(previousPrefix, index)),
      ));
    }
  }

  return key;
}


/**
 * Persists verified P2P chunks using a bounded 1 MiB staging buffer.
 * The caller's chunk views are never concatenated into a file-sized Uint8Array.
 */
export async function persistReceivedAttachmentChunks(
  transferId: string,
  name: string,
  mimeType: string,
  chunks: readonly Uint8Array[],
  size: number,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<string> {
  if (!Number.isSafeInteger(size) || size < 0 || size > MAX_ATTACHMENT_BYTES ||
      !Array.isArray(chunks) || chunks.some((chunk) => !(chunk instanceof Uint8Array))) {
    throw new Error('Attachment exceeds the supported storage limit');
  }
  const actualSize = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  if (actualSize !== size) throw new Error('Attachment chunk size mismatch');

  const key = attachmentStorageKey(transferId);
  const chunkCount = Math.ceil(size / CHUNK_BYTES);
  const previousManifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  const stagingPrefix = createStagingPrefix(key);
  const manifest: StoredAttachmentManifestV2 = {
    version: 2,
    name: name.slice(0, 255),
    mimeType: mimeType.slice(0, 127) || 'application/octet-stream',
    size,
    chunkBytes: CHUNK_BYTES,
    chunkCount,
    chunkPrefix: stagingPrefix,
  };
  const staging = new Uint8Array(CHUNK_BYTES);
  let stagingLength = 0;
  let chunkIndex = 0;

  const writeChunk = async (bytes: Uint8Array): Promise<void> => {
    await store.saveSetting(chunkStorageKey(stagingPrefix, chunkIndex), {
      version: 1,
      index: chunkIndex,
      byteLength: bytes.byteLength,
      base64: toBase64(bytes),
    });
    chunkIndex += 1;
  };

  try {
    for (const source of chunks) {
      let offset = 0;
      while (offset < source.byteLength) {
        const take = Math.min(CHUNK_BYTES - stagingLength, source.byteLength - offset);
        staging.set(source.subarray(offset, offset + take), stagingLength);
        stagingLength += take;
        offset += take;
        if (stagingLength === CHUNK_BYTES) {
          await writeChunk(staging);
          stagingLength = 0;
        }
      }
    }
    if (stagingLength > 0) await writeChunk(staging.subarray(0, stagingLength));
    if (chunkIndex !== chunkCount) throw new Error('Attachment chunk count mismatch');
    await store.saveSetting(key, manifest);
  } catch (error) {
    await Promise.all(
      Array.from({ length: chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(stagingPrefix, index)).catch(() => undefined),
      ),
    );
    throw error;
  } finally {
    staging.fill(0);
  }

  if (isManifest(previousManifest, key)) {
    const previousPrefix = previousManifest.chunkPrefix ?? key;
    if (previousPrefix !== stagingPrefix) {
      await Promise.all(Array.from({ length: previousManifest.chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(previousPrefix, index)).catch(() => undefined),
      ));
    }
  }

  return key;
}

/** Creates a Blob directly from verified chunk views, without a whole-file typed-array copy. */
export function createAttachmentObjectUrlFromChunks(
  chunks: readonly Uint8Array[],
  mimeType: string,
): string {
  const parts = chunks.map((chunk) => chunk as unknown as BlobPart);
  return URL.createObjectURL(new Blob(parts, { type: mimeType }));
}

export async function loadReceivedAttachment(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<{ name: string; mimeType: string; data: Uint8Array } | null> {
  if (key.startsWith(LEGACY_ATTACHMENT_KEY_PREFIX)) {
    if (key.length > LEGACY_ATTACHMENT_KEY_PREFIX.length + 128) return null;
    const record = await store.loadSetting<StoredAttachmentV1>(key);
    if (!record || record.version !== 1 || typeof record.name !== 'string' || record.name.length > 255 ||
        typeof record.mimeType !== 'string' || record.mimeType.length > 127 || !Number.isSafeInteger(record.size) ||
        record.size < 0 || record.size > MAX_ATTACHMENT_BYTES || typeof record.base64 !== 'string' ||
        record.base64.length > Math.ceil(record.size / 3) * 4) {
      return null;
    }
    const data = fromBase64(record.base64);
    if (data.byteLength !== record.size) throw new Error('Stored attachment size mismatch');
    return { name: record.name, mimeType: record.mimeType, data };
  }

  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) {
    return null;
  }

  const manifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  if (!isManifest(manifest, key)) return null;

  const data = new Uint8Array(manifest.size);
  for (let index = 0; index < manifest.chunkCount; index += 1) {
    const chunkRecord = await store.loadSetting<{
      version: number;
      index: number;
      byteLength: number;
      base64: string;
    }>(chunkStorageKey(manifest.chunkPrefix ?? key, index));
    const expectedLength = Math.min(CHUNK_BYTES, manifest.size - index * CHUNK_BYTES);
    if (!chunkRecord || chunkRecord.version !== 1 || chunkRecord.index !== index ||
        chunkRecord.byteLength !== expectedLength || typeof chunkRecord.base64 !== 'string' ||
        chunkRecord.base64.length > Math.ceil(expectedLength / 3) * 4) {
      throw new Error('Stored attachment chunk is missing or invalid');
    }
    const chunk = fromBase64(chunkRecord.base64);
    if (chunk.byteLength !== expectedLength) throw new Error('Stored attachment chunk size mismatch');
    data.set(chunk, index * CHUNK_BYTES);
  }

  return { name: manifest.name, mimeType: manifest.mimeType, data };
}


/**
 * Rehydrates an attachment into a Blob URL one stored chunk at a time.
 * Unlike loadReceivedAttachment, this does not allocate a contiguous
 * file-sized Uint8Array while reopening a chat.
 */
export async function createReceivedAttachmentObjectUrl(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<{ name: string; mimeType: string; url: string } | null> {
  if (key.startsWith(LEGACY_ATTACHMENT_KEY_PREFIX)) {
    const legacy = await loadReceivedAttachment(key, store);
    if (!legacy) return null;
    return {
      name: legacy.name,
      mimeType: legacy.mimeType,
      url: URL.createObjectURL(new Blob([legacy.data as unknown as BlobPart], { type: legacy.mimeType })),
    };
  }
  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) {
    return null;
  }

  const manifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  if (!isManifest(manifest, key)) return null;
  const parts: BlobPart[] = [];
  let actualSize = 0;
  for (let index = 0; index < manifest.chunkCount; index += 1) {
    const chunkRecord = await store.loadSetting<{
      version: number;
      index: number;
      byteLength: number;
      base64: string;
    }>(chunkStorageKey(manifest.chunkPrefix ?? key, index));
    const expectedLength = Math.min(CHUNK_BYTES, manifest.size - index * CHUNK_BYTES);
    if (!chunkRecord || chunkRecord.version !== 1 || chunkRecord.index !== index ||
        chunkRecord.byteLength !== expectedLength || typeof chunkRecord.base64 !== 'string' ||
        chunkRecord.base64.length > Math.ceil(expectedLength / 3) * 4) {
      throw new Error('Stored attachment chunk is missing or invalid');
    }
    const chunk = fromBase64(chunkRecord.base64);
    if (chunk.byteLength !== expectedLength) throw new Error('Stored attachment chunk size mismatch');
    parts.push(chunk as unknown as BlobPart);
    actualSize += chunk.byteLength;
  }
  if (actualSize !== manifest.size) throw new Error('Stored attachment size mismatch');

  const url = URL.createObjectURL(new Blob(parts, { type: manifest.mimeType }));
  parts.length = 0;
  return { name: manifest.name, mimeType: manifest.mimeType, url };
}

export async function deleteReceivedAttachment(
  key: string,
  store: EncryptedAttachmentStore = dbInstance,
): Promise<void> {
  if (key.startsWith(LEGACY_ATTACHMENT_KEY_PREFIX)) {
    if (key.length > LEGACY_ATTACHMENT_KEY_PREFIX.length + 128) return;
    await store.deleteSetting(key);
    return;
  }
  if (!key.startsWith(ATTACHMENT_KEY_PREFIX) || key.length > ATTACHMENT_KEY_PREFIX.length + 128) return;

  // Never turn a failed read into "no manifest": doing so would erase the
  // only record of how many chunks belong to this attachment and strand them.
  const manifest = await store.loadSetting<StoredAttachmentManifestV2>(key);
  if (manifest !== null) {
    if (!isManifest(manifest, key)) {
      throw new Error('Stored attachment manifest is invalid; refusing unsafe cleanup');
    }

    // Keep the manifest as a retry marker until every chunk has been removed.
    // allSettled lets independent deletes finish, while preserving the record
    // if any storage operation fails.
    const deletions = await Promise.allSettled(
      Array.from({ length: manifest.chunkCount }, (_, index) =>
        store.deleteSetting(chunkStorageKey(manifest.chunkPrefix ?? key, index)),
      ),
    );
    const failed = deletions.find((result) => result.status === 'rejected');
    if (failed?.status === 'rejected') {
      throw new Error(
        `One or more attachment chunks could not be deleted: ${String(failed.reason)}`,
      );
    }
  }

).test(chunkKey));
    const deletions = await Promise.allSettled(ownedChunks.map((chunkKey) => store.deleteSetting(chunkKey)));
    const failed = deletions.find((result) => result.status === 'rejected');
    if (failed?.status === 'rejected') {
      throw new Error(`One or more legacy attachment chunks could not be deleted: ${String(failed.reason)}`);
    }
  }

  // Missing manifest is an already-deleted attachment (or an incomplete
  // write whose rollback removed the marker); deleting it remains idempotent.
  await store.deleteSetting(key);
}

export function createAttachmentObjectUrl(
  data: Uint8Array,
  mimeType: string,
): string {
  // Blob copies the view's bytes internally; avoid an additional full-size
  // Uint8Array.slice() allocation for large attachments.
  return URL.createObjectURL(new Blob([data as unknown as BlobPart], { type: mimeType }));
}


const ORPHAN_STAGING_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const orphanChunkCleanupInFlight = new WeakMap<EncryptedAttachmentStore, Promise<number>>();

/**
 * Removes only old, unreferenced staging chunks. It deliberately does not
 * delete manifests: a manifest may still be referenced by an older transfer
 * record or backup that is not visible to this component.
 */
export async function cleanupOrphanedAttachmentChunks(
  store: EncryptedAttachmentStore = dbInstance,
  now = Date.now(),
  retentionMs = ORPHAN_STAGING_RETENTION_MS,
): Promise<number> {
  if (!store.listSettingRecords) return 0;
  const inFlight = orphanChunkCleanupInFlight.get(store);
  if (inFlight) return inFlight;

  const cleanup = (async () => {
    if (!Number.isFinite(now) || !Number.isFinite(retentionMs) || retentionMs < 0) {
      throw new Error('Invalid orphan attachment cleanup age');
    }
    const records = await store.listSettingRecords(ATTACHMENT_KEY_PREFIX);
    const namespaces = new Map<string, { ownerKey: string; keys: string[]; newestUpdatedAt: number }>();

    for (const record of records) {
      const match = /^(received_attachment_v2:.+):staging:([a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}):chunk:(\d+)$/.exec(record.key);
      if (!match || !Number.isFinite(record.updatedAt) || record.updatedAt <= 0) continue;
      const ownerKey = match[1];
      const stagingPrefix = `${ownerKey}:staging:${match[2]}`;
      const current = namespaces.get(stagingPrefix);
      if (current) {
        current.keys.push(record.key);
        current.newestUpdatedAt = Math.max(current.newestUpdatedAt, record.updatedAt);
      } else {
        namespaces.set(stagingPrefix, {
          ownerKey,
          keys: [record.key],
          newestUpdatedAt: record.updatedAt,
        });
      }
    }

    let deletedCount = 0;
    for (const [stagingPrefix, namespace] of namespaces) {
      // If any chunk is recent, treat the whole namespace as active.
      if (namespace.newestUpdatedAt > now - retentionMs) continue;

      let manifest: StoredAttachmentManifestV2 | null;
      try {
        manifest = await store.loadSetting<StoredAttachmentManifestV2>(namespace.ownerKey);
      } catch (error) {
        console.warn('Skipping orphan attachment namespace after manifest read failure:', stagingPrefix, error);
        continue;
      }
      if (manifest !== null) {
        // A corrupt or unsupported manifest is not evidence that the chunks
        // are orphaned. Fail closed and leave the namespace for diagnostics.
        if (!isManifest(manifest, namespace.ownerKey)) continue;
        if ((manifest.chunkPrefix ?? namespace.ownerKey) === stagingPrefix) continue;
      }

      const results = await Promise.allSettled(namespace.keys.map((key) => store.deleteSetting(key)));
      deletedCount += results.filter((result) => result.status === 'fulfilled').length;
    }
    return deletedCount;
  })();

  orphanChunkCleanupInFlight.set(store, cleanup);
  try {
    return await cleanup;
  } finally {
    if (orphanChunkCleanupInFlight.get(store) === cleanup) {
      orphanChunkCleanupInFlight.delete(store);
    }
  }
}
