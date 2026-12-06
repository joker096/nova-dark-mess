import React, { useState } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import { loadPrivacyPrefs, savePrivacyPrefs, type PrivacyPrefs } from '../../../lib/network/privacyMode';
import type { TFunction } from 'i18next';

interface TurnSheetProps {
  open: boolean;
  onClose: () => void;
  privacyPrefs: PrivacyPrefs;
  onPrivacyPrefsChange: (prefs: PrivacyPrefs) => void;
  t: TFunction<'translation', undefined>;
}

export const TurnSheet: React.FC<TurnSheetProps> = ({
  open,
  onClose,
  privacyPrefs,
  onPrivacyPrefsChange,
  t,
}) => {
  if (!open) return null;

  const [newTurnServerUrl, setNewTurnServerUrl] = useState('');
  const [newTurnServerUsername, setNewTurnServerUsername] = useState('');
  const [newTurnServerPassword, setNewTurnServerPassword] = useState('');
  const [newTurnServerRealm, setNewTurnServerRealm] = useState('');

  const addTurnServer = () => {
    if (!newTurnServerUrl.trim()) return;
    const updated = {
      ...privacyPrefs,
      turnServers: [
        ...(privacyPrefs.turnServers || []),
        {
          urls: newTurnServerUrl,
          username: newTurnServerUsername || undefined,
          credential: newTurnServerPassword || undefined,
          realm: newTurnServerRealm || undefined,
        },
      ],
    };
    onPrivacyPrefsChange(updated);
    savePrivacyPrefs(updated);
    setNewTurnServerUrl('');
    setNewTurnServerUsername('');
    setNewTurnServerPassword('');
    setNewTurnServerRealm('');
  };

  const removeTurnServer = (index: number) => {
    const updated = {
      ...privacyPrefs,
      turnServers: (privacyPrefs.turnServers || []).filter((_, i) => i !== index),
    };
    onPrivacyPrefsChange(updated);
    savePrivacyPrefs(updated);
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.turnServers')}
      description={t('settings.turnServersDesc')}
      testId="settings-turn-sheet"
    >
      <div className="space-y-3">
        <div className="space-y-2">
          <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
            {t('settings.addTurnServer')}
          </Typography.Overline>
          <input
            type="url"
            value={newTurnServerUrl}
            onChange={(e) => setNewTurnServerUrl(e.target.value)}
            placeholder={t('settings.turnServerUrlPlaceholder', 'turn:server.example.com:3478')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
          />
          <input
            type="text"
            value={newTurnServerUsername}
            onChange={(e) => setNewTurnServerUsername(e.target.value)}
            placeholder={t('settings.turnServerUsernamePlaceholder', 'Username (optional)')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
          />
          <input
            type="password"
            value={newTurnServerPassword}
            onChange={(e) => setNewTurnServerPassword(e.target.value)}
            placeholder={t('settings.turnServerPasswordPlaceholder', 'Password (optional)')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
          />
          <input
            type="text"
            value={newTurnServerRealm}
            onChange={(e) => setNewTurnServerRealm(e.target.value)}
            placeholder={t('settings.turnServerRealmPlaceholder', 'Realm (optional)')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
          />
          <button
            type="button"
            onClick={addTurnServer}
            disabled={!newTurnServerUrl.trim()}
            className="w-full py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
          >
            {t('settings.addTurnServerBtn')}
          </button>
        </div>

        <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
          {t('settings.currentTurnServers')}
        </Typography.Overline>
        {(privacyPrefs.turnServers || []).length === 0 ? (
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.noTurnServers')}</Typography.Caption>
        ) : (
          <div className="space-y-2">
            {(privacyPrefs.turnServers || []).map((server, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--nova-text-primary)] truncate">{server.urls}</p>
                    {server.username && <p className="nova-caption text-[var(--nova-text-muted)]">{server.username}</p>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeTurnServer(index)}
                  className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                  aria-label={t('settings.removeTurnServer')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </SettingsSheet>
  );
};