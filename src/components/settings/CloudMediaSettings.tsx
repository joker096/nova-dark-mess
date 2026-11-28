/**
 * Cloud Media Settings Component
 * UI for managing cloud media sync settings (Premium only)
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useCloudMediaSettings, useCloudStorageQuota } from '../../lib/cloud/premium';
import { syncEngine, getQuotaInfo } from '../../lib/cloud/syncEngine';
import { CloudProvider } from '../../lib/cloud/crypto';
import { NovaButton } from '../../lib/ui/NovaButton';
import { NovaToggle } from '../../lib/ui/NovaToggle';
import { NovaSelect } from '../../lib/ui/NovaSelect';
import { NovaCard } from '../../lib/ui/NovaCard';
import { NovaTooltip } from '../../lib/ui/NovaTooltip';
import { 
  IconCloud as Cloud, 
  IconCloudUpload as CloudUpload, 
  IconCloudDownload as CloudDownload,
  IconCloudCheck as CloudCheck,
  IconCloudOff as CloudOff,
  IconSettings as Settings,
  IconLock as Lock,
  IconInfoCircle as InfoCircle,
  IconChevronRight as ChevronRight,
  IconRefresh as Refresh,
  IconTrash as Trash,
  IconExternalLink as ExternalLink,
} from '@tabler/icons-react';

const PROVIDER_OPTIONS: { value: CloudProvider; label: string; icon: React.ReactNode; description: string }[] = [
  {
    value: 'google',
    label: 'Google Drive',
    icon: <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.7c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23c4.42 0 7.99-1.73 10.18-4.12l-3.57-2.7c-1.79 1.58-4.11 2.52-6.76 2.52-4.39 0-7.94-3.07-8.85-7.07l-3.77 2.75C5.35 19.52 9.24 22 13.5 22c4.41 0 8.13-1.94 10.61-4.88l-3.27-2.7C13.5 17.47 11.26 16 12 16c-1.66 0-3.14.56-4.27 1.52l-3.89-2.8C8.31 11.09 9.53 8.36 12 8.36c3.48 0 6.36 2.27 7.36 5.27l3.68-2.66C19.08 8.8 15.84 6.5 12 6.5c-4.79 0-8.76 3.16-10.28 7.33l3.78 2.76c.84-2.24 2.91-3.96 5.76-3.96 3.25 0 5.95 2.24 6.76 5.21l3.5-2.74c-2.63-2.28-6.38-3.56-10.57-3.56z"/></svg>,
    description: '15 GB free, integrated with Google account'
  },
  {
    value: 'onedrive',
    label: 'OneDrive',
    icon: <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#0078D4" d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.5 7.5h-4v4h-1v-4h-4v-1h4V7h1v4h4v1z"/></svg>,
    description: '5 GB free, integrated with Microsoft account'
  },
  {
    value: 'dropbox',
    label: 'Dropbox',
    icon: <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#0061FF" d="M19.5 3.5H4.5C3.12 3.5 3 3.62 3 4.99v14.02c0 1.37.12 1.49.5.5h15c.38 0 .5-.12.5-.5V4.99c0-1.37-.12-1.49-.5-.5zM9.5 9.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm6 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z"/></svg>,
    description: '2 GB free, cross-platform sync'
  },
];

export const CloudMediaSettings: React.FC = () => {
  const { t } = useLanguage();
  const { 
    hasPremium, 
    isLoading, 
    features, 
    isEnabled, 
    upgradeUrl,
    toggleSync,
    toggleBackup,
    toggleAutoBackup,
    selectProvider,
  } = useCloudMediaSettings();
  const { quota, loading: quotaLoading, checkQuota } = useCloudStorageQuota();
  
  const [selectedProvider, setSelectedProvider] = useState<CloudProvider>('google');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  useEffect(() => {
    // Load saved provider preference
    // const saved = localStorage.getItem('cloudMediaProvider');
    // if (saved) setSelectedProvider(saved as CloudProvider);
  }, []);

  const handleProviderChange = useCallback(async (provider: CloudProvider) => {
    setSelectedProvider(provider);
    // localStorage.setItem('cloudMediaProvider', provider);
    if (hasPremium) {
      await selectProvider(provider);
    } else {
      setShowUpgradeModal(true);
    }
  }, [hasPremium, selectProvider]);

  const handleSyncToggle = useCallback(async (enabled: boolean) => {
    if (!hasPremium) {
      setShowUpgradeModal(true);
      return;
    }
    setIsSyncing(true);
    try {
      await toggleSync(enabled);
    } finally {
      setIsSyncing(false);
    }
  }, [hasPremium, toggleSync]);

  const handleBackupToggle = useCallback(async (enabled: boolean) => {
    if (!hasPremium) {
      setShowUpgradeModal(true);
      return;
    }
    await toggleBackup(enabled);
  }, [hasPremium, toggleBackup]);

  const handleAutoBackupToggle = useCallback(async (enabled: boolean) => {
    if (!hasPremium) {
      setShowUpgradeModal(true);
      return;
    }
    await toggleAutoBackup(enabled);
  }, [hasPremium, toggleAutoBackup]);

  const handleSyncNow = useCallback(async () => {
    if (!hasPremium) {
      setShowUpgradeModal(true);
      return;
    }
    // Trigger manual sync
    // await syncEngine.syncChannel({ channelId: 'current', provider: selectedProvider, direction: 'both' });
    // setLastSync(new Date());
  }, [hasPremium, selectedProvider]);

  const handleQuotaCheck = useCallback(async () => {
    await checkQuota();
  }, [checkQuota]);

  if (!hasPremium) {
    return (
      <NovaCard className="p-6">
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-[var(--nova-accent-color)]/10 flex items-center justify-center">
            <Lock className="w-10 h-10 text-[var(--nova-accent-color)]" />
          </div>
          <h3 className="text-xl font-semibold text-[var(--nova-text-primary)] mb-2">
            {t('settings.cloudMedia.premiumRequired')}
          </h3>
          <p className="text-[var(--nova-text-secondary)] mb-6 max-w-md mx-auto">
            {t('settings.cloudMedia.premiumDescription')}
          </p>
          <NovaButton 
            onClick={() => { window.location.href = upgradeUrl; }}
            className="w-full sm:w-auto"
            size="lg"
          >
            <Lock className="w-4 h-4 mr-2" />
            {t('settings.cloudMedia.upgradeToPremium')}
          </NovaButton>
        </div>
      </NovaCard>
    );
  }

  return (
    <div className="space-y-6">
      {/* Provider Selection */}
      <NovaCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/10 flex items-center justify-center">
              <Cloud className="w-5 h-5 text-[var(--nova-accent-color)]" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[var(--nova-text-primary)]">
                {t('settings.cloudMedia.provider')}
              </h3>
              <p className="text-[var(--nova-text-secondary)] text-sm">
                {t('settings.cloudMedia.providerDescription')}
              </p>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PROVIDER_OPTIONS.map((provider) => (
            <button
              key={provider.value}
              onClick={() => handleProviderChange(provider.value)}
              className={`relative p-4 rounded-xl border-2 transition-all ${
                selectedProvider === provider.value
                  ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/5'
                  : 'border-[var(--nova-border-color)] hover:border-[var(--nova-accent-color)]/50'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-[var(--nova-surface-raised)] flex items-center justify-center">
                  {provider.icon}
                </div>
                <div>
                  <p className="font-medium text-[var(--nova-text-primary)]">{provider.label}</p>
                  <p className="text-[var(--nova-text-muted)] text-xs">{provider.description}</p>
                </div>
              </div>
              {selectedProvider === provider.value && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </NovaCard>

      {/* Sync Controls */}
      <NovaCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/10 flex items-center justify-center">
              <CloudUpload className="w-5 h-5 text-[var(--nova-accent-color)]" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[var(--nova-text-primary)]">
                {t('settings.cloudMedia.sync')}
              </h3>
              <p className="text-[var(--nova-text-secondary)] text-sm">
                {t('settings.cloudMedia.syncDescription')}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <NovaToggle
            checked={isEnabled}
            onChange={handleSyncToggle}
            disabled={isSyncing || !hasPremium}
            label={t('settings.cloudMedia.enableSync')}
            description={t('settings.cloudMedia.enableSyncDescription')}
          />

          {isEnabled && (
            <div className="space-y-3 pt-2 border-t border-[var(--nova-border-color)]">
              <NovaToggle
                checked={false} // settings.cloudMediaBackup
                onChange={handleBackupToggle}
                disabled={!hasPremium}
                label={t('settings.cloudMedia.backup')}
                description={t('settings.cloudMedia.backupDescription')}
              />

              <NovaToggle
                checked={false} // settings.cloudMediaAutoBackup
                onChange={handleAutoBackupToggle}
                disabled={!hasPremium}
                label={t('settings.cloudMedia.autoBackup')}
                description={t('settings.cloudMedia.autoBackupDescription')}
              />

              <NovaSelect
                value={selectedProvider}
                onChange={handleProviderChange}
                disabled={!hasPremium}
                label={t('settings.cloudMedia.provider')}
                options={PROVIDER_OPTIONS.map(p => ({ value: p.value, label: p.label }))}
              />

              <div className="flex gap-2">
                <NovaButton
                  onClick={handleSyncNow}
                  disabled={isSyncing || !hasPremium}
                  className="flex-1"
                  icon={<Refresh className="w-4 h-4" />}
                >
                  {t('settings.cloudMedia.syncNow')}
                </NovaButton>
                <NovaButton
                  variant="outline"
                  onClick={() => checkQuota()}
                  disabled={quotaLoading}
                  icon={<Refresh className="w-4 h-4" />}
                >
                  {t('settings.cloudMedia.checkQuota')}
                </NovaButton>
              </div>
            </div>
          )}
        </div>
      </NovaCard>

      {/* Quota Info */}
      <NovaCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/10 flex items-center justify-center">
              <IconDownload className="w-5 h-5 text-[var(--nova-accent-color)]" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[var(--nova-text-primary)]">
                {t('settings.cloudMedia.quota')}
              </h3>
              <p className="text-[var(--nova-text-secondary)] text-sm">
                {t('settings.cloudMedia.quotaDescription')}
              </p>
            </div>
          </div>
          {quota && quota.warning && (
            <NovaTooltip label={t('settings.cloudMedia.quotaWarning')}>
              <div className="w-6 h-6 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c.86.63 2.25.19 2.34-.91l1.7-5.48c.09-.62-.38-1.2-.97-1.2H3.22c-.6 0-1.08.58-.98 1.2L3 18.5c-.09.62.38 1.2 1 .2l7.5-4.5c.5-.23 1.13-.09 1.52.32l.2.2c.16.16.38.24.6.24h.01c.22 0 .44-.08.6-.24l.2-.2c.39-.41.92-.58 1.52-.32l7.5-4.5c.5-.23 1.13-.09 1.52.32l.2.2c.16.16.38.24.6.24h.01z" />
                </svg>
              </div>
            </NovaTooltip>
          )}
        </div>

        {quotaLoading ? (
          <div className="flex items-center justify-center py-8">
            <svg className="animate-spin h-8 w-8 text-[var(--nova-accent-color)]" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : quota ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--nova-text-secondary)]">{t('settings.cloudMedia.quotaUsed')}</span>
              <span className="font-medium text-[var(--nova-text-primary)]">
                {(quota.used / 1024 / 1024 / 1024).toFixed(2)} GB / {(quota.total / 1024 / 1024 / 1024).toFixed(2)} GB
              </span>
            </div>
            <div className="w-full h-2 bg-[var(--nova-surface-raised)] rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  quota.critical ? 'bg-red-500' : quota.warning ? 'bg-yellow-500' : 'bg-[var(--nova-accent-color)]'
                }`}
                style={{ width: `${Math.min(quota.percentage, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--nova-text-muted)]">
              <span>{t('settings.cloudMedia.quotaAvailable')}: {(quota.available / 1024 / 1024 / 1024).toFixed(2)} GB</span>
              <span>{quota.percentage.toFixed(1)}% {t('settings.cloudMedia.quotaUsed')}</span>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-[var(--nova-text-muted)]">
            {t('settings.cloudMedia.quotaUnavailable')}
          </div>
        )}
      </NovaCard>

      {/* Sync Status */}
      <NovaCard className="p-4">
        <h3 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">
          {t('settings.cloudMedia.syncStatus')}
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[var(--nova-surface-raised)] text-center">
            <div className="text-2xl font-bold text-[var(--nova-text-primary)]">0</div>
            <div className="text-sm text-[var(--nova-text-secondary)] mt-1">{t('settings.cloudMedia.syncedFiles')}</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--nova-surface-raised)] text-center">
            <div className="text-2xl font-bold text-[var(--nova-text-primary)]">0 MB</div>
            <div className="text-sm text-[var(--nova-text-secondary)] mt-1">{t('settings.cloudMedia.syncedSize')}</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--nova-surface-raised)] text-center">
            <div className="text-2xl font-bold text-[var(--nova-text-primary)]">
              {lastSync ? lastSync.toLocaleString() : t('settings.cloudMedia.never')}
            </div>
            <div className="text-sm text-[var(--nova-text-secondary)] mt-1">{t('settings.cloudMedia.lastSync')}</div>
          </div>
        </div>
      </NovaCard>

      {/* Info Section */}
      <NovaCard className="p-4 border border-[var(--nova-border-color)]">
        <div className="flex gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/10 flex items-center justify-center flex-shrink-0">
            <InfoCircle className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <div className="text-sm text-[var(--nova-text-secondary)] space-y-1">
            <p><strong>{t('settings.cloudMedia.howItWorks')}</strong></p>
            <p>{t('settings.cloudMedia.howItWorksDescription')}</p>
            <p><strong>{t('settings.cloudMedia.security')}</strong></p>
            <p>{t('settings.cloudMedia.securityDescription')}</p>
            <p><strong>{t('settings.cloudMedia.privacy')}</strong></p>
            <p>{t('settings.cloudMedia.privacyDescription')}</p>
          </div>
        </div>
      </NovaCard>
    </div>
  );
};

export default CloudMediaSettings;