import React, { useState } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import type { BotManifest } from '../../../lib/bots/types';

interface InstallFromFileSheetProps {
  open: boolean;
  onClose: () => void;
  fileManifest: BotManifest | null;
  setFileManifest: React.Dispatch<React.SetStateAction<BotManifest | null>>;
  fileError: string | null;
  setFileError: React.Dispatch<React.SetStateAction<string | null>>;
  onFileSelect: (file: File) => void;
  onInstallFileBot: () => void;
  t: TFunction<'translation', undefined>;
}

export const InstallFromFileSheet: React.FC<InstallFromFileSheetProps> = ({
  open,
  onClose,
  fileManifest,
  setFileManifest,
  fileError,
  setFileError,
  onFileSelect,
  onInstallFileBot,
  t,
}) => {
  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (parsed.id && parsed.name && parsed.version) {
          setFileManifest(parsed as BotManifest);
          setFileError(null);
        } else {
          setFileError(t('settings.invalidManifest'));
        }
      } catch {
        setFileError(t('settings.invalidJson'));
      }
    };
    reader.readAsText(file);
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.installFromFile')}
      description={t('settings.installFromFileDesc')}
      testId="settings-install-from-file-sheet"
    >
      <div className="space-y-3">
        {fileError && (
          <div className="p-2 rounded-lg bg-red-500/20 text-red-400 text-xs text-center">{fileError}</div>
        )}

        <div className="space-y-3">
          <div>
            <Typography.Label className="block nova-caption font-medium text-[var(--nova-text-tertiary)] mb-1">{t('settings.manifestFile')}</Typography.Label>
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
            />
          </div>

          {fileManifest && (
            <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <p className="font-semibold text-[var(--nova-text-primary)]">{fileManifest.name}</p>
              <p className="nova-caption text-[var(--nova-text-muted)] font-mono">{fileManifest.id} v{fileManifest.version}</p>
              <p className="nova-caption text-[var(--nova-text-secondary)] mt-1">{fileManifest.description}</p>
            </div>
          )}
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
            onClick={onInstallFileBot}
            disabled={!fileManifest}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
          >
            {t('settings.installBot')}
          </button>
        </div>
      </div>
    </SettingsSheet>
  );
};