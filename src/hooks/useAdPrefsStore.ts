import { useStateStoreWithApi, createAdPrefsStore } from '@/lib/state';
import { useCallback, useEffect } from 'react';

const adPrefsStore = createAdPrefsStore();

export const AD_PREFS_CHANGED_EVENT = 'nova:ads-prefs-changed';

function notifyAdPrefsChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AD_PREFS_CHANGED_EVENT));
  }
}

export interface UseAdPrefsStoreReturn {
  hiddenAds: string[];
  blockedAdvertisers: string[];
  events: Array<{ adId: string; timestamp: number; action: 'impression' | 'click' | 'dismiss' | 'block'; advertiser?: string }>;
  isAdDismissed: (campaignId: string) => boolean;
  dismissAd: (campaignId: string) => void;
  restoreHiddenAd: (campaignId: string) => void;
  isAdvertiserBlocked: (advertiserId: string) => boolean;
  blockAdvertiser: (advertiserId: string) => void;
  unblockAdvertiser: (advertiserId: string) => void;
  recordAdEvent: (type: 'impression' | 'click' | 'dismiss' | 'block', campaignId: string, now?: number) => void;
  clearLocalAdPrefs: () => void;
}

export function useAdPrefsStore(): UseAdPrefsStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(adPrefsStore, (s) => s);

  const isAdDismissed = useCallback((campaignId: string) => {
    return state.hiddenAds.includes(campaignId);
  }, [state.hiddenAds]);

  const dismissAd = useCallback((campaignId: string) => {
    if (!state.hiddenAds.includes(campaignId)) {
      storeApi.setState((prev) => ({
        ...prev,
        hiddenAds: [campaignId, ...prev.hiddenAds].slice(0, 100),
      }));
      recordAdEvent('dismiss', campaignId);
      notifyAdPrefsChanged();
    }
  }, [state.hiddenAds]);

  const restoreHiddenAd = useCallback((campaignId: string) => {
    if (state.hiddenAds.includes(campaignId)) {
      storeApi.setState((prev) => ({
        ...prev,
        hiddenAds: prev.hiddenAds.filter((id) => id !== campaignId),
      }));
      notifyAdPrefsChanged();
    }
  }, [state.hiddenAds]);

  const isAdvertiserBlocked = useCallback((advertiserId: string) => {
    return state.blockedAdvertisers.includes(advertiserId);
  }, [state.blockedAdvertisers]);

  const blockAdvertiser = useCallback((advertiserId: string) => {
    if (!state.blockedAdvertisers.includes(advertiserId)) {
      storeApi.setState((prev) => ({
        ...prev,
        blockedAdvertisers: [advertiserId, ...prev.blockedAdvertisers].slice(0, 100),
      }));
      notifyAdPrefsChanged();
    }
  }, [state.blockedAdvertisers]);

  const unblockAdvertiser = useCallback((advertiserId: string) => {
    if (state.blockedAdvertisers.includes(advertiserId)) {
      storeApi.setState((prev) => ({
        ...prev,
        blockedAdvertisers: prev.blockedAdvertisers.filter((id) => id !== advertiserId),
      }));
      notifyAdPrefsChanged();
    }
  }, [state.blockedAdvertisers]);

  const recordAdEvent = useCallback((action: 'impression' | 'click' | 'dismiss' | 'block', adId: string, now = Date.now()) => {
    try {
      const event = { adId, timestamp: now, action, advertiser: undefined as string | undefined };
      storeApi.setState((prev) => ({
        ...prev,
        events: [event, ...prev.events].slice(0, 200),
      }));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearLocalAdPrefs = useCallback(() => {
    storeApi.setState((prev) => ({
      ...prev,
      hiddenAds: [],
      blockedAdvertisers: [],
      events: [],
    }));
    notifyAdPrefsChanged();
  }, []);

  // Sync to localStorage for backward compatibility (can be removed later)
  useEffect(() => {
    try {
      localStorage.setItem('nova_ads_dismissed_v1', JSON.stringify(state.hiddenAds));
      localStorage.setItem('nova_ads_blocked_advertisers_v1', JSON.stringify(state.blockedAdvertisers));
      localStorage.setItem('nova_ads_local_events_v1', JSON.stringify(state.events));
    } catch {
      // Ignore
    }
  }, [state.hiddenAds, state.blockedAdvertisers, state.events]);

  return {
    hiddenAds: state.hiddenAds,
    blockedAdvertisers: state.blockedAdvertisers,
    events: state.events,
    isAdDismissed,
    dismissAd,
    restoreHiddenAd,
    isAdvertiserBlocked,
    blockAdvertiser,
    unblockAdvertiser,
    recordAdEvent,
    clearLocalAdPrefs,
  };
}