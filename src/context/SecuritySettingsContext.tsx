import React, { createContext, useContext, useCallback, useMemo, ReactNode } from 'react';
import { useStateStoreWithApi, createSecurityStore } from '@/lib/state';
import type { SecurityState } from '@/lib/state';

const securityStore = createSecurityStore();

export interface SecuritySettingsContextType {
  state: SecurityState;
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
  setPinEnabled: (enabled: boolean) => void;
  setPinHash: (hash: string | null) => void;
  setPinLockoutUntil: (lockout: number | null) => void;
}

const SecuritySettingsContext = createContext<SecuritySettingsContextType | null>(null);

const securityStore = createSecurityStore();

export const SecuritySettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, storeApi] = useStateStoreWithApi(securityStore, (s) => s);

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

  const setPinEnabled = useCallback((enabled: boolean) => {
    storeApi.setState((prev) => ({ ...prev, pinEnabled: enabled }));
  }, []);

  const setPinHash = useCallback((hash: string | null) => {
    storeApi.setState((prev) => ({ ...prev, pinHash: hash }));
  }, []);

  const setPinLockoutUntil = useCallback((lockout: number | null) => {
    storeApi.setState((prev) => ({ ...prev, pinLockoutUntil: lockout }));
  }, []);

  const value = useMemo<SecuritySettingsContextType>(
    () => ({
      state,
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
      setPinEnabled,
      setPinHash,
      setPinLockoutUntil,
    }),
    [
      state,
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
      setPinEnabled,
      setPinHash,
      setPinLockoutUntil,
    ]
  );

  return <SecuritySettingsContext.Provider value={value}>{children}</SecuritySettingsContext.Provider>;
};

export const useSecuritySettings = (): SecuritySettingsContextType => {
  const context = useContext(SecuritySettingsContext);
  if (!context) {
    throw new Error('useSecuritySettings must be used within a SecuritySettingsProvider');
  }
  return context;
};