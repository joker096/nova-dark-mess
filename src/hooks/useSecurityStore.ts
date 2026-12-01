import { useStateStoreWithApi, createSecurityStore } from '@/lib/state';
import { useCallback, useRef } from 'react';
import { createKeychain } from '@/lib/storage/keychain';
import { checkPin, hashPin } from '@/lib/security/pinHash';
import {
  wrapMasterKey,
  unwrapMasterKey,
  storeWrappedMasterKey,
  removeWrappedMasterKey,
  hasWrappedMasterKey,
  clearVaultCache
} from '@/lib/security/vaultKey';
import {
  clearPinFailures,
  getPinLockoutUntil,
  recordPinFailure,
  clearPinResetRequest,
  requestPinReset as requestPinResetBase,
  isPinResetAllowed as isPinResetAllowedBase,
} from '@/lib/security/pinAttemptLimiter';
import { clearBiometricCredential, getBiometricCredentialId, isBiometricSupported, registerBiometricCredential, verifyBiometricCredential } from '@/lib/security/biometric';
import { generateTOTPSecret } from '@/lib/p2p/totp';

const KEYCHAIN_SERVICE = 'nova-dark-messenger';
const PIN_HASH_KEY = 'nova_pin_hash';
const PIN_ENABLED_KEY = 'nova_pin_enabled';
const LOCK_ON_HIDE_KEY = 'nova_lock_on_hide';
const PIN_LENGTH_KEY = 'nova_pin_length';
const PIN_SALT_KEY = 'pin_salt';

const securityStore = createSecurityStore();

interface UseSecurityStoreReturn {
  state: {
    pinEnabled: boolean;
    pinHash: string | null;
    pinLockoutUntil: number | null;
    pinLength: 4 | 6;
    lockOnHide: boolean;
    biometricEnabled: boolean;
    biometricSupported: boolean;
    vaultWrapped: boolean;
    secureStorage: boolean;
    dbAvailable: boolean;
    isLocked: boolean;
    is2FAEnabled: boolean;
    totpSecret: string | null;
  };
  setPinEnabled: (enabled: boolean) => void;
  setPinHash: (hash: string | null) => void;
  setPinLockoutUntil: (lockout: number | null) => void;
  setPinLength: (length: 4 | 6) => void;
  setLockOnHide: (enabled: boolean) => void;
  setBiometricEnabled: (enabled: boolean) => void;
  setBiometricSupported: (supported: boolean) => void;
  setVaultWrapped: (wrapped: boolean) => void;
  setSecureStorage: (available: boolean) => void;
  setDbAvailable: (available: boolean) => void;
  setLocked: (locked: boolean) => void;
  set2FAEnabled: (enabled: boolean) => void;
  setTotpSecret: (secret: string | null) => void;
  // Async actions that interact with keychain/vault
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => void;
  unlockWithBiometric: () => Promise<boolean>;
  unlockVault: (pin: string) => Promise<boolean>;
  getUnwrappedMasterKey: () => string | null;
  requestPinReset: () => number;
  isPinResetAllowed: () => boolean;
  performPinReset: () => Promise<void>;
}

let unwrappedMasterKey: string | null = null;

export function useSecurityStore(): UseSecurityStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(securityStore, (s) => s);

  const setPinEnabled = useCallback((enabled: boolean) => {
    storeApi.setState((prev) => ({ ...prev, pinEnabled: enabled }));
  }, []);

  const setPinHash = useCallback((hash: string | null) => {
    storeApi.setState((prev) => ({ ...prev, pinHash: hash }));
  }, []);

  const setPinLockoutUntil = useCallback((lockout: number | null) => {
    storeApi.setState((prev) => ({ ...prev, pinLockoutUntil: lockout }));
  }, []);

  const setPinLength = useCallback((length: 4 | 6) => {
    storeApi.setState((prev) => ({ ...prev, pinLength: length }));
  }, []);

  const setLockOnHide = useCallback((enabled: boolean) => {
    storeApi.setState((prev) => ({ ...prev, lockOnHide: enabled }));
  }, []);

  const setBiometricEnabled = useCallback((enabled: boolean) => {
    storeApi.setState((prev) => ({ ...prev, biometricEnabled: enabled }));
  }, []);

  const setBiometricSupported = useCallback((supported: boolean) => {
    storeApi.setState((prev) => ({ ...prev, biometricSupported: supported }));
  }, []);

  const setVaultWrapped = useCallback((wrapped: boolean) => {
    storeApi.setState((prev) => ({ ...prev, vaultWrapped: wrapped }));
  }, []);

  const setSecureStorage = useCallback((available: boolean) => {
    storeApi.setState((prev) => ({ ...prev, secureStorage: available }));
  }, []);

  const setDbAvailable = useCallback((available: boolean) => {
    storeApi.setState((prev) => ({ ...prev, dbAvailable: available }));
  }, []);

  const setLocked = useCallback((locked: boolean) => {
    storeApi.setState((prev) => ({ ...prev, isLocked: locked }));
  }, []);

  const set2FAEnabled = useCallback((enabled: boolean) => {
    storeApi.setState((prev) => ({ ...prev, is2FAEnabled: enabled }));
  }, []);

  const setTotpSecret = useCallback((secret: string | null) => {
    storeApi.setState((prev) => ({ ...prev, totpSecret: secret }));
  }, []);

  const enableBiometric = useCallback(async (): Promise<boolean> => {
    const id = await registerBiometricCredential();
    if (!id) return false;
    setBiometricEnabled(true);
    return true;
  }, [setBiometricEnabled]);

  const disableBiometric = useCallback((): void => {
    clearBiometricCredential();
    setBiometricEnabled(false);
  }, [setBiometricEnabled]);

  const unlockWithBiometric = useCallback(async (): Promise<boolean> => {
    const ok = await verifyBiometricCredential();
    if (ok) setLocked(false);
    return ok;
  }, [setLocked]);

  const unlockVault = useCallback(async (pin: string): Promise<boolean> => {
    if (!(await hasWrappedMasterKey())) return false;
    const unwrapped = await unwrapMasterKey(pin);
    if (!unwrapped) return false;
    unwrappedMasterKey = unwrapped;
    return true;
  }, []);

  const getUnwrappedMasterKey = useCallback((): string | null => {
    return unwrappedMasterKey;
  }, []);

  const requestPinReset = useCallback((): number => {
    return requestPinResetBase();
  }, []);

  const isPinResetAllowed = useCallback((): boolean => {
    return isPinResetAllowedBase();
  }, []);

  const performPinReset = useCallback(async (): Promise<void> => {
    if (!isPinResetAllowedBase()) {
      throw new Error('PIN reset not yet allowed. Wait 7 days after request.');
    }
    await clearPinFailures();
    clearPinResetRequest();
    const kc = createKeychain();
    await kc.remove(KEYCHAIN_SERVICE, PIN_HASH_KEY);
    await kc.remove(KEYCHAIN_SERVICE, PIN_ENABLED_KEY);
    await kc.remove(KEYCHAIN_SERVICE, PIN_SALT_KEY);
    await removeWrappedMasterKey();
    unwrappedMasterKey = null;
    setPinHash(null);
    setPinEnabled(false);
    setPinLockoutUntil(null);
    setLocked(false);
  }, [setPinHash, setPinEnabled, setPinLockoutUntil, setLocked]);

  return {
    state: {
      pinEnabled: state.pinEnabled,
      pinHash: state.pinHash,
      pinLockoutUntil: state.pinLockoutUntil,
      pinLength: state.pinLength,
      lockOnHide: state.lockOnHide,
      biometricEnabled: state.biometricEnabled,
      biometricSupported: state.biometricSupported,
      vaultWrapped: state.vaultWrapped,
      secureStorage: state.secureStorage,
      dbAvailable: state.dbAvailable,
      isLocked: state.isLocked,
      is2FAEnabled: state.is2FAEnabled,
      totpSecret: state.totpSecret,
    },
    setPinEnabled,
    setPinHash,
    setPinLockoutUntil,
    setPinLength,
    setLockOnHide,
    setBiometricEnabled,
    setBiometricSupported,
    setVaultWrapped,
    setSecureStorage,
    setDbAvailable,
    setLocked,
    set2FAEnabled,
    setTotpSecret,
    enableBiometric,
    disableBiometric,
    unlockWithBiometric,
    unlockVault,
    getUnwrappedMasterKey,
    requestPinReset,
    isPinResetAllowed,
    performPinReset,
  };
}