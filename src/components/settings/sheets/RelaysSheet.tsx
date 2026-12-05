import React, { useState } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { loadPrivacyPrefs, savePrivacyPrefs, type PrivacyPrefs } from '../../../lib/network/privacyMode';
import { Avatar, Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface RelaysSheetProps {
  open: boolean;
  onClose: () => void;
  privacyPrefs: PrivacyPrefs;
  onPrivacyPrefsChange: (prefs: PrivacyPrefs) => void;
  t: TFunction<'translation', undefined>;
}

export const RelaysSheet: React.FC<RelaysSheetProps> = ({
  open,
  onClose,
  privacyPrefs,
  onPrivacyPrefsChange,
  t,
}) => {
  if (!open) return null;

  const [newRelayUrl, setNewRelayUrl] = useState('');
  const [newRelayOperator, setNewRelayOperator] = useState('');

  const addRelay = () => {
    if (!newRelayUrl.trim() || !newRelayOperator.trim()) return;
    const updated = {
      ...privacyPrefs,
      relayEndpoints: [
        ...(privacyPrefs.relayEndpoints || []),
        { id: `relay_${Date.now()}`, url: newRelayUrl, operator: newRelayOperator },
      ],
    };
    onPrivacyPrefsChange(updated);
    savePrivacyPrefs(updated);
    setNewRelayUrl('');
    setNewRelayOperator('');
  };

  const removeRelay = (id: string) => {
    const updated = {
      ...privacyPrefs,
      relayEndpoints: (privacyPrefs.relayEndpoints || []).filter((r) => r.id !== id),
    };
    onPrivacyPrefsChange(updated);
    savePrivacyPrefs(updated);
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.relays')}
      description={t('settings.relaysDesc')}
      testId="settings-relays-sheet"
    >
      <div className="space-y-3">
        <div className="space-y-2">
          <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
            {t('settings.addRelay')}
          </Typography.Overline>
          <input
            type="url"
            value={newRelayUrl}
            onChange={(e) => setNewRelayUrl(e.target.value)}
            placeholder={t('settings.relayUrlPlaceholder', 'https://relay.example.com')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
          />
          <input
            type="text"
            value={newRelayOperator}
            onChange={(e) => setNewRelayOperator(e.target.value)}
            placeholder={t('settings.relayOperatorPlaceholder', 'Operator Name')}
            className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
          />
          <button
            type="button"
            onClick={addRelay}
            disabled={!newRelayUrl.trim() || !newRelayOperator.trim()}
            className="w-full py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
          >
            {t('settings.addRelayBtn')}
          </button>
        </div>

        <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
          {t('settings.currentRelays')}
        </Typography.Overline>
        {(privacyPrefs.relayEndpoints || []).length === 0 ? (
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.noRelays')}</Typography.Caption>
        ) : (
          <div className="space-y-2">
            {(privacyPrefs.relayEndpoints || []).map((relay) => (
              <div
                key={relay.id}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <div className="flex items-center gap-3">
                  <Avatar name="RL" size={40} forceInitials />
                  <div>
                    <p className="font-medium text-[var(--nova-text-primary)] truncate">{relay.operator}</p>
                    <p className="nova-caption text-[var(--nova-text-muted)] truncate">{relay.url}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeRelay(relay.id)}
                  className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                  aria-label={t('settings.removeRelay')}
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