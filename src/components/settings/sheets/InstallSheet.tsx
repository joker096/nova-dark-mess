import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface InstallSheetProps {
  open: boolean;
  onClose: () => void;
  installingBot: { manifest: any; granted: any[] } | null;
  installError: string | null;
  onGrantPermissions: () => void;
  onCancelInstall: () => void;
  t: TFunction<'translation', undefined>;
}

export const InstallSheet: React.FC<InstallSheetProps> = ({
  open,
  onClose,
  installingBot,
  installError,
  onGrantPermissions,
  onCancelInstall,
  t,
}) => {
  if (!open || !installingBot) return null;

  const manifest = installingBot.manifest;
  const granted = installingBot.granted;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.installingBot', { name: manifest.name })}
      testId="settings-install-sheet"
    >
      <div className="space-y-3">
        <div className="p-4 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
          <p className="font-semibold text-[var(--nova-text-primary)]">{manifest.name}</p>
          <p className="nova-caption text-[var(--nova-text-muted)] font-mono mt-0.5">{manifest.id}</p>
          <p className="nova-caption text-[var(--nova-text-secondary)] mt-2">{manifest.description}</p>
        </div>

        {installError && (
          <div className="p-2 rounded-lg bg-red-500/20 text-red-400 text-xs text-center">{installError}</div>
        )}

        <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
          {t('settings.permissionsRequired')}
        </Typography.Overline>
        <div className="space-y-2">
          {(granted.length > 0 ? granted : manifest.permissions).map((permission: string) => (
            <div
              key={permission}
              className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
            >
              <Typography.Caption className="font-mono text-[var(--nova-text-secondary)]">{permission}</Typography.Caption>
              <span className={`w-2 h-2 rounded-full ${granted.includes(permission) ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-[var(--nova-border)] flex gap-2">
          <button
            type="button"
            onClick={onCancelInstall}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onGrantPermissions}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm hover:opacity-90"
          >
            {t('settings.grantPermissions')}
          </button>
        </div>
      </div>
    </SettingsSheet>
  );
};