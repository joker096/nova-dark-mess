import { decryptAESGCM, encryptAESGCM, EncryptedData } from '../crypto/aes';
import { UserIdentity } from '../crypto/identity';
import { deriveKeyFromRandomSecret } from './kdf';
import { createKeychain } from './keychain';

const IDENTITY_KEY = 'nova_security_identity_v2';
const LEGACY_IDENTITY_KEY = 'nova_security_identity';
const DEVICE_SECRET_KEY = 'nova_device_secret';
const DEVICE_SALT_KEY = 'nova_device_salt';
const KEYCHAIN_SERVICE = 'nova-dark-messenger';

let cachedDeviceKey: Promise<CryptoKey> | null = null;

function randomBase64(length: number): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(length))));
}

async function getOrCreateDeviceMaterial(): Promise<{ secret: string; salt: Uint8Array }> {
  const kc = createKeychain();
  let secret = await kc.get(KEYCHAIN_SERVICE, DEVICE_SECRET_KEY);
  if (!secret) {
    secret = randomBase64(32);
    await kc.set(KEYCHAIN_SERVICE, DEVICE_SECRET_KEY, secret);
  }

  let saltB64 = await kc.get(KEYCHAIN_SERVICE, DEVICE_SALT_KEY);
  if (!saltB64) {
    saltB64 = randomBase64(16);
    await kc.set(KEYCHAIN_SERVICE, DEVICE_SALT_KEY, saltB64);
  }

  const binary = atob(saltB64);
  const salt = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    salt[i] = binary.charCodeAt(i);
  }

  return { secret, salt };
}

async function getDeviceKey(): Promise<CryptoKey> {
  if (!cachedDeviceKey) {
    cachedDeviceKey = (async () => {
      const { secret, salt } = await getOrCreateDeviceMaterial();
      return deriveKeyFromRandomSecret(secret, salt);
    })().catch((error: unknown) => {
      // A failed native-keychain lookup is retryable. Do not permanently cache
      // a rejected promise and make all subsequent recovery attempts fail.
      cachedDeviceKey = null;
      throw error;
    });
  }
  return cachedDeviceKey;
}

export function isStoredIdentity(value: unknown): value is UserIdentity {
  if (!value || typeof value !== 'object') return false;
  const identity = value as Partial<UserIdentity>;
  return (
    identity.version === 2 &&
    typeof identity.fingerprint === 'string' &&
    identity.fingerprint.startsWith('nova_pk_') &&
    typeof identity.publicKey === 'string' &&
    typeof identity.signingPublicKey === 'string' &&
    typeof identity.privateKeyRaw === 'string' &&
    typeof identity.mnemonic === 'string'
  );
}

export async function loadStoredIdentity(): Promise<UserIdentity | null> {
  // Read errors must propagate. Treating an inaccessible keychain as an empty
  // store would let startup generate a replacement identity and strand the
  // user's existing encrypted conversations.
  const raw = localStorage.getItem(IDENTITY_KEY);
  if (raw !== null) {
    let encrypted: EncryptedData;
    try {
      encrypted = JSON.parse(raw) as EncryptedData;
    } catch (error) {
      throw new Error('Stored identity record is malformed; refusing to replace it.', { cause: error });
    }

    let plaintext: string;
    try {
      plaintext = await decryptAESGCM(encrypted, await getDeviceKey());
    } catch (error) {
      throw new Error('Stored identity could not be decrypted; refusing to replace it.', { cause: error });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(plaintext);
    } catch (error) {
      throw new Error('Stored identity payload is malformed; refusing to replace it.', { cause: error });
    }
    if (!isStoredIdentity(parsed)) {
      throw new Error('Stored identity payload is invalid; refusing to replace it.');
    }
    return parsed;
  }

  const legacy = localStorage.getItem(LEGACY_IDENTITY_KEY);
  if (legacy === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(legacy);
  } catch (error) {
    throw new Error('Legacy identity record is malformed; it was preserved for recovery.', { cause: error });
  }
  if (!isStoredIdentity(parsed)) {
    throw new Error('Legacy identity record is invalid; it was preserved for recovery.');
  }

  // Migration is committed only after the native key store accepted the new
  // encrypted record. saveStoredIdentity removes the legacy copy on success;
  // any failure leaves the only recoverable identity untouched.
  await saveStoredIdentity(parsed);
  return parsed;
}

export async function saveStoredIdentity(identity: UserIdentity): Promise<void> {
  const encrypted = await encryptAESGCM(JSON.stringify(identity), await getDeviceKey());
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(encrypted));
  localStorage.removeItem(LEGACY_IDENTITY_KEY);
}

export function clearStoredIdentity(): void {
  localStorage.removeItem(IDENTITY_KEY);
  localStorage.removeItem(LEGACY_IDENTITY_KEY);
  cachedDeviceKey = null;
}

/**
 * True when an encrypted identity record exists on disk. Distinguishes "no
 * identity yet" (safe to create one) from "identity exists but cannot be
 * decrypted" (creating a new one would destroy the user's key).
 */
export async function hasStoredIdentityRecord(): Promise<boolean> {
  // Storage exceptions are not equivalent to an empty identity store.
  return localStorage.getItem(IDENTITY_KEY) !== null;
}
