/// <reference types="vitest/globals" />

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OnboardingProgress } from './OnboardingProgress';

describe('OnboardingProgress', () => {
  it('exposes the current step and total to assistive technology', () => {
    render(
      <OnboardingProgress
        steps={['nickname', 'phrase', 'security', 'backup']}
        currentStep={2}
        label="Step 2 of 4"
      />,
    );

    const progress = screen.getByRole('progressbar', { name: 'Step 2 of 4' });
    expect(progress).toHaveAttribute('aria-valuemin', '1');
    expect(progress).toHaveAttribute('aria-valuemax', '4');
    expect(progress).toHaveAttribute('aria-valuenow', '2');
    expect(progress).toHaveAttribute('aria-valuetext', 'Step 2 of 4');
    expect(progress.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4);
  });

  it('renders nothing when there are no steps', () => {
    const { container } = render(
      <OnboardingProgress steps={[]} currentStep={0} label="Step 0 of 0" />,
    );

    expect(container.firstChild).toBeNull();
  });
});
