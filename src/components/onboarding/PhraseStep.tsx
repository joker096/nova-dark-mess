import React from 'react';
import { IconCopy as Copy, IconDownload as Download, IconArrowRight as ArrowRight } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface PhraseStepProps {
  words: string[];
  copied: boolean;
  setCopied: (value: boolean) => void;
  phraseSaveMessage: string | null;
  error: string;
  primaryBtnClass: string;
  ghostBtnClass: string;
  onCopyPhrase: () => void;
  onDownloadPhrase: () => void;
  onContinue: () => void;
  onSkipPhraseCheck: () => void;
  t: TFunction<'translation', undefined>;
}

export const PhraseStep: React.FC<PhraseStepProps> = ({
  words,
  copied,
  phraseSaveMessage,
  error,
  primaryBtnClass,
  ghostBtnClass,
  onCopyPhrase,
  onDownloadPhrase,
  onContinue,
  onSkipPhraseCheck,
  t,
}) => {
  return (
    <div className="space-y-3" data-testid="onboarding-seed">
      <Typography.Title size="md" as="h2">{t('onboarding.identityTitle')}</Typography.Title>
      <p className="text-xs leading-relaxed text-white/60">{t('onboarding.identityBody')}</p>
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
        {[] /* words */.map((word, index) => (
          <span key={`${word}-${index}`} className="nova-caption font-mono text-white/85">
            <span className="text-white/30 mr-1">{index + 1}</span>
            {word}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" className="w-full py-2.5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { /* onCopyPhrase */ }}>
          <span className="w-3.5 h-3.5">📋</span>
          {t('onboarding.copyPhrase')}
        </button>
        <button type="button" className="w-full py-2.5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { /* onDownloadPhrase */ }}>
          <span className="w-3.5 h-3.5">⬇️</span>
          {t('onboarding.downloadPhrase')}
        </button>
      </div>
      <p className="nova-caption text-amber-400/90 leading-relaxed">{t('onboarding.seedWarning')}</p>
      <button
        type="button"
        className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
        onClick={() => { /* onContinue */ }}
      >
        {t('onboarding.savedPhrase')}
      </button>
      <button type="button" className="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { /* onSkipPhraseCheck */ }}>
        {t('onboarding.skipPhraseCheck')}
      </button>
    </div>
  );
};