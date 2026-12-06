import { useAdPrefsStore } from '@/hooks/useAdPrefsStore';
import type { AdEventType } from './types';

export const AD_PREFS_CHANGED_EVENT = 'nova:ads-prefs-changed';

/**
 * Hook to access ad preferences from unified store.
 * Use this in React components.
 */
export function useAdPrefs() {
  return useAdPrefsStore();
}

/**
 * Direct store access for non-React contexts (e.g., service workers, utilities).
 * Note: This uses the store directly without React reactivity.
 */
let adPrefsStoreInstance: ReturnType<typeof useAdPrefsStore> | null = null;

export function setAdPrefsStoreInstance(instance: ReturnType<typeof useAdPrefsStore>) {
  adPrefsStoreInstance = instance;
}

function getStore() {
  if (!adPrefsStoreInstance) {
    // Fallback to localStorage for non-React contexts
    return {
      hiddenAds: readList('nova_ads_dismissed_v1'),
      blockedAdvertisers: readList('nova_ads_blocked_advertisers_v1'),
      events: loadEvents(),
      isAdDismissed: (campaignId: string) => readList('nova_ads_dismissed_v1').includes(campaignId),
      dismissAd: (campaignId: string) => {
        const current = readList('nova_ads_dismissed_v1');
        if (!current.includes(campaignId)) writeList('nova_ads_dismissed_v1', [campaignId, ...current].slice(0, 100));
        recordAdEventLocal('dismiss', campaignId);
      },
      restoreHiddenAd: (campaignId: string) => {
        const current = readList('nova_ads_dismissed_v1');
        if (!current.includes(campaignId)) return;
        writeList('nova_ads_dismissed_v1', current.filter((id) => id !== campaignId));
      },
      isAdvertiserBlocked: (advertiserId: string) => readList('nova_ads_blocked_advertisers_v1').includes(advertiserId),
      blockAdvertiser: (advertiserId: string) => {
        const current = readList('nova_ads_blocked_advertisers_v1');
        if (!current.includes(advertiserId)) {
          writeList('nova_ads_blocked_advertisers_v1', [advertiserId, ...current].slice(0, 100));
        }
      },
      unblockAdvertiser: (advertiserId: string) => {
        const current = readList('nova_ads_blocked_advertisers_v1');
        if (!current.includes(advertiserId)) return;
        writeList('nova_ads_blocked_advertisers_v1', current.filter((id) => id !== advertiserId));
      },
      recordAdEvent: recordAdEventLocal,
      loadAdEvents: loadEvents,
      clearLocalAdPrefs: () => {
        localStorage.removeItem('nova_ads_dismissed_v1');
        localStorage.removeItem('nova_ads_blocked_advertisers_v1');
        localStorage.removeItem('nova_ads_local_events_v1');
      },
    };
  }
  return adPrefsStoreInstance;
}

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const value = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function writeList(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Ignore
  }
}

function recordAdEventLocal(type: AdEventType, campaignId: string, now = Date.now()): void {
  try {
    const raw = localStorage.getItem('nova_ads_local_events_v1');
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const events = Array.isArray(parsed) ? parsed : [];
    events.unshift({ type, campaignId, at: now });
    localStorage.setItem('nova_ads_local_events_v1', JSON.stringify(events.slice(0, 200)));
  } catch {
    // Ignore
  }
}

function loadEvents(): Array<{ type: AdEventType; campaignId: string; at: number }> {
  try {
    const raw = localStorage.getItem('nova_ads_local_events_v1');
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (event): event is { type: AdEventType; campaignId: string; at: number } =>
        Boolean(event) &&
        typeof event === 'object' &&
        typeof (event as { campaignId?: unknown }).campaignId === 'string' &&
        typeof (event as { at?: unknown }).at === 'number',
    );
  } catch {
    return [];
  }
}

/**
 * Legacy API - uses localStorage directly for backward compatibility.
 * For React components, use the `useAdPrefs` hook instead.
 */
export const isAdDismissed = (campaignId: string): boolean => readList('nova_ads_dismissed_v1').includes(campaignId);

export const dismissAd = (campaignId: string): void => {
  const current = readList('nova_ads_dismissed_v1');
  if (!current.includes(campaignId)) writeList('nova_ads_dismissed_v1', [campaignId, ...current].slice(0, 100));
  recordAdEventLocal('dismiss', campaignId);
};

export const restoreHiddenAd = (campaignId: string): void => {
  const current = readList('nova_ads_dismissed_v1');
  if (!current.includes(campaignId)) return;
  writeList('nova_ads_dismissed_v1', current.filter((id) => id !== campaignId));
};

export const isAdvertiserBlocked = (advertiserId: string): boolean => readList('nova_ads_blocked_advertisers_v1').includes(advertiserId);

export const blockAdvertiser = (advertiserId: string): void => {
  const current = readList('nova_ads_blocked_advertisers_v1');
  if (!current.includes(advertiserId)) {
    writeList('nova_ads_blocked_advertisers_v1', [advertiserId, ...current].slice(0, 100));
  }
};

export const unblockAdvertiser = (advertiserId: string): void => {
  const current = readList('nova_ads_blocked_advertisers_v1');
  if (!current.includes(advertiserId)) return;
  writeList('nova_ads_blocked_advertisers_v1', current.filter((id) => id !== advertiserId));
};

export interface LocalAdPreferences {
  hiddenAds: string[];
  blockedAdvertisers: string[];
  personalized: boolean;
}

export const DEFAULT_AD_PREFS: LocalAdPreferences = {
  hiddenAds: [],
  blockedAdvertisers: [],
  personalized: true,
};

export const saveAdPreferences = (prefs: LocalAdPreferences): void => {
  writeList('nova_ads_dismissed_v1', prefs.hiddenAds);
  writeList('nova_ads_blocked_advertisers_v1', prefs.blockedAdvertisers);
};

/** Reads the ad preferences kept on this device; nothing leaves the browser. */
export const loadAdPreferences = (): LocalAdPreferences => {
  return {
    hiddenAds: readList('nova_ads_dismissed_v1'),
    blockedAdvertisers: readList('nova_ads_blocked_advertisers_v1'),
    personalized: true,
  };
};

/**
 * Purely local prototype events. Nothing is sent: the real Ad Service will
 * accept blinded tokens, not campaign IDs tied to a device.
 */
export function recordAdEvent(type: AdEventType, campaignId: string, now = Date.now()): void {
  try {
    const raw = localStorage.getItem('nova_ads_local_events_v1');
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const events = Array.isArray(parsed) ? parsed : [];
    events.unshift({ type, campaignId, at: now });
    localStorage.setItem('nova_ads_local_events_v1', JSON.stringify(events.slice(0, 200)));
  } catch {
    // A blocked storage quota must not break the feed.
  }
}

export function loadAdEvents(): Array<{ type: AdEventType; campaignId: string; at: number }> {
  return loadEvents();
}

export function clearLocalAdPrefs(): void {
  try {
    localStorage.removeItem('nova_ads_dismissed_v1');
    localStorage.removeItem('nova_ads_blocked_advertisers_v1');
    localStorage.removeItem('nova_ads_local_events_v1');
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AD_PREFS_CHANGED_EVENT));
  }
}