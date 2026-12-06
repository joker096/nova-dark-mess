import React from 'react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface OnboardingProgressProps {
  sequence: string[];
  stepIndex: number;
  t: TFunction<'translation', undefined>;
}

export const OnboardingProgress: React.FC<OnboardingProgressProps> = ({
  sequence,
  stepIndex,
  t,
}) => {
  return (
    <div className="flex items-center gap-2 mb-6 min-h-11">
      <div className="flex-1 flex items-center gap-1.5" data-testid="onboarding-progress">
        {sequence.map((item, index) => (
          <span
            key={item}
            className={`h-1 flex-1 rounded-full transition ${
              index < stepIndex ? 'bg-[var(--nova-accent-color,#ff4e18)]' : 'bg-white/10'
            }`}
          />
        ))}
      </div>
      <span className="nova-caption text-white/40 font-mono">
        {t('onboarding.stepOf', { defaultValue: `${stepIndex}/${sequence.length}` })}
      </span>
    </div>
  );
};