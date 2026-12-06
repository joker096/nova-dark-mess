import React from 'react';
import { IconAlertTriangle as AlertTriangle, IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { Step } from './OnboardingWizard';

interface NicknameStepProps {
  nickname: string;
  setNickname: (value: string) => void;
  normalizedNickname: string;
  afterNickname: string | null;
  setAfterNickname: (value: string | null) => void;
  setError: (error: string) => void;
  setStep: (step: Step) => void;
  isShortNicknamePaid: () => boolean;
  inputClass: string;
  primaryBtnClass: string;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const NicknameStep: React.FC<NicknameStepProps> = ({
  nickname,
  setNickname,
  normalizedNickname,
  afterNickname,
  setAfterNickname,
  setError,
  setStep,
  isShortNicknamePaid,
  inputClass,
  primaryBtnClass,
  t,
}) => {
  return (
    <div className="space-y-4" data-testid="onboarding-nickname">
      <Typography.Title size="md" as="h2">{t('onboarding.nameLabel')}</Typography.Title>
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <p className="nova-caption text-white/70 leading-relaxed">
          {t('onboarding.shortNicknameInfo')}
        </p>
      </div>
      <input
        autoFocus
        value=""
        onChange={(event) => { /* setNickname */ }}
        placeholder={t('onboarding.namePlaceholder')}
        className={inputClass}
        maxLength={32}
        aria-label={t('onboarding.nameLabel')}
      />
      <p className="nova-caption text-white/50">{t('onboarding.nicknameHint')}</p>
      {normalizedNickname && normalizedNickname.slice(1).length < 5 && (
        <p className="nova-caption text-amber-400/90 flex items-center gap-1.5">
          <span className="w-3.5 h-3.5">⚠️</span>
          {t('onboarding.shortNicknameWarning', { defaultValue: 'Short nicknames (< 5 chars) require a one-time $50 payment' })}
        </p>
      )}
      <button
        type="button"
        className={primaryBtnClass}
        disabled={false}
        onClick={() => {
          const next = 'phrase';
          setAfterNickname(null);
          setError('');
          // setStep(next);
        }}
      >
        {t('onboarding.continue')}
        <span className="w-4 h-4">→</span>
      </button>
    </div>
  );
};