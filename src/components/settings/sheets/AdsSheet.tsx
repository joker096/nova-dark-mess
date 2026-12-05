import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { loadAdPreferences, clearLocalAdPrefs, restoreHiddenAd, unblockAdvertiser, type LocalAdPreferences } from '../../../lib/ads/localAds';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface AdsSheetProps {
  open: boolean;
  onClose: () => void;
  adPrefs: LocalAdPreferences;
  setAdPrefs: React.Dispatch<React.SetStateAction<LocalAdPreferences>>;
  adPrefsMsg: string | null;
  setAdPrefsMsg: React.Dispatch<React.SetStateAction<string | null>>;
  t: TFunction<'translation', undefined>;
}

export const AdsSheet: React.FC<AdsSheetProps> = ({
  open,
  onClose,
  adPrefs,
  setAdPrefs,
  adPrefsMsg,
  setAdPrefsMsg,
  t,
}) => {
  if (!open) return null;

  const toggleBlocked = (id: string) => {
    if (adPrefs.blockedAdvertisers.includes(id)) {
      unblockAdvertiser(id);
    } else {
      setAdPrefs((prev) => ({
        ...prev,
        blockedAdvertisers: [...prev.blockedAdvertisers, id],
      }));
    }
    setAdPrefsMsg(t('settings.adUpdated'));
    setTimeout(() => setAdPrefsMsg(null), 2000);
  };

  const handleRestoreHidden = (id: string) => {
    restoreHiddenAd(id);
    setAdPrefsMsg(t('settings.adRestored'));
    setTimeout(() => setAdPrefsMsg(null), 2000);
  };

  const handleClearAll = () => {
    clearLocalAdPrefs();
    setAdPrefs(loadAdPreferences());
    setAdPrefsMsg(t('settings.adsCleared'));
    setTimeout(() => setAdPrefsMsg(null), 2000);
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.ads')}
      description={t('settings.adsDesc')}
      testId="settings-ads-sheet"
    >
      <div className="space-y-3">
        {adPrefsMsg && (
          <div className="p-2 rounded-lg bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-xs text-center">{adPrefsMsg}</div>
        )}

        <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div>
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.personalizedAds')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.personalizedAdsDesc')}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAdPrefs((prev) => ({ ...prev, personalized: !prev.personalized }));
            }}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
              adPrefs.personalized ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
            }`}
          >
            <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${
              adPrefs.personalized ? 'translate-x-5' : 'translate-x-0'
            }`} />
          </button>
        </div>

        <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
          {t('settings.blockedAdvertisers')}
        </Typography.Overline>
        {adPrefs.blockedAdvertisers.length === 0 ? (
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.noBlockedAdvertisers')}</Typography.Caption>
        ) : (
          <div className="space-y-2">
            {adPrefs.blockedAdvertisers.map((id) => (
              <div
                key={id}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <Typography.Caption className="font-mono text-[var(--nova-text-primary)]">{id}</Typography.Caption>
                <button
                  type="button"
                  onClick={() => toggleBlocked(id)}
                  className="px-2 py-1 rounded-lg bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] font-medium nova-caption hover:bg-[var(--nova-accent-color)]/30 transition"
                >
                  {t('settings.unblock')}
                </button>
              </div>
            ))}
          </div>
        )}

        <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
          {t('settings.hiddenAds')}
        </Typography.Overline>
        {adPrefs.hiddenAds.length === 0 ? (
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.noHiddenAds')}</Typography.Caption>
        ) : (
          <div className="space-y-2">
            {adPrefs.hiddenAds.map((id) => (
              <div
                key={id}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <Typography.Caption className="font-mono text-[var(--nova-text-primary)]">{id}</Typography.Caption>
                <button
                  type="button"
                  onClick={() => handleRestoreHidden(id)}
                  className="px-2 py-1 rounded-lg bg-green-500/20 text-green-400 font-medium nova-caption hover:bg-green-500/30 transition"
                >
                  {t('settings.restore')}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--nova-border)]">
          <button
            type="button"
            onClick={handleClearAll}
            className="w-full py-2 rounded-lg bg-red-500/20 text-red-400 font-semibold text-sm hover:bg-red-500/30 transition"
          >
            {t('settings.clearAllAdData')}
          </button>
        </div>
      </div>
    </SettingsSheet>
  );
};