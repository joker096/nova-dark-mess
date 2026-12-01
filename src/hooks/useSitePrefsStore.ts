import { useStateStoreWithApi, createSitePrefsStore } from '@/lib/state';
import { useCallback } from 'react';

const sitePrefsStore = createSitePrefsStore();

interface UseSitePrefsStoreReturn {
  getSiteKey: (siteId: string) => string | undefined;
  setSiteKey: (siteId: string, key: string) => void;
  removeSiteKey: (siteId: string) => void;
}

export function useSitePrefsStore(): UseSitePrefsStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(sitePrefsStore, (s) => s);

  const getSiteKey = useCallback((siteId: string) => {
    return state.sitePairs[siteId];
  }, [state.sitePairs]);

  const setSiteKey = useCallback((siteId: string, key: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      sitePairs: {
        ...prev.sitePairs,
        [siteId]: key,
      },
    }));
  }, []);

  const removeSiteKey = useCallback((siteId: string) => {
    storeApi.setState((prev) => {
      const { [siteId]: _removed, ...rest } = prev.sitePairs;
      return { ...prev, sitePairs: rest };
    });
  }, []);

  return {
    getSiteKey,
    setSiteKey,
    removeSiteKey,
  };
}