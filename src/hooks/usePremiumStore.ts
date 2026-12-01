import { useStateStoreWithApi, createPremiumStore } from '@/lib/state';
import { useCallback } from 'react';

const premiumStore = createPremiumStore();

interface UsePremiumStoreReturn {
  state: {
    isPremium: boolean;
    plan: string | null;
    expiresAt: number | null;
    features: Record<string, boolean>;
  };
  setIsPremium: (isPremium: boolean) => void;
  setPlan: (plan: string | null) => void;
  setExpiresAt: (expiresAt: number | null) => void;
  setFeature: (feature: string, enabled: boolean) => void;
  checkPremium: () => boolean;
}

export function usePremiumStore(): UsePremiumStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(premiumStore, (s) => s);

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

  const checkPremium = useCallback(() => {
    const { isPremium, expiresAt } = state;
    if (!isPremium) return false;
    if (expiresAt && expiresAt < Date.now()) return false;
    return true;
  }, [state.isPremium, state.expiresAt]);

  return {
    state: {
      isPremium: state.isPremium,
      plan: state.plan,
      expiresAt: state.expiresAt,
      features: state.features,
    },
    setIsPremium,
    setPlan,
    setExpiresAt,
    setFeature,
    checkPremium,
  };
}