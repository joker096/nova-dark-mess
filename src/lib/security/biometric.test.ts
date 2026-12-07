import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearBiometricCredential,
  getBiometricCredentialId,
  isBiometricPlatformAvailable,
  isBiometricSupported,
  registerBiometricCredential,
  verifyBiometricCredential,
} from './biometric';

describe('biometric vault unlock fails closed until native key wrapping exists', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('does not advertise WebAuthn user verification as vault biometric support', async () => {
    expect(isBiometricPlatformAvailable()).toBe(false);
    expect(await isBiometricSupported()).toBe(false);
    expect(await registerBiometricCredential()).toBeNull();
    expect(await verifyBiometricCredential()).toBe(false);
  });

  it('purges legacy WebAuthn credential IDs and cached references', () => {
    localStorage.setItem('nova_biometric_credential_id', 'legacy-credential');
    expect(getBiometricCredentialId()).toBeNull();
    clearBiometricCredential();
    expect(localStorage.getItem('nova_biometric_credential_id')).toBeNull();
    expect(getBiometricCredentialId()).toBeNull();
  });
});
