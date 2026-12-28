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
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('profile-audio-call-title');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(dialog).toHaveClass('min-h-[100dvh]', 'overscroll-contain', 'motion-reduce:animate-none');
    expect(screen.getByRole('button', { name: 'End call' })).toHaveClass('min-h-16');
    expect(screen.getByRole('button', { name: /speaker/i })).toHaveClass('focus-visible:outline');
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
