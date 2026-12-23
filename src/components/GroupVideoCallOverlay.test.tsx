/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GroupVideoCallOverlay } from './GroupVideoCallOverlay';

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

describe('GroupVideoCallOverlay minimized picture-in-picture', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  const renderPip = (overrides: Partial<React.ComponentProps<typeof GroupVideoCallOverlay>> = {}) => {
    const onEndCall = vi.fn();
    const onMaximize = vi.fn();
    render(
      <GroupVideoCallOverlay
        isOpen
        isMinimized
        callManager={null}
        onEndCall={onEndCall}
        onMaximize={onMaximize}
        {...overrides}
      />,
    );
    return { onEndCall, onMaximize };
  };

  it('removes the PiP entrance, pulse and button scale when reduced motion is preferred', () => {
    renderPip();

    const pip = screen.getByTestId('group-video-call-pip');
    const status = screen.getByTestId('call-pip-status');
    const pulse = pip.querySelector('.bg-emerald-400');
    const expand = screen.getByTestId('group-video-call-pip-expand');
    const hangup = screen.getByTestId('group-video-call-pip-hangup');

    expect(pip.className).not.toContain('animate-in');
    expect(pip.className).toContain('select-none');
    expect(status.className).toContain('backdrop-blur-sm');
    expect(pulse?.className).not.toContain('animate-pulse');
    expect(expand.className).not.toContain('transition');
    expect(hangup.className).not.toContain('active:scale-90');
    expect(hangup.className).not.toContain('transition');
  });

  it('keeps the normal PiP entrance and status feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    renderPip();

    const pip = screen.getByTestId('group-video-call-pip');
    const status = screen.getByTestId('call-pip-status');
    const pulse = pip.querySelector('.bg-emerald-400');
    const hangup = screen.getByTestId('group-video-call-pip-hangup');

    expect(pip.className).toContain('animate-in slide-in-from-bottom-5');
    expect(status.className).toContain('backdrop-blur-md');
    expect(pulse?.className).toContain('animate-pulse');
    expect(hangup.className).toContain('active:scale-90');
  });

  it('keeps expand and hang-up actions available', () => {
    const { onEndCall, onMaximize } = renderPip();

    fireEvent.click(screen.getByTestId('group-video-call-pip-expand'));
    expect(onMaximize).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByTestId('group-video-call-pip-hangup'));
    expect(onEndCall).toHaveBeenCalledWith('00:00');
  });
});
