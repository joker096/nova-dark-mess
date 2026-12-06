import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { loadAdPreferences, clearLocalAdPrefs, type LocalAdPreferences } from '../../../lib/ads/localAds';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface AdPreferencesSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdPreferencesSheet: React.FC<AdPreferencesSheetProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();
  const [adPrefs, setAdPrefs] = useState<LocalAdPreferences>(() => loadAdPreferences());
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAdPrefs(loadAdPreferences());
      setMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const readableAdId = (id: string) => {
    try {
      const parts = id.split('_');
      if (parts.length >= 2) return parts.slice(0, 2).join('_');
      return id;
    } catch {
      return id;
    }
  };

  const handleRestoreAd = (campaignId: string) => {
    setAdPrefs({ ...adPrefs, hiddenAds: adPrefs.hiddenAds.filter((id) => id !== campaignId) });
  };

  const handleUnblockAdvertiser = (advertiserId: string) => {
    setAdPrefs({ ...adPrefs, blockedAdvertisers: adPrefs.blockedAdvertisers.filter((id) => id !== advertiserId) });
  };

  const handleReset = () => {
    clearLocalAdPrefs();
    setAdPrefs({ hiddenAds: [], blockedAdvertisers: [], personalized: true });
    setMsg(t('settings.adsResetDone', { defaultValue: 'Ad settings reset on this device.' }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[var(--nova-surface)] rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="lg" as="h2">{t('settings.adPreferences')}</Typography.Title>
          <button onClick={onClose} className="p-2 rounded-xl text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition">
            <span className="w-5 h-5">✕</span>
          </button>
        </div>

        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">{t('settings.adsPrivacyHint')}</p>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <Typography.Label>{t('settings.adsHidden', { defaultValue: 'Hidden ads' })}</Typography.Label>
              <Typography.Caption color="muted">{0}</Typography.Caption>
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              <Typography.Caption color="muted" className="text-center py-4">{t('settings.noData', { defaultValue: 'Nothing stored yet' })}</Typography.Caption>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Typography.Label>{t('settings.adsBlocked', { defaultValue: 'Blocked advertisers' })}</Typography.Label>
              <Typography.Caption color="muted">{0}</Typography.Caption>
            </div>
            <Typography.Caption color="muted" className="text-center py-4">{t('settings.noData', { defaultValue: 'Nothing stored yet' })}</Typography.Caption>
          </div>

          <button
            type="button"
            onClick={() => { /* handleReset */ }}
            disabled={true}
            className="w-full py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-sm font-medium text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer disabled:opacity-35"
          >
            {t('settings.adsReset', { defaultValue: 'Reset ad settings' })}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-2 rounded-xl bg-[var(--nova-accent-color)] text-white font-medium hover:brightness-110 transition"
        >
          {t('common.close')}
        </button>
      </div>
    </div>
  );
};