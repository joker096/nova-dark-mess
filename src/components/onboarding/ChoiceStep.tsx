import React from 'react';
import { IconKey as KeyRound, IconUpload as Upload } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface ChoiceStepProps {
  setRestoreMethod: (method: 'phrase' | 'backup') => void;
  setError: (error: string) => void;
  setStep: (step: string) => void;
  optionCardClass: string;
  t: TFunction<'translation', undefined>;
}

export const ChoiceStep: React.FC<ChoiceStepProps> = ({
  setRestoreMethod,
  setError,
  setStep,
  optionCardClass,
  t,
}) => {
  return (
    <div className="space-y-3" data-testid="onboarding-choice">
      <Typography.Title size="md" as="h2">{t('onboarding.restoreOption')}</Typography.Title>
      <p className="text-xs leading-relaxed text-white/60">{t('onboarding.restoreOptionDesc')}</p>
      <button
        type="button"
        onClick={() => {
          setRestoreMethod('phrase');
          setError('');
          setStep('phrase');
        }}
        className={optionCardClass}
      >
        <span className="w-5 h-5 mt-0.5 text-[var(--nova-accent-color,#ff4e18)] shrink-0">🔑</span>
        <span>
          <span className="block text-sm font-semibold text-white">
            {t('onboarding.restoreTitle')}
          </span>
          <span className="block nova-caption text-white/55 mt-0.5">
            {t('onboarding.restoreBody')}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => {
          setRestoreMethod('backup');
          setError('');
          setStep('restoreBackup');
        }}
        className={optionCardClass}
      >
        <span className="w-5 h-5 mt-0.5 text-[var(--nova-accent-color,#ff4e18)] shrink-0">📁</span>
        <span>
          <span className="block text-sm font-semibold text-white">
            {t('settings.importBackup')}
          </span>
          <span className="block nova-caption text-white/55 mt-0.5">
            {t('onboarding.restoreBackupBody')}
          </span>
        </span>
      </button>
    </div>
  );
};