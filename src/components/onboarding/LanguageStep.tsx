import React from 'react';
import { IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { Language } from '../../lib/state';

interface LanguageStepProps {
  languages: { code: string; flag: string; nativeName: string }[];
  language: string;
  changeLanguage: (lang: Language) => void;
  primaryBtnClass: string;
  onContinue: () => void;
  t: (key: string) => string;
}

export const LanguageStep: React.FC<LanguageStepProps> = ({
  languages,
  language,
  changeLanguage,
  primaryBtnClass,
  onContinue,
  t,
}) => {
  return (
    <div className="space-y-4" data-testid="onboarding-language">
      <div className="text-center space-y-2">
        <Typography.Display size="md" as="h1" className="tracking-tight">{t('onboarding.languageTitle')}</Typography.Display>
        <p className="text-[0.8125rem] leading-relaxed text-white/65">{t('onboarding.languageBody')}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto no-scrollbar pr-1">
        {[
          { code: 'en', flag: '🇺🇸', nativeName: 'English' },
          { code: 'ru', flag: '🇷🇺', nativeName: 'Русский' },
          { code: 'uk', flag: '🇺🇦', nativeName: 'Українська' },
        ].map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => changeLanguage(item.code as Language)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition active:scale-95 ${
              'en' === item.code
                ? 'bg-[var(--nova-accent-color,#ff4e18)]/15 border-[var(--nova-accent-color,#ff4e18)]/60 text-white'
                : 'bg-white/[0.04] border-white/10 text-white/80 hover:bg-white/[0.08]'
            }`}
            aria-pressed={'en' === item.code}
          >
            <span className="text-lg leading-none">{item.flag}</span>
            <span className="text-[0.8125rem] font-medium truncate">{item.nativeName}</span>
          </button>
        ))}
      </div>
      <button type="button" className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer" onClick={onContinue}>
        {t('onboarding.continue')}
        <span className="w-4 h-4">→</span>
      </button>
    </div>
  );
};