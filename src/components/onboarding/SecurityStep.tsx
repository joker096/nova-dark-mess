import React from 'react';
import { IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface SecurityStepProps {
  pin: string;
  setPin: (value: string) => void;
  pinConfirm: string;
  setPinConfirm: (value: string) => void;
  error: string;
  primaryBtnClass: string;
  ghostBtnClass: string;
  onContinue: () => void;
  onSkip: () => void;
  t: TFunction<'translation', undefined>;
}

export const SecurityStep: React.FC<SecurityStepProps> = ({
  pin,
  setPin,
  pinConfirm,
  setPinConfirm,
  error,
  primaryBtnClass,
  ghostBtnClass,
  onContinue,
  onSkip,
  t,
}) => {
  return (
    <div className="space-y-3" data-testid="onboarding-security">
      <Typography.Title size="md" as="h2">{t('onboarding.securityTitle')}</Typography.Title>
      <p className="text-xs leading-relaxed text-white/60">{t('onboarding.securityBody')}</p>
      <input
        value=""
        onChange={(event) => { /* setPin */ }}
        inputMode="numeric"
        type="password"
        placeholder={t('onboarding.pinLabel')}
        aria-label={t('onboarding.pinLabel')}
        className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition font-mono tracking-[0.4em] text-center"
      />
      <input
        value=""
        onChange={(event) => { /* setPinConfirm */ }}
        inputMode="numeric"
        type="password"
        placeholder={t('onboarding.pinConfirmLabel')}
        aria-label={t('onboarding.pinConfirmLabel')}
        className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition font-mono tracking-[0.4em] text-center"
      />
      <button
        type="button"
        className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
        disabled={false}
        onClick={() => { /* onContinue */ }}
      >
        {t('onboarding.continue')}
        <span className="w-4 h-4">→</span>
      </button>
      <button type="button" className="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { /* onSkip */ }}>
        {t('onboarding.skip')}
      </button>
    </div>
  );
};