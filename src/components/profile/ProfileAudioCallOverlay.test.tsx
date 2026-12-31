/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProfileAudioCallOverlay } from './ProfileAudioCallOverlay';

describe('ProfileAudioCallOverlay', () => {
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
    expect(screen.getByText('Calling...')).toBeInTheDocument();

    const speakerButton = screen.getByRole('button', { name: 'Speaker' });
    expect(speakerButton).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(speakerButton);
    expect(speakerButton).toHaveAttribute('aria-pressed', 'false');

    const muteButton = screen.getByRole('button', { name: 'Mute microphone' });
    expect(muteButton).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(muteButton);
    expect(screen.getByRole('button', { name: 'Unmute microphone' })).toHaveAttribute('aria-pressed', 'false');
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('profile-audio-call-title');
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'End call' }));
    expect(onEndCall).toHaveBeenCalledOnce();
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
