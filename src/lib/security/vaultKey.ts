/**
 * Vault key wrapping.
 *
 * The IndexedDB master key (`STORAGE_SECRET_KEY`) is encrypted with a wrapping
 * key derived from the user's PIN (Argon2id). Without a correct PIN the master
 * key cannot be recovered, so an attacker who obtains the encrypted IndexedDB
 * records or the keychain value still cannot read message history.
 *
 * The wrapped master key is stored under `WRAPPED_MASTER_KEY_KEY` in the same
 * keychain service as the raw master key. When no PIN is set the raw master key
 * remains usable (backwards compatibility); once a PIN exists the wrapped copy
 * is the authoritative source.
 */

import { createKeychain, KEYCHAIN_SERVICE } from '../storage/keychain';
import {
  DEFAULT_ARGON2ID_PARAMS,
  DEFAULT_KDF_PARAMS,
  deriveKeyFromPassphrase,
  type KdfParams,
} from '../storage/kdf';
import { encryptAESGCM, decryptAESGCM } from '../crypto/aes';

const WRAPPED_MASTER_KEY_KEY = 'nova_wrapped_master_key';
const WRAP_SALT_KEY = 'nova_wrap_salt';

/**
 * In-memory (RAM-only) cache for the unwrapped master key. Never persisted.
 *
 * One entry is enough — the vault is per-device and unlocked by one PIN — and
 * a fresh unwrap replaces the previous entry. The entry carries a verifier
 * derived from the PIN that produced it: the cache must never hand the master
 * key to a caller that supplies a different (wrong) PIN, otherwise re-entering
 * a PIN would accept any digits while the app stays unlocked.
 *
 * The verifier is salted with a per-process random value and the plain PIN is
 * not kept, so a heap snapshot does not reveal it.
 *
 * The cache has a TTL to limit exposure if memory is dumped.
 */
let unwrappedCache: { key: string; pinVerifier: string; timestamp: number } | null = null;

const CACHE_VERIFIER_SALT = (() => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
})();

const VAULT_CACHE_TTL_MS = 30 * 60 * 1000;

/** Clear all in-memory vault caches. Call on PIN removal or logout. */
export function clearVaultCache(): void {
  unwrappedCache = null;
}

function randomBase64(length: number): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(length))));
}

async function pinVerifier(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`${CACHE_VERIFIER_SALT}:${pin}`);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

function verifiersEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function ensureWrapSalt(): Promise<string> {
  const kc = createKeychain();
  let salt = await kc.get(KEYCHAIN_SERVICE, WRAP_SALT_KEY);
  if (!salt) {
    salt = randomBase64(16);
    await kc.set(KEYCHAIN_SERVICE, WRAP_SALT_KEY, salt);
  }
  return salt;
}

interface WrappedKeyFile {
  /** v2 blobs use Argon2id; blobs without a marker were PBKDF2. */
  v?: number;
  kdf?: string;
  salt: string;
  ciphertext: string;
  iv: string;
}

async function deriveWrappingKey(
  pin: string,
  salt: string,
  params: KdfParams,
): Promise<CryptoKey> {
  const saltBytes = new TextEncoder().encode(salt);
  return deriveKeyFromPassphrase(pin, saltBytes, params, false);
}

/**
 * Encrypts the raw master key with a wrapping key derived from `pin`.
 * Returns the encrypted blob (JSON string) safe to store at rest.
 */
export async function wrapMasterKey(pin: string, masterKey: string): Promise<string> {
  const salt = await ensureWrapSalt();
  // A 4-digit PIN has only 10k candidates. Wrap with a memory-hard KDF so an
  // attacker holding the keychain blob cannot cheaply brute-force it offline.
  const wrappingKey = await deriveWrappingKey(pin, salt, DEFAULT_ARGON2ID_PARAMS);
  const encrypted = await encryptAESGCM(masterKey, wrappingKey);
  return JSON.stringify({
    v: 2,
    kdf: DEFAULT_ARGON2ID_PARAMS.name,
    salt,
    ciphertext: encrypted.ciphertext,
    iv: encrypted.iv,
  } satisfies WrappedKeyFile);
}

/**
 * Decrypts the wrapped master key with the user's PIN. Returns null if the PIN
 * is wrong or no wrapped key exists.
 */
export async function unwrapMasterKey(pin: string): Promise<string | null> {
  // RAM-only cache: unwrapped master key never touches disk. It is reused only
  // for the most recent successful unwrap (see `unwrappedCache` above) and only
  // when the supplied PIN is the one that produced it; a different PIN drops the
  // entry and falls through to real decryption below.
  if (unwrappedCache !== null) {
    const now = Date.now();
    if (now - unwrappedCache.timestamp > VAULT_CACHE_TTL_MS) {
      unwrappedCache = null;
    } else {
      const expected = await pinVerifier(pin);
      if (verifiersEqual(expected, unwrappedCache.pinVerifier)) return unwrappedCache.key;
      unwrappedCache = null;
    }
  }

  const kc = createKeychain();
  const wrapped = await kc.get(KEYCHAIN_SERVICE, WRAPPED_MASTER_KEY_KEY);
  if (!wrapped) return null;

  let parsed: WrappedKeyFile;
  try {
    parsed = JSON.parse(wrapped) as WrappedKeyFile;
  } catch {
    return null;
  }

  // Old blobs have no kdf marker and were wrapped with PBKDF2-600k. Keep
  // reading them so an update does not lock existing users out; every new
  // wrap uses Argon2id above.
  const params = parsed.kdf === 'Argon2id' ? DEFAULT_ARGON2ID_PARAMS : DEFAULT_KDF_PARAMS;
  const wrappingKey = await deriveWrappingKey(pin, parsed.salt, params);
  try {
    const decrypted = await decryptAESGCM({ ciphertext: parsed.ciphertext, iv: parsed.iv }, wrappingKey);
    unwrappedCache = { key: decrypted, pinVerifier: await pinVerifier(pin), timestamp: Date.now() };
    return decrypted;
  } catch {
    unwrappedCache = null;
    return null;
  }
}

/**
 * Stores the wrapped master key in the keychain. Call after a successful PIN set.
 */
export async function storeWrappedMasterKey(wrapped: string): Promise<void> {
  const kc = createKeychain();
  await kc.set(KEYCHAIN_SERVICE, WRAPPED_MASTER_KEY_KEY, wrapped);
}

/**
 * Removes the wrapped master key. Call on PIN removal.
 */
export async function removeWrappedMasterKey(): Promise<void> {
  const kc = createKeychain();
  await kc.remove(KEYCHAIN_SERVICE, WRAPPED_MASTER_KEY_KEY);
  unwrappedCache = null;
}

/**
 * Returns true when a wrapped master key exists (i.e. a PIN protects the vault).
 */
export async function hasWrappedMasterKey(): Promise<boolean> {
  const kc = createKeychain();
  const wrapped = await kc.get(KEYCHAIN_SERVICE, WRAPPED_MASTER_KEY_KEY);
  return wrapped !== null && wrapped.length > 0;
}
