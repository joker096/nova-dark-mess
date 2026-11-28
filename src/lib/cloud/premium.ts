/**
 * Premium Gating for Cloud Media Features
 * Feature flags and access control for cloud media storage
 */

import { usePremium } from '../hooks/usePremium';
import { useAccount } from '../hooks/useAccount';
import { useSettings } from '../context/SettingsContext';

export const CLOUD_MEDIA_PREMIUM_FEATURES = {
  cloudSync: 'cloud_media_sync',
  cloudBackup: 'cloud_media_backup',
  crossDeviceAccess: 'cloud_media_cross_device',
  autoBackup: 'cloud_media_auto_backup',
  thumbnailSync: 'cloud_media_thumbnail_sync',
} as const;

export type CloudMediaFeature = keyof typeof CLOUD_MEDIA_PREMIUM_FEATURES;

/**
 * Check if user has premium access to cloud media features
 */
export function useCloudMediaPremium(): {
  hasPremium: boolean;
  isLoading: boolean;
  features: Record<CloudMediaFeature, boolean>;
  upgradeUrl: string;
} {
  const { isPremium, isLoading } = usePremium();
  const { activeAccount } = useAccount();
  const { settings } = useSettings();

  // Cloud media features require premium
  const hasPremium = isPremium && !!activeAccount;
  
  const features: Record<CloudMediaFeature, boolean> = {
    cloudSync: hasPremium,
    cloudBackup: hasPremium,
    crossDeviceAccess: hasPremium,
    autoBackup: hasPremium,
    thumbnailSync: hasPremium,
  };

  return {
    hasPremium,
    isLoading,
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
  const { settings, updateSetting } = useSettings();

  const isEnabled = settings.cloudMediaSync ?? false;

  const toggleSync = async (enabled: boolean) => {
    if (!hasPremium) {
      // Show upgrade prompt
      window.location.href = upgradeUrl;
      return;
    }
    await updateSetting('cloudMediaSync', enabled);
  };

  const toggleBackup = async (enabled: boolean) => {
    if (!hasPremium) {
      window.location.href = upgradeUrl;
      return;
    }
    await updateSetting('cloudMediaBackup', enabled);
  };

  const toggleAutoBackup = async (enabled: boolean) => {
    if (!hasPremium) {
      window.location.href = upgradeUrl;
      return;
    }
    await updateSetting('cloudMediaAutoBackup', enabled);
  };

  const selectProvider = async (provider: string) => {
    if (!hasPremium) {
      window.location.href = upgradeUrl;
      return;
    }
    await updateSetting('cloudMediaProvider', provider);
  };

  return {
    hasPremium,
    isLoading,
    isEnabled,
    features,
    upgradeUrl,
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
            href="/settings?tab=premium" 
            className="px-4 py-2 bg-[var(--nova-accent-color)] text-white rounded-xl font-medium hover:opacity-90 transition"
          >
            Upgrade to Premium
          </a>
        </div>
      );
    }
    
    return <Component {...props} />;
  };
  
  return WithPremium as T;
}

/**
 * Hook for checking cloud storage quota with premium awareness
 */
export function useCloudStorageQuota() {
  const { hasPremium } = useCloudMediaPremium();
  const [quota, setQuota] = useState<{ used: number; total: number; available: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const checkQuota = useCallback(async () => {
    if (!hasPremium) return;
    setLoading(true);
    try {
      // Implementation would call syncEngine.getQuotaInfo
      // For now return mock data
      setQuota({ used: 0, total: 15 * 1024 * 1024 * 1024, available: 15 * 1024 * 1024 * 1024 });
    } catch (error) {
      console.error('Failed to check quota:', error);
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

// Need to import React hooks
import { useState, useCallback, useEffect } from 'react';