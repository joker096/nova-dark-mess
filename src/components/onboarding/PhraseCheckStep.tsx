import React from 'react';
import { Typography } from '../../lib/ui';

interface PhraseCheckStepProps {
  quiz: { index: number; correct: string; options: string[] }[];
  quizRound: number;
  error: string;
  ghostBtnClass: string;
  onAnswer: (answer: string) => void;
  onSkip: () => void;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const PhraseCheckStep: React.FC<PhraseCheckStepProps> = ({
  quiz,
  quizRound,
  error,
  ghostBtnClass,
  onAnswer,
  onSkip,
  t,
}) => {
  return (
    <div className="space-y-4" data-testid="onboarding-phrase-check" data-round="0">
      <div className="space-y-1.5">
        <Typography.Title size="md" as="h2">{t('onboarding.phraseCheckTitle')}</Typography.Title>
        <p className="text-xs leading-relaxed text-white/60">
          {t('onboarding.phraseCheckPrompt', { defaultValue: 'Select the correct word for position 1' })}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        {quiz.map((question, index) => (
          <span
            key={question.index}
            className={`h-1 flex-1 rounded-full transition ${
              index < quizRound ? 'bg-[var(--nova-accent-color,#ff4e18)]' : 'bg-white/10'
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {quiz[quizRound]?.options.map((option) => (
          <button
            key={option}
            type="button"
            data-testid="phrase-check-option"
            onClick={() => onAnswer(option)}
            className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-mono text-white/85 transition hover:bg-white/[0.08] active:scale-95"
          >
            {option}
          </button>
        ))}
      </div>
      <button type="button" className="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { /* onSkip */ }}>
        {t('onboarding.skipPhraseCheck')}
      </button>
    </div>
  );
};