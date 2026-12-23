/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
import { ChannelToast } from './ChannelToast';

describe('ChannelToast', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('renders no toast when there is no message', () => {
    const { container } = render(<ChannelToast message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('stays static and uses lighter blur when reduced motion is preferred', () => {
    render(<ChannelToast message="Link copied" />);
    const toast = screen.getByTestId('channel-toast');
    expect(toast.dataset.reducedMotion).toBe('true');
    expect(toast.className).toContain('backdrop-blur-sm');
    expect(toast.className).not.toContain('animate-in');
  });

  it('keeps the short entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<ChannelToast message="Link copied" />);
    const toast = screen.getByTestId('channel-toast');
    expect(toast.dataset.reducedMotion).toBe('false');
    expect(toast.className).toContain('backdrop-blur-md');
    expect(toast.className).toContain('animate-in fade-in slide-in-from-top-2');
  });

  it('announces a visible message accessibly', () => {
    render(<ChannelToast message="Link copied" />);
    expect(screen.getByRole('status')).toHaveTextContent('Link copied');
    expect(screen.getByTestId('channel-toast')).toHaveAttribute('aria-live', 'polite');
  });
});
