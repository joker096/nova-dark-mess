import React, { useState } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface DevRegistrySheetProps {
  open: boolean;
  onClose: () => void;
  devName: string;
  setDevName: React.Dispatch<React.SetStateAction<string>>;
  devUsername: string;
  setDevUsername: React.Dispatch<React.SetStateAction<string>>;
  devDesc: string;
  setDevDesc: React.Dispatch<React.SetStateAction<string>>;
  devCreating: boolean;
  devError: string | null;
  onCreateDevBot: () => void;
  t: TFunction<'translation', undefined>;
}

export const DevRegistrySheet: React.FC<DevRegistrySheetProps> = ({
  open,
  onClose,
  devName,
  setDevName,
  devUsername,
  setDevUsername,
  devDesc,
  setDevDesc,
  devCreating,
  devError,
  onCreateDevBot,
  t,
}) => {
  if (!open) return null;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.developerRegistry')}
      description={t('settings.developerRegistryDesc')}
      testId="settings-dev-registry-sheet"
    >
      <div className="space-y-3">
        {devError && (
          <div className="p-2 rounded-lg bg-red-500/20 text-red-400 text-xs text-center">{devError}</div>
        )}

        <div className="space-y-3">
          <div>
            <Typography.Label className="block nova-caption font-medium text-[var(--nova-text-tertiary)] mb-1">{t('settings.botName')}</Typography.Label>
            <input
              type="text"
              value={devName}
              onChange={(e) => setDevName(e.target.value)}
              placeholder={t('settings.botNamePlaceholder')}
              className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
            />
          </div>
          <div>
            <Typography.Label className="block nova-caption font-medium text-[var(--nova-text-tertiary)] mb-1">{t('settings.botUsername')}</Typography.Label>
            <div className="flex items-center gap-2">
              <span className="text-[var(--nova-text-secondary)] px-3 py-2 rounded-lg bg-[var(--nova-overlay-weak)] font-mono text-sm">@</span>
              <input
                type="text"
                value={devUsername}
                onChange={(e) => setDevUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                placeholder={t('settings.botUsernamePlaceholder')}
                className="flex-1 px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
              />
            </div>
          </div>
          <div>
            <Typography.Label className="block nova-caption font-medium text-[var(--nova-text-tertiary)] mb-1">{t('settings.botDescription')}</Typography.Label>
            <textarea
              value={devDesc}
              onChange={(e) => setDevDesc(e.target.value)}
              placeholder={t('settings.botDescriptionPlaceholder')}
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)] resize-none"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--nova-border)] flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onCreateDevBot}
            disabled={devCreating || !devName || !devUsername}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
          >
            {devCreating ? t('settings.creating') : t('settings.createBot')}
          </button>
        </div>
      </div>
    </SettingsSheet>
  );
};