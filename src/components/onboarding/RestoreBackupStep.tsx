import React from 'react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface RestoreBackupStepProps {
  backupFile: File | null;
  setBackupFile: (file: File | null) => void;
  backupPassphrase: string;
  setBackupPassphrase: (value: string) => void;
  error: string;
  primaryBtnClass: string;
  onRestore: () => void;
  t: TFunction<'translation', undefined>;
}

export const RestoreBackupStep: React.FC<RestoreBackupStepProps> = ({
  backupFile,
  setBackupFile,
  backupPassphrase,
  setBackupPassphrase,
  error,
  primaryBtnClass,
  onRestore,
  t,
}) => {
  return (
    <div className="space-y-3" data-testid="onboarding-restore-backup">
      <Typography.Title size="md" as="h2">{t('settings.importBackup')}</Typography.Title>
      <p className="text-xs leading-relaxed text-white/60">{t('onboarding.restoreBackupBody')}</p>
      <label className="block nova-caption font-medium text-white/70" htmlFor="onboarding-backup-file">
        {t('onboarding.backupFileLabel')}
      </label>
      <input
        id="onboarding-backup-file"
        type="file"
        accept=".nova-backup"
        aria-label={t('onboarding.backupFileLabel')}
        onChange={(event) => {
          setBackupFile(event.target.files?.[0] ?? null);
          // setError('');
        }}
        className="w-full text-xs text-white/70 file:mr-3 file:rounded-xl file:border file:border-white/10 file:bg-white/[0.05] file:px-3 file:py-2 file:text-xs file:text-white/80"
      />
      <label className="block nova-caption font-medium text-white/70" htmlFor="onboarding-restore-passphrase">
        {t('onboarding.backupPassphrase')}
      </label>
      <input
        id="onboarding-restore-passphrase"
        type="password"
        autoComplete="new-password"
        value=""
        onChange={(event) => { /* setBackupPassphrase */ }}
        className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition"
      />
      <button
        type="button"
        className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
        disabled={false}
        onClick={() => { /* onRestore */ }}
      >
        {t('settings.importBackup')}
      </button>
    </div>
  );
};