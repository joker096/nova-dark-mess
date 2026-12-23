/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { VideoCallOverlay } from './VideoCallOverlay';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../hooks/useAccount', () => ({
  useAccount: () => ({ account: { displayName: 'Me', avatar: '' } }),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    <img src={src} alt={alt} className={className} data-testid="call-pip-preview" />
  ),
}));

const renderPip = (overrides: Partial<React.ComponentProps<typeof VideoCallOverlay>> = {}) => {
  const onEndCall = vi.fn();
  const onMaximize = vi.fn();
  render(
    <VideoCallOverlay
      isOpen
      isMinimized
      contactName="Taylor Reed"
      contactAvatar="https://example.com/taylor.jpg"
      connectionStatus="connecting"
      onEndCall={onEndCall}
      onMaximize={onMaximize}
      {...overrides}
    />,
  );
  return { onEndCall, onMaximize };
};

describe('VideoCallOverlay minimized picture-in-picture', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('renders the minimized call preview without decorative motion when reduced motion is preferred', () => {
    renderPip();

    const pip = screen.getByTestId('video-call-pip');
    const preview = screen.getByTestId('call-pip-preview');
    const status = screen.getByTestId('call-pip-status');
    const pulse = pip.querySelector('.bg-emerald-400');
    const expand = screen.getByTestId('video-call-pip-expand');
    const hangup = screen.getByTestId('video-call-pip-hangup');

    expect(pip.className).not.toContain('animate-in');
    expect(preview.className).not.toContain('group-hover:scale-105');
    expect(preview.className).not.toContain('transition-transform');
    expect(status.className).toContain('backdrop-blur-sm');
    expect(pulse?.className).not.toContain('animate-pulse');
    expect(expand.className).not.toContain('transition');
    expect(hangup.className).not.toContain('active:scale-90');
    expect(hangup.className).not.toContain('transition');
  });

  it('preserves the original PiP entrance and preview feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    renderPip();

    const pip = screen.getByTestId('video-call-pip');
    const preview = screen.getByTestId('call-pip-preview');
    const status = screen.getByTestId('call-pip-status');
    const pulse = pip.querySelector('.bg-emerald-400');
    const hangup = screen.getByTestId('video-call-pip-hangup');

    expect(pip.className).toContain('animate-in slide-in-from-bottom-5');
    expect(preview.className).toContain('group-hover:scale-105');
    expect(preview.className).toContain('transition-transform');
    expect(status.className).toContain('backdrop-blur-md');
    expect(pulse?.className).toContain('animate-pulse');
    expect(hangup.className).toContain('active:scale-90');
  });

  it('keeps expand and hang-up actions available', () => {
    const { onEndCall, onMaximize } = renderPip();

    fireEvent.click(screen.getByTestId('video-call-pip-expand'));
    expect(onMaximize).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByTestId('video-call-pip-hangup'));
    expect(onEndCall).toHaveBeenCalledWith('00:00');
  });
});
