/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatIncomingCallDialog } from './ChatIncomingCallDialog';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

const incomingCall = {
  callId: 'call-1',
  mode: 'voice' as const,
  from: 'peer-1',
};

describe('ChatIncomingCallDialog', () => {
  it('stays hidden when there is no incoming call', () => {
    render(
      <ChatIncomingCallDialog
        incomingCall={null}
        profileName="Alex"
        onAccept={vi.fn()}
        onDecline={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('chat-incoming-call-dialog')).not.toBeInTheDocument();
  });

  it('renders the caller and voice-call context in an alert dialog', () => {
    render(
      <ChatIncomingCallDialog
        incomingCall={incomingCall}
        profileName="Alex"
        onAccept={vi.fn()}
        onDecline={vi.fn()}
      />,
    );

    expect(screen.getByRole('alertdialog', { name: 'Alex' })).toBeInTheDocument();
    expect(screen.getByText('videoCall.incomingCall')).toBeInTheDocument();
    expect(screen.getByText('chat.voiceCall')).toBeInTheDocument();
    expect(screen.getByTestId('chat-incoming-call-overlay')).toBeInTheDocument();
  });

  it('forwards accept and decline actions without changing call state locally', () => {
    const onAccept = vi.fn();
    const onDecline = vi.fn();

    render(
      <ChatIncomingCallDialog
        incomingCall={incomingCall}
        profileName="Alex"
        onAccept={onAccept}
        onDecline={onDecline}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'videoCall.accept' }));
    fireEvent.click(screen.getByRole('button', { name: 'videoCall.decline' }));

    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onDecline).toHaveBeenCalledTimes(1);
  });
});
