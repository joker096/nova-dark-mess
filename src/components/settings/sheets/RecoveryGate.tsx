import React, { useState } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { LazyMedia } from '@/components/LazyMedia';
import { useSecurity } from '../../../hooks/useSecurity';
import type { TFunction } from 'i18next';

interface RecoveryGateProps {
  open: boolean;
  onClose: () => void;
  identity: any;
  t: TFunction<'translation', undefined>;
}

export const RecoveryGate: React.FC<RecoveryGateProps> = ({
  open,
  onClose,
  identity,
  t,
}) => {
  if (!open) return null;

  const { exportEncryptedBackup, importEncryptedBackup, clearLocalEncryptedData, secureStorage } = useSecurity();
  const [showPhrase, setShowPhrase] = useState(false);

  const seedWords = identity?.mnemonic?.split(' ') ?? [];
  const showSeed = showPhrase && seedWords.length > 0;

  const handleCopy = () => {
    if (seedWords.length > 0) {
      navigator.clipboard.writeText(seedWords.join(' '));
    }
  };

  const handleConfirm = () => {
    setShowPhrase(true);
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.showSeedPhrase')}
      testId="settings-recovery-gate"
    >
      <div className="space-y-3">
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <p className="font-semibold text-amber-300">{t('settings.recoveryWarning')}</p>
          </div>
          <p className="text-sm text-amber-200">{t('settings.recoveryWarningDesc')}</p>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm"
        >
          {t('settings.confirmRecovery')}
        </button>

        {showSeed && (
          <div className="p-3 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.seedPhrase')}</p>
              <button
                type="button"
                onClick={handleCopy}
                className="px-2 py-1 rounded-lg bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] font-medium nova-caption hover:bg-[var(--nova-accent-color)]/30 transition"
              >
                {t('common.copy')}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {seedWords.map((word: string, idx: number) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] font-mono text-sm text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)]"
                >
                  {idx + 1}. {word}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </SettingsSheet>
  );
};