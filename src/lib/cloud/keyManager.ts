/**
 * Cloud Media Key Manager
 * Secure key storage and management for cloud media encryption
 */

import {
  CloudProvider,
  CryptoKey,
  CryptoKeyPair,
  base64urlEncode,
  base64urlDecode,
  importAESKey,
  importPrivateKey,
  importPublicKey,
  generateChannelKeys,
  type PendingUpload,
  type SyncState as CryptoSyncState,
} from './crypto';

import { createKeychain } from '../storage/keychain';

export interface StoredUserKeys {
  identityKey: {
    publicKey: string; // base64url SPKI
    privateKey: string; // base64url PKCS8
  };
  keyEncryptionKey: string; // base64url raw AES key
  cloudProviderKeys: Record<CloudProvider, string>; // base64url raw AES keys
  channelKeys: Record<string, any>; // StoredChannelKeys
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

const keychain = createKeychain();

/**
 * Encrypt data with user's key encryption key before storage
 */
export async function encryptForStorage(data: Uint8Array, kek: CryptoKey): Promise<string> {
  const encrypted = await (await import('./crypto')).encryptAESGCM(data, kek);
  const combined = new Uint8Array(encrypted.nonce.length + encrypted.ciphertext.length + encrypted.tag.length);
  combined.set(encrypted.nonce);
  combined.set(encrypted.ciphertext, encrypted.nonce.length);
  combined.set(encrypted.tag, encrypted.nonce.length + encrypted.ciphertext.length);
  return base64urlEncode(combined);
}

async function decryptFromStorage(encoded: string, kek: CryptoKey): Promise<Uint8Array> {
  const { decryptAESGCM } = await import('./crypto');
  const combined = base64urlDecode(encoded);
  const nonce = combined.slice(0, 12);
  const tag = combined.slice(-16);
  const ciphertext = combined.slice(12, -16);
  return decryptAESGCM({ ciphertext, nonce, tag }, kek, undefined);
}

/**
 * Get or create user's key encryption key (KEK)
 */
export async function getUserKEK(): Promise<CryptoKey> {
  const kekStr = await keychain.get('cloud-media', 'kek');
  if (!kekStr) {
    const rawKey = crypto.getRandomValues(new Uint8Array(32));
    const kek = await (await import('./crypto')).importAESKey(rawKey);
    const exportedKey = await crypto.subtle.exportKey('raw', kek);
    await keychain.set('cloud-media', 'kek', base64urlEncode(new Uint8Array(exportedKey)));
  }
  const kekStr2 = await keychain.get('cloud-media', 'kek');
  if (!kekStr2) throw new Error('Cloud media key encryption key is unavailable');
  return importAESKey(base64urlDecode(kekStr2));
}

/**
 * Get or create user's identity keys
 */
export async function getUserIdentityKeys(): Promise<CryptoKeyPair> {
  let keysStr = await keychain.get('cloud-media', 'identity');
  if (!keysStr) {
    const keyPair = await (await import('./crypto')).generateEd25519KeyPair();
    await keychain.set('cloud-media', 'identity', JSON.stringify({
      privateKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('pkcs8', keyPair.privateKey))),
      publicKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('spki', keyPair.publicKey))),
    }));
    return keyPair;
  }
  
  const keys = JSON.parse(keysStr) as { privateKey: string; publicKey: string };
  const privateKey = await importPrivateKey(base64urlDecode(keys.privateKey), { name: 'Ed25519' });
  const publicKey = await importPublicKey(base64urlDecode(keys.publicKey), { name: 'Ed25519' });
  return { privateKey, publicKey };
}

/**
 * Save user encryption keys
 */
export async function saveUserKeys(keys: any): Promise<void> {
  const stored: any = {
    identityKey: {
      publicKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('spki', keys.identityKey.publicKey))),
      privateKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('pkcs8', keys.identityKey.privateKey))),
    },
    keyEncryptionKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', keys.keyEncryptionKey))),
    cloudProviderKeys: {
      google: '',
      onedrive: '',
      dropbox: '',
      webdav: '',
      s3: '',
    },
    channelKeys: {},
    version: keys.version,
    createdAt: keys.createdAt,
  };
  
  for (const [provider, key] of keys.cloudProviderKeys ?? new Map()) {
    const rawKey = await crypto.subtle.exportKey('raw', key);
    stored.cloudProviderKeys[provider] = base64urlEncode(new Uint8Array(rawKey));
  }
  
  for (const [channelId, channelKeys] of keys.channelKeys ?? new Map()) {
    stored.channelKeys[channelId] = {
      channelId: channelKeys.channelId,
      encryptionKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', channelKeys.encryptionKey))),
      signingKey: {
        publicKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('spki', channelKeys.signingKey.publicKey))),
        privateKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('pkcs8', channelKeys.signingKey.privateKey))),
      },
      createdAt: channelKeys.createdAt,
      version: channelKeys.version,
    };
  }
  
  await keychain.set('cloud-media', 'user-keys', btoa(JSON.stringify(stored)));
}

/**
 * Load user encryption keys
 */
async function importStoredChannelKeys(stored: StoredChannelKeys) {
  const [encryptionKey, privateKey, publicKey] = await Promise.all([
    importAESKey(base64urlDecode(stored.encryptionKey)),
    importPrivateKey(base64urlDecode(stored.signingKey.privateKey), { name: 'Ed25519' }),
    importPublicKey(base64urlDecode(stored.signingKey.publicKey), { name: 'Ed25519' }),
  ]);
  return {
    channelId: stored.channelId,
    encryptionKey,
    signingKey: { privateKey, publicKey },
    createdAt: stored.createdAt,
    version: stored.version,
  };
}

async function exportChannelKeys(channelKeys: any): Promise<StoredChannelKeys> {
  const signingPrivate = await crypto.subtle.exportKey('pkcs8', channelKeys.signingKey.privateKey);
  const signingPublic = await crypto.subtle.exportKey('spki', channelKeys.signingKey.publicKey);
  return {
    channelId: channelKeys.channelId,
    encryptionKey: base64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', channelKeys.encryptionKey))),
    signingKey: {
      publicKey: base64urlEncode(new Uint8Array(signingPublic)),
      privateKey: base64urlEncode(new Uint8Array(signingPrivate)),
    },
    createdAt: channelKeys.createdAt,
    version: channelKeys.version,
  };
}

/**
 * Load user encryption keys
 */
export async function loadUserKeys(): Promise<any | null> {
  const stored = await keychain.get('cloud-media', 'user-keys');
  if (!stored) return null;

  const storedData = JSON.parse(atob(stored)) as StoredUserKeys;

  const [privateKey, publicKey, keyEncryptionKey] = await Promise.all([
    importPrivateKey(base64urlDecode(storedData.identityKey.privateKey), { name: 'Ed25519' }),
    importPublicKey(base64urlDecode(storedData.identityKey.publicKey), { name: 'Ed25519' }),
    importAESKey(base64urlDecode(storedData.keyEncryptionKey)),
  ]);

  const cloudProviderKeys = new Map<CloudProvider, CryptoKey>();
  for (const [provider, encoded] of Object.entries(storedData.cloudProviderKeys ?? {})) {
    if (encoded) cloudProviderKeys.set(provider as CloudProvider, await importAESKey(base64urlDecode(encoded)));
  }

  const channelKeys = new Map<string, any>();
  for (const [channelId, storedChannel] of Object.entries(storedData.channelKeys ?? {})) {
    channelKeys.set(channelId, await importStoredChannelKeys(storedChannel as StoredChannelKeys));
  }

  return {
    identityKey: { privateKey, publicKey },
    keyEncryptionKey,
    cloudProviderKeys,
    channelKeys,
    version: storedData.version ?? 1,
    createdAt: storedData.createdAt ?? Date.now(),
  };
}

/**
 * Save channel keys into the user key record.
 */
export async function saveChannelKeys(channelKeys: any): Promise<void> {
  const stored = await keychain.get('cloud-media', 'user-keys');
  if (!stored) return;
  const data = JSON.parse(atob(stored)) as StoredUserKeys;
  data.channelKeys = data.channelKeys ?? {};
  data.channelKeys[channelKeys.channelId] = await exportChannelKeys(channelKeys);
  await keychain.set('cloud-media', 'user-keys', btoa(JSON.stringify(data)));
}

/**
 * Get channel keys, creating and persisting them on first use.
 */
export async function getChannelKeys(channelId: string): Promise<any | null> {
  let userKeys = await loadUserKeys();
  if (!userKeys) {
    // First cloud-media use on this device: bootstrap the per-user key record.
    const identityKey = await (await import('./crypto')).generateEd25519KeyPair();
    const keyEncryptionKey = await (await import('./crypto')).importAESKey(
      crypto.getRandomValues(new Uint8Array(32)),
    );
    await saveUserKeys({
      identityKey,
      keyEncryptionKey,
      cloudProviderKeys: new Map(),
      channelKeys: new Map(),
      version: 1,
      createdAt: Date.now(),
    });
    userKeys = await loadUserKeys();
  }
  if (!userKeys) return null;
  const existing = userKeys.channelKeys.get(channelId);
  if (existing) return existing;
  const created = await generateChannelKeys(channelId);
  await saveChannelKeys(created);
  return created;
}

/**
 * Save cloud provider tokens
 */
export async function saveCloudTokens(tokens: any): Promise<void> {
  const kek = await (await import('./keyManager')).getUserKEK();
  const tokensData = btoa(JSON.stringify(tokens));
  const encrypted = await (await import('./keyManager')).encryptForStorage(new TextEncoder().encode(tokensData), kek);
  await keychain.set('cloud-media', `cloud-tokens-${tokens.provider}`, encrypted);
}

/**
 * Load cloud provider tokens
 */
export async function loadCloudTokens(provider: string): Promise<any | null> {
  const encrypted = await keychain.get('cloud-media', `cloud-tokens-${provider}`);
  if (!encrypted) return null;
  
  const kek = await getUserKEK();
  const decrypted = await decryptFromStorage(encrypted, kek);
  return JSON.parse(new TextDecoder().decode(decrypted));
}

/**
 * Delete cloud provider tokens
 */
export async function deleteCloudTokens(provider: string): Promise<void> {
  await keychain.remove('cloud-media', `cloud-tokens-${provider}`);
}

/**
 * Save sync state
 */
export async function saveSyncState(state: any): Promise<void> {
  const key = `sync-state-${state.channelId}-${state.provider}`;
  await keychain.set('cloud-media', key, JSON.stringify(state));
}

interface SyncState extends CryptoSyncState {
  // Local extension with any[] for pendingDeletes for backward compatibility
  pendingDeletes: any[];
}

/**
 * Load sync state
 */
export async function loadSyncState(channelId: string, provider: string): Promise<SyncState | null> {
  const key = `sync-state-${channelId}-${provider}`;
  const data = await keychain.get('cloud-media', key);
  return data ? JSON.parse(data) : null;
}

/**
 * Save pending upload
 */
export async function savePendingUpload(upload: PendingUpload): Promise<void> {
  const state = await loadSyncState(upload.localId.split('-')[0], 'google') || { channelId: upload.localId.split('-')[0], provider: 'google', lastSyncAt: 0, pendingUploads: [], pendingDeletes: [] };
  const idx = state.pendingUploads.findIndex((u: PendingUpload) => u.localId === upload.localId);
  if (idx >= 0) state.pendingUploads[idx] = upload;
  else state.pendingUploads.push(upload);
  await saveSyncState(state);
}

/**
 * Remove pending upload
 */
export async function removePendingUpload(channelId: string, provider: string, localId: string): Promise<void> {
  const state = await loadSyncState(channelId, provider);
  if (!state) return;
  state.pendingUploads = state.pendingUploads.filter((u: PendingUpload) => u.localId !== localId);
  await saveSyncState(state);
}

/**
 * Clear all cloud media data (for logout/reset)
 */
export async function clearAllCloudData(): Promise<void> {
  await keychain.remove('cloud-media', 'user-keys');
  await keychain.remove('cloud-media', 'channel-keys');
  
  // Remove all cloud tokens
  for (const provider of ['google', 'onedrive', 'dropbox', 'webdav', 's3']) {
    await keychain.remove('cloud-media', `cloud-tokens-${provider}`);
  }
  
  // Remove sync states (would need to track keys - simplified)
  // In production, maintain a registry of sync state keys
}

/**
 * Initialize cloud media subsystem
 */
export async function initializeCloudMedia(): Promise<void> {
  // Ensure user KEK exists
  await getUserKEK();
  
  // Ensure identity keys exist
  await getUserIdentityKeys();
}

/**
 * Check if cloud media is initialized
 */
export async function isCloudMediaInitialized(): Promise<boolean> {
  const keys = await loadUserKeys();
  return keys !== null;
}

/**
 * Get all cloud provider tokens
 */
export async function getAllCloudTokens(): Promise<any[]> {
  const tokens: any[] = [];
  for (const provider of ['google', 'onedrive', 'dropbox', 'webdav', 's3']) {
    const tokens_data = await loadCloudTokens(provider);
    if (tokens_data) tokens.push(tokens_data);
  }
  return tokens;
}