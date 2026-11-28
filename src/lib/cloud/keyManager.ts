/**
 * Cloud Media Key Manager
 * Secure key storage and management for cloud media encryption
 */

import { 
  ChannelEncryptionKeys, 
  UserEncryptionKeys, 
  CloudProvider,
  EncryptedData,
  CryptoKey,
  CryptoKeyPair,
  exportKey,
  exportPrivateKey,
  exportPublicKey,
  importPrivateKey,
  importPublicKey,
  importAESKey,
  generateUserKeys,
  generateChannelKeys,
  wrapKeyAES,
  unwrapKeyAES,
  exportKey as exportCryptoKey,
  importAESKey as importAESKeyUtil,
  exportKey as exportCryptoKeyUtil,
  exportPrivateKey as exportPrivateKeyUtil,
  exportPublicKey as exportPublicKeyUtil,
  importPrivateKey as importPrivateKeyUtil,
  importPublicKey as importPublicKeyUtil,
} from './crypto';

import { createKeychain, getKeychain } from '../storage/keychain';

const KEYCHAIN_SERVICE = 'nova-cloud-media';
const KEY_PREFIX = 'cloud-media-';

// Storage keys
const STORAGE_KEYS = {
  USER_KEYS: `${KEY_PREFIX}user-keys`,
  CHANNEL_KEYS: `${KEY_PREFIX}channel-keys`,
  CLOUD_TOKENS: `${KEY_PREFIX}cloud-tokens`,
  SYNC_STATE: `${KEY_PREFIX}sync-state`,
} as const;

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

export interface CloudTokens {
  provider: CloudProvider;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scope: string;
  accountId: string;
  accountEmail: string;
}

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

const keychain = getKeychain();

/**
 * Encrypt data with user's key encryption key before storage
 */
async function encryptForStorage(data: Uint8Array, kek: CryptoKey): Promise<string> {
  const { encryptAESGCM, generateRandomBytes } = await import('./crypto');
  const nonce = generateRandomBytes(12);
  const encrypted = await encryptAESGCM(data, kek);
  const combined = new Uint8Array(encrypted.nonce.length + encrypted.ciphertext.length + encrypted.tag.length);
  combined.set(encrypted.nonce);
  combined.set(encrypted.ciphertext, encrypted.nonce.length);
  combined.set(encrypted.tag, encrypted.nonce.length + encrypted.ciphertext.length);
  return btoa(String.fromCharCode(...combined));
}

async function decryptFromStorage(encoded: string, kek: CryptoKey): Promise<Uint8Array> {
  const { decryptAESGCM } = await import('./crypto');
  const combined = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const nonce = combined.slice(0, 12);
  const tag = combined.slice(-16);
  const ciphertext = combined.slice(12, -16);
  return decryptAESGCM({ ciphertext, nonce, tag }, kek);
}

/**
 * Get or create user's key encryption key (KEK)
 */
export async function getUserKEK(): Promise<CryptoKey> {
  const { importAESKey, generateRandomBytes } = await import('./crypto');
  
  let kek = await keychain.getItem('cloud-media-kek');
  if (!kek) {
    const rawKey = generateRandomBytes(32);
    kek = await importAESKey(rawKey);
    await keychain.setItem('cloud-media-kek', await exportKey(kek));
  }
  return kek;
}

/**
 * Get or create user's identity keys
 */
export async function getUserIdentityKeys(): Promise<CryptoKeyPair> {
  let keys = await keychain.getItem('cloud-media-identity');
  if (!keys) {
    const { generateEd25519KeyPair, exportPrivateKey, exportPublicKey } = await import('./crypto');
    const keyPair = await generateEd25519KeyPair();
    const privateKey = await exportPrivateKey(keyPair.privateKey);
    const publicKey = await exportPublicKey(keyPair.publicKey);
    await keychain.setItem('cloud-media-identity', JSON.stringify({
      privateKey: btoa(String.fromCharCode(...privateKey)),
      publicKey: btoa(String.fromCharCode(...publicKey)),
    }));
    return keyPair;
  }
  
  const { importPrivateKey, importPublicKey } = await import('./crypto');
  const privateKey = await importPrivateKey(Uint8Array.from(atob(keys.privateKey), c => c.charCodeAt(0)));
  const publicKey = await importPublicKey(Uint8Array.from(atob(keys.publicKey), c => c.charCodeAt(0)));
  return { privateKey, publicKey };
}

/**
 * Save user encryption keys
 */
export async function saveUserKeys(keys: UserEncryptionKeys): Promise<void> {
  const kek = await getUserKEK();
  const { exportKey, exportPrivateKey, exportPublicKey } = await import('./crypto');
  
  const stored: StoredUserKeys = {
    identityKey: {
      publicKey: btoa(String.fromCharCode(...await exportPublicKey(keys.identityKey.publicKey))),
      privateKey: btoa(String.fromCharCode(...await exportPrivateKey(keys.identityKey.privateKey))),
    },
    keyEncryptionKey: btoa(String.fromCharCode(...await exportKey(keys.keyEncryptionKey))),
    cloudProviderKeys: {},
    channelKeys: {},
    version: keys.version,
    createdAt: keys.createdAt,
  };
  
  for (const [provider, key] of keys.cloudProviderKeys) {
    stored.cloudProviderKeys[provider] = btoa(String.fromCharCode(...await exportKey(key)));
  }
  
  for (const [channelId, channelKeys] of keys.channelKeys) {
    const { exportKey: exportKeyUtil, exportPrivateKey: exportPrivateKeyUtil, exportPublicKey: exportPublicKeyUtil } = await import('./crypto');
    stored.channelKeys[channelId] = {
      channelId: channelKeys.channelId,
      encryptionKey: btoa(String.fromCharCode(...await exportKeyUtil(channelKeys.encryptionKey))),
      signingKey: {
        publicKey: btoa(String.fromCharCode(...await exportPublicKeyUtil(channelKeys.signingKey.publicKey))),
        privateKey: btoa(String.fromCharCode(...await exportPrivateKeyUtil(channelKeys.signingKey.privateKey))),
      },
      createdAt: channelKeys.createdAt,
      version: channelKeys.version,
    };
  }
  
  await keychain.setItem(STORAGE_KEYS.USER_KEYS, btoa(JSON.stringify(stored)));
}

/**
 * Load user encryption keys
 */
export async function loadUserKeys(): Promise<UserEncryptionKeys | null> {
  const stored = await keychain.getItem(STORAGE_KEYS.USER_KEYS);
  if (!stored) return null;
  
  const { importAESKey, importPrivateKey, importPublicKey } = await import('./crypto');
  
  const storedData = JSON.parse(atob(stored)) as StoredUserKeys;
  
  const identityKey = {
    privateKey: await importPrivateKey(Uint8Array.from(atob(storedData.identityKey.privateKey), c => c.charCodeAt(0))),
    publicKey: await importPublicKey(Uint8Array.from(atob(storedData.identityKey.publicKey), c => c.charCodeAt(0))),
  };
  
  const keyEncryptionKey = await importAESKey(Uint8Array.from(atob(storedData.keyEncryptionKey), c => c.charCodeAt(0)));
  
  const cloudProviderKeys = new Map<CloudProvider, CryptoKey>();
  for (const [provider, keyStr] of Object.entries(storedData.cloudProviderKeys)) {
    cloudProviderKeys.set(provider as CloudProvider, await importAESKey(Uint8Array.from(atob(keyStr), c => c.charCodeAt(0))));
  }
  
  const channelKeys = new Map<string, ChannelEncryptionKeys>();
  for (const [channelId, channelData] of Object.entries(storedData.channelKeys)) {
    channelKeys.set(channelId, {
      channelId: channelData.channelId,
      encryptionKey: await importAESKey(Uint8Array.from(atob(channelData.encryptionKey), c => c.charCodeAt(0))),
      signingKey: {
        privateKey: await importPrivateKey(Uint8Array.from(atob(channelData.signingKey.privateKey), c => c.charCodeAt(0))),
        publicKey: await importPublicKey(Uint8Array.from(atob(channelData.signingKey.publicKey), c => c.charCodeAt(0))),
      },
      createdAt: channelData.createdAt,
      version: channelData.version,
    });
  }
  
  return {
    identityKey,
    keyEncryptionKey,
    cloudProviderKeys,
    channelKeys,
    version: storedData.version,
    createdAt: storedData.createdAt,
  };
}

/**
 * Save channel keys
 */
export async function saveChannelKeys(channelKeys: ChannelEncryptionKeys): Promise<void> {
  const userKeys = await loadUserKeys();
  if (!userKeys) throw new Error('User keys not found');
  
  userKeys.channelKeys.set(channelKeys.channelId, channelKeys);
  await saveUserKeys(userKeys);
}

/**
 * Get channel keys
 */
export async function getChannelKeys(channelId: string): Promise<ChannelEncryptionKeys | null> {
  const userKeys = await loadUserKeys();
  if (!userKeys) return null;
  return userKeys.channelKeys.get(channelId) || null;
}

/**
 * Save cloud provider tokens
 */
export async function saveCloudTokens(tokens: CloudTokens): Promise<void> {
  const kek = await getUserKEK();
  const tokensData = btoa(JSON.stringify(tokens));
  const encrypted = await encryptForStorage(new TextEncoder().encode(tokensData), kek);
  await keychain.setItem(`${STORAGE_KEYS.CLOUD_TOKENS}-${tokens.provider}`, encrypted);
}

/**
 * Load cloud provider tokens
 */
export async function loadCloudTokens(provider: CloudProvider): Promise<CloudTokens | null> {
  const encrypted = await keychain.getItem(`${STORAGE_KEYS.CLOUD_TOKENS}-${provider}`);
  if (!encrypted) return null;
  
  const kek = await getUserKEK();
  const decrypted = await decryptFromStorage(encrypted, kek);
  return JSON.parse(new TextDecoder().decode(decrypted));
}

/**
 * Delete cloud provider tokens
 */
export async function deleteCloudTokens(provider: CloudProvider): Promise<void> {
  await keychain.removeItem(`${STORAGE_KEYS.CLOUD_TOKENS}-${provider}`);
}

/**
 * Save sync state
 */
export async function saveSyncState(state: SyncState): Promise<void> {
  const key = `${STORAGE_KEYS.SYNC_STATE}-${state.channelId}-${state.provider}`;
  await keychain.setItem(key, JSON.stringify(state));
}

/**
 * Load sync state
 */
export async function loadSyncState(channelId: string, provider: CloudProvider): Promise<SyncState | null> {
  const key = `${STORAGE_KEYS.SYNC_STATE}-${channelId}-${provider}`;
  const data = await keychain.getItem(key);
  return data ? JSON.parse(data) : null;
}

/**
 * Save pending upload
 */
export async function savePendingUpload(upload: PendingUpload): Promise<void> {
  const state = await loadSyncState(upload.localId.split('-')[0], 'google') || { channelId: upload.localId.split('-')[0], provider: 'google', lastSyncAt: 0, pendingUploads: [], pendingDeletes: [] };
  const idx = state.pendingUploads.findIndex(u => u.localId === upload.localId);
  if (idx >= 0) state.pendingUploads[idx] = upload;
  else state.pendingUploads.push(upload);
  await saveSyncState(state);
}

/**
 * Remove pending upload
 */
export async function removePendingUpload(channelId: string, provider: CloudProvider, localId: string): Promise<void> {
  const state = await loadSyncState(channelId, provider);
  if (!state) return;
  state.pendingUploads = state.pendingUploads.filter(u => u.localId !== localId);
  await saveSyncState(state);
}

/**
 * Clear all cloud media data (for logout/reset)
 */
export async function clearAllCloudData(): Promise<void> {
  await keychain.removeItem(STORAGE_KEYS.USER_KEYS);
  await keychain.removeItem(STORAGE_KEYS.CHANNEL_KEYS);
  
  // Remove all cloud tokens
  for (const provider of ['google', 'onedrive', 'dropbox', 'webdav', 's3'] as CloudProvider[]) {
    await keychain.removeItem(`${STORAGE_KEYS.CLOUD_TOKENS}-${provider}`);
  }
  
  // Remove sync states (would need to track keys - simplified)
  // In production, maintain a registry of sync state keys
}

/**
 * Initialize cloud media subsystem
 */
export async function initializeCloudMedia(): Promise<void> {
  // Ensure keychain is initialized
  await keychain.ready();
  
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
export async function getAllCloudTokens(): Promise<CloudTokens[]> {
  const tokens: CloudTokens[] = [];
  for (const provider of ['google', 'onedrive', 'dropbox', 'webdav', 's3'] as CloudProvider[]) {
    const tokens_data = await loadCloudTokens(provider);
    if (tokens_data) tokens.push(tokens_data);
  }
  return tokens;
}