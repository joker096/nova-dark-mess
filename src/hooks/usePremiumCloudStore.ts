import { useStateStoreWithApi, createPremiumCloudStore } from '@/lib/state';
import { useCallback } from 'react';

const premiumCloudStore = createPremiumCloudStore();

interface UsePremiumCloudStoreReturn {
  state: {
    isPremium: boolean;
    plan: string | null;
    expiresAt: number | null;
    features: Record<string, boolean>;
    autoBackup: boolean;
    backupFrequency: 'daily' | 'weekly' | 'monthly';
    lastBackupAt: number | null;
  };
  setIsPremium: (isPremium: boolean) => void;
  setPlan: (plan: string | null) => void;
  setExpiresAt: (expiresAt: number | null) => void;
  setFeature: (feature: string, enabled: boolean) => void;
  setAutoBackup: (enabled: boolean) => void;
  setBackupFrequency: (frequency: 'daily' | 'weekly' | 'monthly') => void;
  setLastBackupAt: (timestamp: number | null) => void;
}

export function usePremiumCloudStore(): UsePremiumCloudStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(premiumCloudStore, (s) => s);

  const setIsPremium = useCallback((isPremium: boolean) => {
    storeApi.setState((prev) => ({ ...prev, isPremium }));
  }, []);

  const setPlan = useCallback((plan: string | null) => {
    storeApi.setState((prev) => ({ ...prev, plan }));
  }, []);

  const setExpiresAt = useCallback((expiresAt: number | null) => {
    storeApi.setState((prev) => ({ ...prev, expiresAt }));
  }, []);

  const setFeature = useCallback((feature: string, enabled: boolean) => {
    storeApi.setState((prev) => ({
      ...prev,
      features: { ...prev.features, [feature]: enabled },
    }));
  }, []);

  const setAutoBackup = useCallback((enabled: boolean) => {
    storeApi.setState((prev) => ({ ...prev, autoBackup: enabled }));
  }, []);

  const setBackupFrequency = useCallback((frequency: 'daily' | 'weekly' | 'monthly') => {
    storeApi.setState((prev) => ({ ...prev, backupFrequency: frequency }));
  }, []);

  const setLastBackupAt = useCallback((timestamp: number | null) => {
    storeApi.setState((prev) => ({ ...prev, lastBackupAt: timestamp }));
  }, []);

  return {
    state: {
      isPremium: state.isPremium,
      plan: state.plan,
      expiresAt: state.expiresAt,
      features: state.features,
      autoBackup: state.autoBackup,
      backupFrequency: state.backupFrequency,
      lastBackupAt: state.lastBackupAt,
    },
    setIsPremium,
    setPlan,
    setExpiresAt,
    setFeature,
    setAutoBackup,
    setBackupFrequency,
    setLastBackupAt,
  };
}