import React from 'react';

export interface OnboardingProgressProps {
  steps: readonly string[];
  currentStep: number;
  label: string;
}

export const OnboardingProgress: React.FC<OnboardingProgressProps> = ({
  steps,
  currentStep,
  label,
}) => {
  const totalSteps = steps.length;
  const safeCurrentStep = Math.min(Math.max(currentStep, 1), Math.max(totalSteps, 1));

  if (totalSteps === 0) return null;

  return (
    <>
      <div
        className="flex-1 flex items-center gap-1.5"
        data-testid="onboarding-progress"
        role="progressbar"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={safeCurrentStep}
        aria-valuetext={label}
      >
        {steps.map((step, index) => (
          <span
            key={step}
            aria-hidden="true"
            className={`h-1 flex-1 rounded-full transition motion-reduce:transition-none ${
              index < safeCurrentStep
                ? 'bg-[var(--nova-accent-color,#318bb9)]'
                : 'bg-[var(--fixed-white-10)]'
            }`}
          />
        ))}
      </div>
      <span className="text-[10px] text-[var(--fixed-white-40)] font-mono tabular-nums" aria-hidden="true">
        {label}
      </span>
    </>
  );
};
