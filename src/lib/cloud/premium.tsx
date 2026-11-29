/**
 * Premium Gating for Cloud Media Features
 * Feature flags and access control for cloud media storage
 */

import React, { useState, useCallback, useEffect } from 'react';
import { usePremium } from '../../hooks/usePremium';
import { useAccount } from '../../hooks/useAccount';
import type { CloudProvider } from './crypto';

export const CLOUD_MEDIA_PREMIUM_FEATURES = {
  cloudSync: 'cloud_media_sync',
  cloudBackup: 'cloud_media_backup',
  crossDeviceAccess: 'cloud_media_cross_device',
  autoBackup: 'cloud_media_auto_backup',
  thumbnailSync: 'cloud_media_thumbnail_sync',
} as const;

export type CloudMediaFeature = keyof typeof CLOUD_MEDIA_PREMIUM_FEATURES;

const PREFS_KEY = 'nova_cloud_media_prefs';

export interface CloudMediaPrefs {
  enabled: boolean;
  backup: boolean;
  autoBackup: boolean;
  provider: CloudProvider;
}

const DEFAULT_PREFS: CloudMediaPrefs = {
  enabled: false,
  backup: false,
  autoBackup: false,
  provider: 'google',
};

function loadPrefs(): CloudMediaPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<CloudMediaPrefs>) };
  } catch {
    // fall through to defaults
  }
  return DEFAULT_PREFS;
}

function persistPrefs(prefs: CloudMediaPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // preferences are non-critical
  }
}

/**
 * Check if user has premium access to cloud media features
 */
export function useCloudMediaPremium(): {
  hasPremium: boolean;
  isLoading: boolean;
  features: Record<CloudMediaFeature, boolean>;
  upgradeUrl: string;
} {
  const { premium, loading } = usePremium();
  const { activeAccount } = useAccount();

  // Cloud media features require premium on a signed-in account
  const hasPremium = premium && !!activeAccount;

  const features: Record<CloudMediaFeature, boolean> = {
    cloudSync: hasPremium,
    cloudBackup: hasPremium,
    crossDeviceAccess: hasPremium,
    autoBackup: hasPremium,
    thumbnailSync: hasPremium,
  };

  return {
    hasPremium,
    isLoading: loading,
    features,
    upgradeUrl: '/settings?tab=premium',
  };
}

/**
 * Check if a specific cloud media feature is available
 */
export function useCloudMediaFeature(feature: CloudMediaFeature): boolean {
  const { features } = useCloudMediaPremium();
  return features[feature];
}

/**
 * Hook for cloud media settings with premium gating
 */
export function useCloudMediaSettings() {
  const { hasPremium, isLoading, features, upgradeUrl } = useCloudMediaPremium();
  const [prefs, setPrefs] = useState<CloudMediaPrefs>(loadPrefs);

  const update = useCallback((patch: Partial<CloudMediaPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      persistPrefs(next);
      return next;
    });
  }, []);

  const requirePremium = useCallback(() => {
    if (hasPremium) return true;
    window.location.href = upgradeUrl;
    return false;
  }, [hasPremium, upgradeUrl]);

  const toggleSync = useCallback(
    async (enabled: boolean) => {
      if (!requirePremium()) return;
      update({ enabled });
    },
    [requirePremium, update],
  );

  const toggleBackup = useCallback(
    async (enabled: boolean) => {
      if (!requirePremium()) return;
      update({ backup: enabled });
    },
    [requirePremium, update],
  );

  const toggleAutoBackup = useCallback(
    async (enabled: boolean) => {
      if (!requirePremium()) return;
      update({ autoBackup: enabled });
    },
    [requirePremium, update],
  );

  const selectProvider = useCallback(
    async (provider: string) => {
      if (!requirePremium()) return;
      update({ provider: provider as CloudProvider });
    },
    [requirePremium, update],
  );

  return {
    hasPremium,
    isLoading,
    isEnabled: prefs.enabled,
    features,
    upgradeUrl,
    prefs,
    toggleSync,
    toggleBackup,
    toggleAutoBackup,
    selectProvider,
  };
}

/**
 * Component wrapper for premium-gated cloud media features
 */
export function withCloudMediaPremium<T extends React.ComponentType<any>>(
  Component: T,
  feature: CloudMediaFeature = 'cloudSync'
): T {
  const WithPremium: React.FC<any> = (props) => {
    const { hasPremium, isLoading, upgradeUrl } = useCloudMediaPremium();

    if (isLoading) {
      return <div className="flex items-center justify-center p-8">Loading...</div>;
    }

    if (!hasPremium) {
      return (
        <div className="flex flex-col items-center justify-center p-8 gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--nova-accent-color)]/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-[var(--nova-accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-[var(--nova-text-primary)]">Premium Feature</h3>
            <p className="text-[var(--nova-text-secondary)] mt-1 max-w-xs">
              Cloud media sync is a premium feature. Upgrade to sync your channel media across devices.
            </p>
          </div>
          <a
            href={upgradeUrl}
            className="px-4 py-2 bg-[var(--nova-accent-color)] text-white rounded-xl font-medium hover:opacity-90 transition"
          >
            Upgrade to Premium
          </a>
        </div>
      );
    }

    return <Component feature={feature} {...props} />;
  };

  return WithPremium as T;
}

/**
 * Hook for checking cloud storage quota with premium awareness
 */
export function useCloudStorageQuota() {
  const { hasPremium } = useCloudMediaPremium();
  const [quota, setQuota] = useState<{ used: number; total: number; available: number; percentage: number; warning: boolean; critical: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  const checkQuota = useCallback(async () => {
    if (!hasPremium) return;
    setLoading(true);
    try {
      const { getQuotaInfo } = await import('./syncEngine');
      const info = await getQuotaInfo('google');
      setQuota(info);
    } catch (error) {
      console.error('Failed to check quota:', error);
      setQuota({ used: 0, total: 15 * 1024 * 1024 * 1024, available: 15 * 1024 * 1024 * 1024, percentage: 0, warning: false, critical: false });
    } finally {
      setLoading(false);
    }
  }, [hasPremium]);

  useEffect(() => {
    if (hasPremium) {
      checkQuota();
    }
  }, [hasPremium, checkQuota]);

  return { quota, loading, checkQuota };
}
