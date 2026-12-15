/**
 * Fail-closed biometric gate.
 *
 * The previous WebAuthn implementation authenticated local user presence but
 * did not unwrap Nova's PIN-protected vault master key. Unlocking the app after
 * that assertion could expose an empty/unusable session while encrypted data
 * remained unavailable. Biometric unlock stays disabled until a native,
 * platform-backed key wrapper is wired to the vault on Android and iOS.
 */

import { invalidateCachedItem } from '../storage/localStorageCache';

const CREDENTIAL_ID_KEY = 'nova_biometric_credential_id';

/** Native vault biometric support is not available in this build. */
export function isBiometricPlatformAvailable(): boolean {
  return false;
}

/** Never advertise an authenticator until it can release the protected vault key. */
export async function isBiometricSupported(): Promise<boolean> {
  return false;
}

/** Legacy WebAuthn IDs are intentionally no longer used as vault credentials. */
export function getBiometricCredentialId(): string | null {
  return null;
}

/** Remove any legacy WebAuthn registration and its in-memory cache entry. */
export function clearBiometricCredential(): void {
  try {
    localStorage.removeItem(CREDENTIAL_ID_KEY);
  } catch {
    // The browser storage may be unavailable; fail closed regardless.
  }
  invalidateCachedItem(CREDENTIAL_ID_KEY);
}

/** Registration is unavailable until native biometric key wrapping is implemented. */
export async function registerBiometricCredential(): Promise<string | null> {
  return null;
}

/** An authentication assertion alone must never unlock the encrypted vault. */
export async function verifyBiometricCredential(): Promise<boolean> {
  return false;
}
