/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatIncomingCallDialog } from './ChatIncomingCallDialog';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const focusTrapMock = vi.hoisted(() => ({
  useFocusTrap: vi.fn(() => ({ current: null })),
}));

vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: focusTrapMock.useFocusTrap,
}));

type DialogProps = ComponentProps<typeof ChatIncomingCallDialog>;

function renderDialog(overrides: Partial<DialogProps> = {}) {
  const onAccept = vi.fn();
  const onDecline = vi.fn();
  const props = {
    incomingCall: { callId: 'call-1', mode: 'voice' as const, from: 'peer-1' },
    profileName: 'Alex Morgan',
    onAccept,
    onDecline,
    ...overrides,
  };
  return { ...render(<ChatIncomingCallDialog {...props} />), onAccept, onDecline };
}

describe('ChatIncomingCallDialog visual and accessibility', () => {
  it('renders no dialog when there is no incoming call', () => {
    renderDialog({ incomingCall: null });
    expect(focusTrapMock.useFocusTrap).toHaveBeenLastCalledWith(false, expect.any(Function));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('uses compact surfaces and accessible 44px decision controls', () => {
    const { onAccept, onDecline } = renderDialog();
    expect(focusTrapMock.useFocusTrap).toHaveBeenLastCalledWith(true, onDecline);

    const dialog = screen.getByRole('alertdialog', { name: 'Alex Morgan' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.className).toContain('rounded-[14px]');
    expect(dialog.className).not.toContain('rounded-3xl');

    const decline = screen.getByRole('button', { name: 'videoCall.decline' });
    const accept = screen.getByRole('button', { name: 'videoCall.accept' });
    [decline, accept].forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('focus-visible:ring-2');
      expect(button.className).toContain('motion-reduce:transition-none');
    });

    fireEvent.click(decline);
    fireEvent.click(accept);
    expect(onDecline).toHaveBeenCalledTimes(1);
    expect(onAccept).toHaveBeenCalledTimes(1);
  });

  it('shows the video call indicator and correct call label', () => {
    renderDialog({
      incomingCall: { callId: 'call-2', mode: 'video', from: 'peer-2' },
    });
    const dialog = screen.getByRole('alertdialog', { name: 'Alex Morgan' });
    expect(dialog).toHaveTextContent('videoCall.incomingCall');
    expect(dialog).toHaveTextContent('chat.videoCall');
  });
});
