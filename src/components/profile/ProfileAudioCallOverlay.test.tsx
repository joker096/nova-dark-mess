/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
import { ProfileAudioCallOverlay } from './ProfileAudioCallOverlay';

describe('ProfileAudioCallOverlay', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('shows the contact and ends the call when requested', () => {
    const onEndCall = vi.fn();
    render(
      <ProfileAudioCallOverlay
        isOpen
        contactName="Alex"
        avatar=""
        closeLabel="End call"
        onEndCall={onEndCall}
      />,
    );
    expect(screen.getByText('Alex')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('profile-audio-call-title');
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'End call' }));
    expect(onEndCall).toHaveBeenCalledOnce();
  });

  it('removes entrance and control press effects when reduced motion is preferred', () => {
    render(
      <ProfileAudioCallOverlay
        isOpen
        contactName="Alex"
        avatar=""
        closeLabel="End call"
        onEndCall={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const speaker = screen.getByRole('button', { name: 'Speaker' });
    const endCall = screen.getByRole('button', { name: 'End call' });
    const microphone = screen.getByRole('button', { name: 'Mute microphone' });

    expect(dialog.className).not.toContain('animate-in');
    for (const control of [speaker, endCall, microphone]) {
      expect(control.className).not.toContain('transition');
      expect(control.className).not.toContain('active:scale-95');
    }
  });

  it('keeps the short call entrance and press feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ProfileAudioCallOverlay
        isOpen
        contactName="Alex"
        avatar=""
        closeLabel="End call"
        onEndCall={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const speaker = screen.getByRole('button', { name: 'Speaker' });
    const endCall = screen.getByRole('button', { name: 'End call' });
    const microphone = screen.getByRole('button', { name: 'Mute microphone' });

    expect(dialog.className).toContain('animate-in fade-in');
    expect(speaker.className).toContain('transition active:scale-95');
    expect(endCall.className).toContain('transition active:scale-95');
    expect(microphone.className).toContain('transition active:scale-95');
  });

  it('keeps speaker and microphone toggles interactive', () => {
    render(
      <ProfileAudioCallOverlay
        isOpen
        contactName="Alex"
        avatar=""
        closeLabel="End call"
        onEndCall={vi.fn()}
      />,
    );

    const speaker = screen.getByRole('button', { name: 'Speaker' });
    const microphone = screen.getByRole('button', { name: 'Mute microphone' });
    fireEvent.click(speaker);
    fireEvent.click(microphone);

    expect(speaker).toHaveAttribute('aria-pressed', 'false');
    expect(microphone).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders nothing while closed', () => {
    const { container } = render(
      <ProfileAudioCallOverlay
        isOpen={false}
        contactName="Alex"
        avatar=""
        closeLabel="End call"
        onEndCall={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
