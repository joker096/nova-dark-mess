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
