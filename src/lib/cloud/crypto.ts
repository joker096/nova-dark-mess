/**
 * Cloud Media Crypto Utilities
 * Zero-knowledge encryption for premium channel media
 */

// Use Web Crypto API in browser, Node crypto on server
const subtle = globalThis.crypto?.subtle;
const getRandomValues = (arr: Uint8Array) => globalThis.crypto?.getRandomValues(arr);

// Re-export Web Crypto types for consumers
export type CryptoKey = globalThis.CryptoKey;
export type CryptoKeyPair = globalThis.CryptoKeyPair;

export const CRYPTO_CONFIG = {
  AES_ALGORITHM: 'AES-GCM',
  AES_KEY_LENGTH: 256,
  RSA_ALGORITHM: 'RSA-OAEP',
  RSA_HASH: 'SHA-256',
  RSA_KEY_LENGTH: 2048,
  ECDH_CURVE: 'P-256',
  KEY_DERIVATION_ITERATIONS: 100000,
  SALT_LENGTH: 32,
  NONCE_LENGTH: 12,
  TAG_LENGTH: 16,
} as const;

export interface EncryptedData {
  ciphertext: Uint8Array;
  nonce: Uint8Array;
  tag: Uint8Array;
}

export interface WrappedKey {
  wrappedKey: Uint8Array;
  algorithm: string;
  keyId: string;
}

export interface EncryptedMedia {
  data: EncryptedData;
  fileKey: WrappedKey;
  cloudRef: CloudFileReference;
  thumbnail?: EncryptedMedia;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  createdAt: number;
}

export interface CloudFileReference {
  provider: CloudProvider;
  fileId: string;
  etag: string;
  size: number;
  mimeType: string;
  folderId?: string;
  uploadedAt: number;
}

export type CloudProvider = 'google' | 'onedrive' | 'dropbox' | 'webdav' | 's3';

export interface StoredUserKeys {
  identityKey: {
    publicKey: string; // base64url SPKI
    privateKey: string; // base64url PKCS8
  };
  keyEncryptionKey: string; // base64url raw AES key
  cloudProviderKeys: Record<CloudProvider, string>; // base64url raw AES keys
  channelKeys: Record<string, StoredChannelKeys>;
  version: number;
  createdAt: number;
}

export interface StoredChannelKeys {
  channelId: string;
  encryptionKey: string; // base64url raw AES key
  signingKey: {
    publicKey: string; // base64url SPKI
    privateKey: string; // base64url PKCS8
  };
  createdAt: number;
  version: number;
}

export interface ChannelEncryptionKeys {
  channelId: string;
  encryptionKey: CryptoKey;
  signingKey: CryptoKeyPair;
  createdAt: number;
  version: number;
}

export interface UserEncryptionKeys {
  identityKey: CryptoKeyPair;
  keyEncryptionKey: CryptoKey;
  cloudProviderKeys: Map<CloudProvider, CryptoKey>;
  channelKeys: Map<string, ChannelEncryptionKeys>;
  createdAt: number;
  version: number;
}

// Sync types
export interface SyncState {
  channelId: string;
  provider: CloudProvider;
  lastSyncAt: number;
  cursor?: string;
  lastFileId?: string;
  pendingUploads: PendingUpload[];
  pendingDeletes: string[];
  lastError?: string;
  lastErrorAt?: number;
}

export interface PendingUpload {
  localId: string;
  cloudFileId?: string;
  fileKey: string; // base64url wrapped key
  fileSize: number;
  mimeType: string;
  path: string;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'failed';
  error?: string;
  retries: number;
}

export interface CloudTokens {
  provider: CloudProvider;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scope: string;
  accountId: string;
  accountEmail: string;
}

export interface SyncProgress {
  phase: 'initializing' | 'listing' | 'uploading' | 'downloading' | 'completed' | 'error';
  totalFiles: number;
  completedFiles: number;
  currentFile?: string;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
  speed?: number; // bytes/sec
  eta?: number; // seconds
}

export interface SyncResult {
  success: boolean;
  uploaded: number;
  downloaded: number;
  deleted: number;
  errors: SyncError[];
  duration: number;
  bytesTransferred: number;
}

export interface SyncError {
  fileId: string;
  error: string;
  recoverable: boolean;
  timestamp: number;
}

export interface QuotaInfo {
  used: number;
  total: number;
  available: number;
  percentage: number;
  warning: boolean;
  critical: boolean;
}

export interface ConflictResolution {
  strategy: 'local' | 'remote' | 'newer' | 'manual';
  localVersion?: any;
  remoteVersion?: any;
  resolvedVersion?: any;
}

/**
 * Generate cryptographically secure random bytes
 */
export function generateRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  getRandomValues(bytes);
  return bytes;
}

/**
 * Generate random string (base64url encoded)
 */
export function generateRandomString(length: number = 32): string {
  const bytes = generateRandomBytes(length);
  return base64urlEncode(bytes);
}

/**
 * Base64URL encode (no padding, URL-safe)
 */
export function base64urlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Base64URL decode
 */
export function base64urlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = str.length % 4;
  if (pad) str += '='.repeat(4 - pad);
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Convert ArrayBuffer to base64url string
 */
export function arrayBufferToBase64url(buffer: ArrayBuffer): string {
  return base64urlEncode(new Uint8Array(buffer));
}

/**
 * Convert base64url string to ArrayBuffer
 */
export function base64urlToArrayBuffer(str: string): ArrayBuffer {
  const decoded = base64urlDecode(str);
  return decoded.buffer instanceof ArrayBuffer ? decoded.buffer : new ArrayBuffer(decoded.buffer.byteLength);
}

/**
 * Generate AES-256-GCM key (non-extractable for RAM-only security)
 */
export async function generateAESKey(): Promise<CryptoKey> {
  return subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Generate RSA-OAEP key pair for key wrapping (private key non-extractable)
 */
export async function generateRSAKeyPair(): Promise<CryptoKeyPair> {
  return subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([0x01, 0x00, 0x01]),
      hash: 'SHA-256',
    },
    false,
    ['wrapKey', 'unwrapKey']
  );
}

/**
 * Generate ECDH key pair for key agreement (private key non-extractable)
 */
export async function generateECDHKeyPair(): Promise<CryptoKeyPair> {
  return subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveKey', 'deriveBits']
  );
}

/**
 * Generate Ed25519 key pair for signing (private key non-extractable)
 */
export async function generateEd25519KeyPair(): Promise<CryptoKeyPair> {
  return subtle.generateKey(
    { name: 'Ed25519' },
    false,
    ['sign', 'verify']
  ) as Promise<CryptoKeyPair>;
}

/**
 * Derive key from password using PBKDF2
 */
export async function deriveKeyFromPassword(
  password: string,
  salt: Uint8Array,
  iterations: number = CRYPTO_CONFIG.KEY_DERIVATION_ITERATIONS
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt data with AES-256-GCM
 */
export async function encryptAESGCM(
  data: Uint8Array,
  key: CryptoKey,
  additionalData?: Uint8Array
): Promise<EncryptedData> {
  const iv = generateRandomBytes(CRYPTO_CONFIG.NONCE_LENGTH);
  const ciphertext = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: additionalData as BufferSource | undefined },
    key,
    data as BufferSource
  );

  const ciphertextArray = new Uint8Array(ciphertext);
  const tagLength = CRYPTO_CONFIG.TAG_LENGTH * 8;
  const tag = ciphertextArray.slice(-tagLength / 8);
  const ciphertextOnly = ciphertextArray.slice(0, -tagLength / 8);

  return {
    ciphertext: ciphertextOnly,
    nonce: iv,
    tag,
  };
}

/**
 * Decrypt data with AES-256-GCM
 */
export async function decryptAESGCM(
  encryptedData: EncryptedData,
  key: CryptoKey,
  additionalData?: Uint8Array
): Promise<Uint8Array> {
  const combined = new Uint8Array(
    encryptedData.ciphertext.length + encryptedData.tag.length
  );
  combined.set(encryptedData.ciphertext);
  combined.set(encryptedData.tag, encryptedData.ciphertext.length);

  return new Uint8Array(
    await subtle.decrypt(
      { name: 'AES-GCM', iv: encryptedData.nonce as BufferSource, additionalData: additionalData as BufferSource | undefined },
      key,
      combined as BufferSource
    )
  );
}

/**
 * Wrap key with RSA-OAEP (for key escrow/sharing)
 */
export async function wrapKeyRSA(
  key: CryptoKey,
  publicKey: CryptoKey
): Promise<Uint8Array> {
  const wrapped = await subtle.wrapKey('raw', key, publicKey, 'RSA-OAEP');
  return new Uint8Array(wrapped);
}

/**
 * Unwrap key with RSA-OAEP
 */
export async function unwrapKeyRSA(
  wrappedKey: Uint8Array,
  privateKey: CryptoKey,
  algorithm: { name: string; length: number } = { name: 'AES-GCM', length: 256 }
): Promise<CryptoKey> {
  return subtle.unwrapKey(
    'raw',
    wrappedKey as BufferSource,
    privateKey,
    { name: 'RSA-OAEP' },
    algorithm,
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Wrap key with another AES key (for key hierarchy)
 */
export async function wrapKeyAES(
  key: CryptoKey,
  wrappingKey: CryptoKey
): Promise<EncryptedData> {
  const rawKey = await subtle.exportKey('raw', key);
  return encryptAESGCM(new Uint8Array(rawKey), wrappingKey);
}

/**
 * Unwrap key with AES key
 */
export async function unwrapKeyAES(
  encryptedData: EncryptedData,
  wrappingKey: CryptoKey,
  algorithm: { name: string; length: number } = { name: 'AES-GCM', length: 256 }
): Promise<CryptoKey> {
  const rawKey = await decryptAESGCM(encryptedData, wrappingKey);
  return subtle.importKey('raw', rawKey as BufferSource, algorithm, true, ['encrypt', 'decrypt']);
}

/**
 * Derive key from another key using HKDF
 */
export async function deriveKeyHKDF(
  baseKey: CryptoKey,
  info: Uint8Array,
  salt: Uint8Array,
  length: number = 256
): Promise<CryptoKey> {
  return subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: salt as BufferSource,
      info: info as BufferSource,
    },
    baseKey,
    { name: 'AES-GCM', length },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Sign data with Ed25519
 */
export async function signData(data: Uint8Array, privateKey: CryptoKey): Promise<Uint8Array> {
  const signature = await subtle.sign('Ed25519', privateKey, data as BufferSource);
  return new Uint8Array(signature);
}

/**
 * Verify Ed25519 signature
 */
export async function verifySignature(
  data: Uint8Array,
  signature: Uint8Array,
  publicKey: CryptoKey
): Promise<boolean> {
  return subtle.verify('Ed25519', publicKey, signature as BufferSource, data as BufferSource);
}

/**
 * Hash data with SHA-256
 */
export async function hashSHA256(data: Uint8Array): Promise<Uint8Array> {
  const hash = await subtle.digest('SHA-256', data as BufferSource);
  return new Uint8Array(hash);
}

/**
 * Export CryptoKey to raw bytes (for storage)
 */
export async function exportKey(key: CryptoKey): Promise<Uint8Array> {
  const raw = await subtle.exportKey('raw', key);
  return new Uint8Array(raw);
}

/**
 * Export public key to SPKI format
 */
export async function exportPublicKey(key: CryptoKey): Promise<Uint8Array> {
  const spki = await subtle.exportKey('spki', key);
  return new Uint8Array(spki);
}

/**
 * Export private key to PKCS8 format
 */
export async function exportPrivateKey(key: CryptoKey): Promise<Uint8Array> {
  const pkcs8 = await subtle.exportKey('pkcs8', key);
  return new Uint8Array(pkcs8);
}

/**
 * Import public key from SPKI
 */
export async function importPublicKey(
  spki: Uint8Array,
  algorithm: { name: string; hash?: string } = { name: 'RSA-OAEP', hash: 'SHA-256' }
): Promise<CryptoKey> {
  return subtle.importKey('spki', spki as BufferSource, algorithm, true, []);
}

/**
 * Import private key from PKCS8
 */
export async function importPrivateKey(
  pkcs8: Uint8Array,
  algorithm: { name: string; hash?: string } = { name: 'RSA-OAEP', hash: 'SHA-256' }
): Promise<CryptoKey> {
  return subtle.importKey('pkcs8', pkcs8 as BufferSource, algorithm, true, []);
}

/**
 * Import raw AES key
 */
export async function importAESKey(rawKey: Uint8Array): Promise<CryptoKey> {
  return subtle.importKey('raw', rawKey as BufferSource, 'AES-GCM', true, ['encrypt', 'decrypt']);
}

/**
 * Generate channel encryption keys
 */
export async function generateChannelKeys(channelId: string): Promise<ChannelEncryptionKeys> {
  const [encryptionKey, signingKeyPair] = await Promise.all([
    generateAESKey(),
    generateEd25519KeyPair(),
  ]);

  return {
    channelId,
    encryptionKey,
    signingKey: signingKeyPair,
    createdAt: Date.now(),
    version: 1,
  };
}

/**
 * Generate user encryption keys
 */
export async function generateUserKeys(): Promise<UserEncryptionKeys> {
  const [identityKey, keyEncryptionKey] = await Promise.all([
    generateEd25519KeyPair(),
    generateAESKey(),
  ]);

  return {
    identityKey,
    keyEncryptionKey,
    cloudProviderKeys: new Map(),
    channelKeys: new Map(),
    createdAt: Date.now(),
    version: 1,
  };
}

/**
 * Encrypt file for cloud storage
 */
export async function encryptFileForCloud(
  fileData: Uint8Array,
  fileKey: CryptoKey,
  additionalData?: Uint8Array
): Promise<EncryptedData> {
  return encryptAESGCM(fileData, fileKey, additionalData);
}

/**
 * Decrypt file from cloud storage
 */
export async function decryptFileFromCloud(
  encryptedData: EncryptedData,
  fileKey: CryptoKey,
  additionalData?: Uint8Array
): Promise<Uint8Array> {
  return decryptAESGCM(encryptedData, fileKey, additionalData);
}

/**
 * Create file key and wrap it with channel key
 */
export async function createWrappedFileKey(
  channelKey: CryptoKey
): Promise<{ fileKey: CryptoKey; wrappedKey: EncryptedData }> {
  const fileKey = await generateAESKey();
  const wrappedKey = await wrapKeyAES(fileKey, channelKey);
  return { fileKey, wrappedKey };
}

/**
 * Unwrap file key with channel key
 */
export async function unwrapFileKey(
  wrappedKey: EncryptedData,
  channelKey: CryptoKey
): Promise<CryptoKey> {
  return unwrapKeyAES(wrappedKey, channelKey);
}

/**
 * Create thumbnail from image/video (placeholder - implement with canvas/OffscreenCanvas)
 */
export async function createThumbnail(
  _file: File | Uint8Array,
  _maxDimension: number = 256
): Promise<Uint8Array> {
  // Implementation would use canvas/OffscreenCanvas
  // For now, return empty - implement based on file type
  return new Uint8Array();
}

/**
 * Securely delete key material from memory
 */
export function secureDelete(buffer: Uint8Array): void {
  if (buffer && buffer.fill) {
    buffer.fill(0);
  }
}

/**
 * Constant-time comparison to prevent timing attacks
 */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return result === 0;
}