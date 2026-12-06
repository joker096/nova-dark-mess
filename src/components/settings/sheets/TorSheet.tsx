import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { loadPrivacyPrefs, savePrivacyPrefs, probeTor, shouldEmitCoverTraffic } from '../../../lib/network/privacyMode';
import type { TFunction } from 'i18next';

interface TorSheetProps {
  open: boolean;
  onClose: () => void;
  privacyPrefs: any;
  onPrivacyPrefsChange: (prefs: any) => void;
  torStatus: 'idle' | 'checking' | 'connected' | 'error';
  setTorStatus: React.Dispatch<React.SetStateAction<'idle' | 'checking' | 'connected' | 'error'>>;
  t: TFunction<'translation', undefined>;
}

export const TorSheet: React.FC<TorSheetProps> = ({
  open,
  onClose,
  privacyPrefs,
  onPrivacyPrefsChange,
  torStatus,
  setTorStatus,
  t,
}) => {
  if (!open) return null;

  const testTorConnection = async () => {
    setTorStatus('checking');
    const result = await probeTor(9050);
    setTorStatus(result.ok ? 'connected' : 'error');
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.tor')}
      description={t('settings.torDesc')}
      testId="settings-tor-sheet"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div>
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.torEnabled')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.torEnabledDesc')}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = { ...privacyPrefs, torEnabled: !privacyPrefs.torEnabled };
              onPrivacyPrefsChange(next);
              savePrivacyPrefs(next);
            }}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
              privacyPrefs.torEnabled ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
            }`}
          >
            <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${
              privacyPrefs.torEnabled ? 'translate-x-5' : 'translate-x-0'
            }`} />
          </button>
        </div>

        <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div>
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.coverTraffic')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.coverTrafficDesc')}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = { ...privacyPrefs, emitCoverTraffic: !shouldEmitCoverTraffic(privacyPrefs) };
              onPrivacyPrefsChange(next);
              savePrivacyPrefs(next);
            }}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
              shouldEmitCoverTraffic(privacyPrefs) ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
            }`}
          >
            <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${
              shouldEmitCoverTraffic(privacyPrefs) ? 'translate-x-5' : 'translate-x-0'
            }`} />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.testTorConnection')}</p>
              <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.testTorConnectionDesc')}</p>
            </div>
            <button
              type="button"
              onClick={testTorConnection}
              disabled={torStatus === 'checking'}
              className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
            >
              {torStatus === 'checking' ? t('settings.checking') : t('settings.testConnection')}
            </button>
          </div>
          {torStatus === 'connected' && (
            <p className="mt-2 text-green-400 text-sm">{t('settings.torConnected')}</p>
          )}
          {torStatus === 'error' && (
            <p className="mt-2 text-red-400 text-sm">{t('settings.torConnectionFailed')}</p>
          )}
        </div>
      </div>
    </SettingsSheet>
  );
};