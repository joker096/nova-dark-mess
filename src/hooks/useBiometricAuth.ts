import { useCallback, useState } from 'react';
import { isTauri } from '../lib/utils/platform';
import { invoke } from '@tauri-apps/api/core';

export type BiometricAuthResult =
  | { success: true; reason: 'authenticated' }
  | { success: false; reason: 'cancelled' | 'failed' | 'unavailable' | 'not_enrolled' | 'error'; message?: string };

export function useBiometricAuth() {
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const checkAvailability = useCallback(async (): Promise<boolean> => {
    if (!isTauri()) {
      setIsAvailable(false);
      return false;
    }

    try {
      const available = await invoke<boolean>('plugin:biometric|is_available');
      setIsAvailable(available);
      return available;
    } catch (error) {
      console.warn('[Biometric] Availability check failed:', error);
      setIsAvailable(false);
      return false;
    }
  }, []);

  const authenticate = useCallback(async (reason: string = 'Authenticate to access Nova Dark Messenger'): Promise<BiometricAuthResult> => {
    if (!isTauri()) {
      return { success: false, reason: 'unavailable', message: 'Not running in Tauri app' };
    }

    if (isAuthenticating) {
      return { success: false, reason: 'failed', message: 'Authentication already in progress' };
    }

    setIsAuthenticating(true);

    try {
      const result = await invoke<{ authenticated: boolean; error?: string }>('plugin:biometric|authenticate', { reason });

      if (result.authenticated) {
        return { success: true, reason: 'authenticated' };
      }

      const error = result.error?.toLowerCase() || '';
      if (error.includes('cancel') || error.includes('user_cancel')) {
        return { success: false, reason: 'cancelled' };
      }
      if (error.includes('not_enrolled') || error.includes('no_enrolled')) {
        return { success: false, reason: 'not_enrolled' };
      }
      if (error.includes('unavailable') || error.includes('not_available')) {
        setIsAvailable(false);
        return { success: false, reason: 'unavailable' };
      }

      return { success: false, reason: 'failed', message: result.error };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[Biometric] Authentication failed:', message);

      if (message.includes('cancel') || message.includes('user_cancel')) {
        return { success: false, reason: 'cancelled' };
      }
      if (message.includes('not_enrolled') || message.includes('no_enrolled')) {
        return { success: false, reason: 'not_enrolled' };
      }
      if (message.includes('unavailable') || message.includes('not_available')) {
        setIsAvailable(false);
        return { success: false, reason: 'unavailable' };
      }

      return { success: false, reason: 'error', message };
    } finally {
      setIsAuthenticating(false);
    }
  }, [isAuthenticating]);

  const authenticateForAppLock = useCallback(async (): Promise<BiometricAuthResult> => {
    return authenticate('Unlock Nova Dark Messenger');
  }, [authenticate]);

  const authenticateForSensitiveAction = useCallback(async (action: string): Promise<BiometricAuthResult> => {
    return authenticate(`Authenticate to ${action}`);
  }, [authenticate]);

  return {
    isAvailable,
    isAuthenticating,
    checkAvailability,
    authenticate,
    authenticateForAppLock,
    authenticateForSensitiveAction,
  };
}

export default useBiometricAuth;