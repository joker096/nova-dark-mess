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

describe('GroupVideoCallOverlay full-screen presentation', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  const renderFullScreen = () => {
    const onEndCall = vi.fn();
    render(
      <GroupVideoCallOverlay
        isOpen
        isMinimized={false}
        callManager={null}
        mode="video"
        onEndCall={onEndCall}
      />,
    );
    return { onEndCall };
  };

  it('removes full-screen entrance, status pulse and control scaling when reduced motion is preferred', () => {
    renderFullScreen();

    const root = screen.getByTestId('group-video-call-fullscreen');
    const microphone = screen.getByTitle('Mute microphone');
    const endCall = screen.getByTitle('End Video Call');
    const settings = screen.getByTitle('Settings');

    expect(root.className).not.toContain('animate-in');
    expect(root.querySelector('.animate-pulse, .animate-ping')).toBeNull();
    expect(microphone.className).not.toContain('transition-all');
    expect(microphone.className).not.toContain('active:scale-90');
    expect(endCall.className).not.toContain('transition-all');
    expect(endCall.className).not.toContain('active:scale-90');
    expect(settings.className).not.toContain('transition');
    expect(settings.className).not.toContain('active:scale-95');
  });

  it('keeps the standard full-screen entrance and control feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    renderFullScreen();

    const root = screen.getByTestId('group-video-call-fullscreen');
    const microphone = screen.getByTitle('Mute microphone');
    const endCall = screen.getByTitle('End Video Call');
    const settings = screen.getByTitle('Settings');

    expect(root.className).toContain('animate-in fade-in zoom-in-95 duration-300');
    expect(microphone.className).toContain('transition-all');
    expect(microphone.className).toContain('active:scale-90');
    expect(endCall.className).toContain('transition-all');
    expect(settings.className).toContain('transition');
  });

  it('keeps the microphone and hang-up actions available', () => {
    const { onEndCall } = renderFullScreen();

    fireEvent.click(screen.getByTitle('Mute microphone'));
    expect(screen.getByTitle('Unmute microphone')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('End Video Call'));
    expect(onEndCall).toHaveBeenCalledWith('00:00');
  });
});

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
