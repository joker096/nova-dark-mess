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

describe('VideoCallOverlay full-screen presentation', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  const renderFullScreen = () => {
    const onEndCall = vi.fn();
    const onToggleMic = vi.fn();
    const onToggleCamera = vi.fn();
    render(
      <VideoCallOverlay
        isOpen
        isMinimized={false}
        contactName="Taylor Reed"
        contactAvatar="https://example.com/taylor.jpg"
        connectionStatus="connected"
        onEndCall={onEndCall}
        onToggleMic={onToggleMic}
        onToggleCamera={onToggleCamera}
      />,
    );
    return { onEndCall, onToggleMic, onToggleCamera };
  };

  it('removes full-screen entrance, pulse indicators and control scaling when reduced motion is preferred', () => {
    renderFullScreen();

    const root = screen.getByTestId('video-call-fullscreen');
    const microphone = screen.getByTitle('Mute microphone');
    const endCall = screen.getByTitle('End Video Call');

    expect(root.className).not.toContain('animate-in');
    expect(root.querySelector('.animate-pulse, .animate-ping')).toBeNull();
    expect(microphone.className).not.toContain('transition-all');
    expect(microphone.className).not.toContain('active:scale-90');
    expect(endCall.className).not.toContain('transition-all');
    expect(endCall.className).not.toContain('active:scale-90');
  });

  it('keeps the full-screen entrance and control feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    renderFullScreen();

    const root = screen.getByTestId('video-call-fullscreen');
    const microphone = screen.getByTitle('Mute microphone');
    const endCall = screen.getByTitle('End Video Call');

    expect(root.className).toContain('animate-in fade-in zoom-in-95 duration-300');
    expect(root.querySelector('.animate-pulse, .animate-ping')).not.toBeNull();
    expect(microphone.className).toContain('transition-all');
    expect(microphone.className).toContain('active:scale-90');
    expect(endCall.className).toContain('transition-all');
    expect(endCall.className).toContain('active:scale-90');
  });

  it('keeps the microphone and hang-up actions available', () => {
    const { onEndCall, onToggleMic } = renderFullScreen();

    fireEvent.click(screen.getByTitle('Mute microphone'));
    expect(onToggleMic).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByTitle('End Video Call'));
    expect(onEndCall).toHaveBeenCalledWith('00:00');
  });
});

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
