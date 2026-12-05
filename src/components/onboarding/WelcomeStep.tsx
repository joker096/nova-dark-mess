import React from 'react';
import { IconSparkles as Sparkles, IconUserCircle as UserCircle, IconKey as KeyRound, IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface WelcomeStepProps {
  currentLanguage: { flag: string; nativeName: string } | undefined;
  language: string;
  primaryBtnClass: string;
  onStartCreate: () => void;
  onStartRestore: () => void;
  onLanguageChange: () => void;
  t: TFunction<'translation', undefined>;
}

export const WelcomeStep: React.FC<WelcomeStepProps> = ({
  currentLanguage,
  language,
  primaryBtnClass,
  onStartCreate,
  onStartRestore,
  onLanguageChange,
  t,
}) => {
  return (
    <div className="text-center space-y-5" data-testid="onboarding-welcome">
      <div className="mx-auto w-20 h-20 rounded-3xl bg-[var(--nova-accent-color,#ff4e18)]/15 border border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)]">
        <Sparkles className="w-7 h-7" />
      </div>
      <div className="space-y-2">
        <Typography.Display size="md" as="h1" className="tracking-tight">{t('onboarding.welcomeTitle')}</Typography.Display>
        <p className="text-[0.8125rem] leading-relaxed text-white/65">{t('onboarding.welcomeBody')}</p>
      </div>
      <div className="space-y-2">
        <button type="button" className={primaryBtnClass} onClick={onStartCreate}>
          <UserCircle className="w-4 h-4" />
          {t('onboarding.createOption')}
        </button>
        <button
          type="button"
          className="w-full py-3 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-white/80 text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-2"
          onClick={onStartRestore}
        >
          <span className="w-4 h-4">🔑</span>
          {t('onboarding.restoreOption')}
        </button>
      </div>
      <p className="nova-caption leading-relaxed text-white/35">{t('settings.lockLocalNote')}</p>
    </div>
  );
};