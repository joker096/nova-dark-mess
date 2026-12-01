/**
 * Optional biometric app unlock.
 *
 * Nova has no accounts, so the biometric check is a local gate in front of the
 * app UI: a platform authenticator (fingerprint / face / device PIN) credential
 * is registered once, and a successful assertion unlocks the session. Nothing
 * leaves the device and no key material is derived from the biometric result.
 *
 * On native (Tauri v3): uses tauri-plugin-biometric via invoke
 * On web: uses WebAuthn API (fallback)
 */

import { getCachedItem, setCachedItem } from '../storage/localStorageCache';
import { dbInstance } from '../storage/db';
import { isTauri } from '../utils/platform';
import { invoke } from '@tauri-apps/api/core';

const CREDENTIAL_ID_KEY = 'nova_biometric_credential_id';

function randomChallenge(): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(32));
}

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isBiometricPlatformAvailable(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.isSecureContext !== false &&
      typeof PublicKeyCredential !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.credentials)
    );
  } catch {
    return false;
  }
}

export async function isBiometricSupported(): Promise<boolean> {
  if (isTauri()) {
    try {
      return await invoke<boolean>('plugin:biometric|is_available');
    } catch {
      return false;
    }
  }
  if (!isBiometricPlatformAvailable()) return false;
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    return available === true;
  } catch {
    return false;
  }
}

async function getCredentialIdFromDB(): Promise<string | null> {
  if (!dbInstance.isReady()) return null;
  try {
    return await dbInstance.loadSetting<string>(CREDENTIAL_ID_KEY);
  } catch {
    return null;
  }
}

async function setCredentialIdInDB(id: string): Promise<void> {
  if (!dbInstance.isReady()) return;
  try {
    await dbInstance.saveSetting(CREDENTIAL_ID_KEY, id);
  } catch {
    /* ignore - best effort */
  }
}

async function removeCredentialIdFromDB(): Promise<void> {
  if (!dbInstance.isReady()) return;
  try {
    await dbInstance.deleteSetting(CREDENTIAL_ID_KEY);
  } catch {
    /* ignore - best effort */
  }
}

export async function getBiometricCredentialId(): Promise<string | null> {
  try {
    const cached = getCachedItem<string>(CREDENTIAL_ID_KEY);
    if (cached !== null) return cached;
    const value = await getCredentialIdFromDB();
    setCachedItem(CREDENTIAL_ID_KEY, value);
    return value;
  } catch {
    return null;
  }
}

export async function clearBiometricCredential(): Promise<void> {
  try {
    await removeCredentialIdFromDB();
  } catch {
    void 0;
  }
}

/** Registers a platform credential. Returns the stored credential id, if any. */
export async function registerBiometricCredential(): Promise<string | null> {
  if (!(await isBiometricSupported())) return null;

  if (isTauri()) {
    try {
      await invoke('plugin:biometric|authenticate', { reason: 'Register biometric for app unlock' });
      // On native, the plugin handles credential registration internally
      // We just need to store a marker that biometric is enabled
      const id = 'tauri-biometric-enabled';
      await setCredentialIdInDB(id);
      setCachedItem(CREDENTIAL_ID_KEY, id);
      return id;
    } catch {
      return null;
    }
  }

  // Web: WebAuthn
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge(),
        rp: { name: 'Nova Messenger' },
        user: {
          id: new TextEncoder().encode('nova-local-app-lock'),
          name: 'nova-app-lock',
          displayName: 'Nova app unlock',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'required',
        },
        timeout: 60_000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;
    if (!credential) return null;
    const id = toBase64Url(credential.rawId);
    await setCredentialIdInDB(id);
    setCachedItem(CREDENTIAL_ID_KEY, id);
    return id;
  } catch {
    return null;
  }
}

/** Asks the platform authenticator to verify the person holding the device. */
export async function verifyBiometricCredential(): Promise<boolean> {
  if (isTauri()) {
    try {
      const result = await invoke<{ authenticated: boolean }>('plugin:biometric|authenticate', {
        reason: 'Unlock Nova Messenger',
      });
      return result.authenticated;
    } catch {
      return false;
    }
  }

  // Web: WebAuthn
  const id = await getBiometricCredentialId();
  if (!id || !isBiometricPlatformAvailable()) return false;
  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge(),
        allowCredentials: [{ id: fromBase64Url(id), type: 'public-key' }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return assertion !== null;
  } catch {
    return false;
  }
}
