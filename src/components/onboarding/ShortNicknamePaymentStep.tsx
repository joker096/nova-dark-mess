import React, { useState } from 'react';
import { IconAlertTriangle as AlertTriangle, IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface ShortNicknamePaymentStepProps {
  normalizedNickname: string;
  afterNickname: string | null;
  setAfterNickname: (value: string | null) => void;
  setShortNicknamePaid: (value: boolean) => void;
  setShortNicknamePending: (value: boolean) => void;
  setError: (error: string) => void;
  setBusy: (value: boolean) => void;
  setStep: (step: string) => void;
  primaryBtnClass: string;
  ghostBtnClass: string;
  t: TFunction<'translation', undefined>;
}

export const ShortNicknamePaymentStep: React.FC<ShortNicknamePaymentStepProps> = ({
  normalizedNickname,
  afterNickname,
  setAfterNickname,
  setShortNicknamePaid,
  setShortNicknamePending,
  setError,
  setBusy,
  setStep,
  primaryBtnClass,
  ghostBtnClass,
  t,
}) => {
  return (
    <div className="space-y-4" data-testid="onboarding-short-nickname-payment">
      <Typography.Title size="md" as="h2">{t('onboarding.shortNicknameTitle')}</Typography.Title>
      <div className="bg-[#1e2029]/80 border border-white/10 rounded-xl p-4">
        <p className="text-white/80 text-sm leading-relaxed">
          {t('onboarding.shortNicknameDesc')}
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-white/60">
          <span className="font-mono bg-[#101118] px-2 py-1 rounded border border-white/10">
            @nickname
          </span>
          <span className="text-[var(--nova-accent-color)]">50 USD</span>
        </div>
      </div>
      <button
        type="button"
        className={primaryBtnClass}
        disabled={false}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            setShortNicknamePaid(true);
            setShortNicknamePending(false);
            const next = 'phrase';
            setError('');
            // setStep(next);
          } catch (e) {
            setShortNicknamePending(false);
            setError(t('premium.errorGeneric') || 'Payment failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        {t('onboarding.payNow')}
        <span className="w-4 h-4">→</span>
      </button>
      <button
        type="button"
        className={ghostBtnClass}
        disabled={false}
        onClick={() => {
          // setStep('nickname');
        }}
      >
        {t('onboarding.chooseDifferentName')}
      </button>
    </div>
  );
};