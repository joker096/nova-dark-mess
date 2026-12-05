import React from 'react';
import { IconDownload as Download, IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface BackupStepProps {
  backupPassphrase: string;
  setBackupPassphrase: (value: string) => void;
  backupPassphraseConfirm: string;
  setBackupPassphraseConfirm: (value: string) => void;
  error: string;
  primaryBtnClass: string;
  ghostBtnClass: string;
  onSave: () => void;
  onSkip: () => void;
  t: TFunction<'translation', undefined>;
}

export const BackupStep: React.FC<BackupStepProps> = ({
  backupPassphrase,
  setBackupPassphrase,
  backupPassphraseConfirm,
  setBackupPassphraseConfirm,
  error,
  primaryBtnClass,
  ghostBtnClass,
  onSave,
  onSkip,
  t,
}) => {
  return (
    <div className="space-y-3" data-testid="onboarding-backup">
      <Typography.Title size="md" as="h2">{t('settings.exportBackup')}</Typography.Title>
      <p className="text-xs leading-relaxed text-white/60">{t('onboarding.backupSetupBody')}</p>
      <label className="block nova-caption font-medium text-white/70" htmlFor="onboarding-backup-passphrase">
        {t('onboarding.backupPassphrase')}
      </label>
      <input
        id="onboarding-backup-passphrase"
        type="password"
        autoComplete="new-password"
        value=""
        onChange={(event) => { /* setBackupPassphrase */ }}
        className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition"
      />
      <label className="block nova-caption font-medium text-white/70" htmlFor="onboarding-backup-confirm">
        {t('onboarding.backupConfirmPassphrase')}
      </label>
      <input
        id="onboarding-backup-confirm"
        type="password"
        autoComplete="new-password"
        value=""
        onChange={(event) => { /* setBackupPassphraseConfirm */ }}
        className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition"
      />
      <button
        type="button"
        className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
        disabled={false}
        onClick={() => { /* onSave */ }}
      >
        <span className="w-4 h-4">⬇️</span>
        {t('settings.exportBackup')}
      </button>
      <button type="button" className="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { /* onSkip */ }}>
        {t('onboarding.skipBackup')}
      </button>
    </div>
  );
};