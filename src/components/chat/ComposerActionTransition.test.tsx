/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ComposerActionTransition } from './ComposerActionTransition';

function ComposerHarness() {
  const [mode, setMode] = useState<'voice' | 'send'>('voice');

  return (
    <div>
      <button type="button" onClick={() => setMode((current) => current === 'voice' ? 'send' : 'voice')}>
        Toggle action
      </button>
      <ComposerActionTransition mode={mode}>
        {mode === 'voice'
          ? <button type="button" data-testid="voice-action">Record voice</button>
          : <button type="button" data-testid="send-action">Send message</button>}
      </ComposerActionTransition>
    </div>
  );
}

describe('ComposerActionTransition', () => {
  it('switches between voice and send in the same action slot', async () => {
    render(<ComposerHarness />);

    const initialSlot = screen.getByTestId('composer-action-transition');
    expect(initialSlot).toHaveAttribute('data-mode', 'voice');
    expect(['spring', 'reduced']).toContain(initialSlot.getAttribute('data-motion'));
    expect(screen.getByTestId('voice-action')).toBeInTheDocument();
    expect(screen.queryByTestId('send-action')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle action' }));

    // The new action must be available immediately; the outgoing voice control
    // can finish its exit animation without blocking keyboard or pointer input.
    expect(screen.getByTestId('send-action')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByTestId('voice-action')).toBeNull();
    });
    expect(screen.getByTestId('composer-action-transition')).toHaveAttribute('data-mode', 'send');

    fireEvent.click(screen.getByRole('button', { name: 'Toggle action' }));

    expect(screen.getByTestId('voice-action')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByTestId('send-action')).toBeNull();
    });
    expect(screen.getByTestId('composer-action-transition')).toHaveAttribute('data-mode', 'voice');
  });

  it('keeps the action slot non-growing so the composer row does not shift', () => {
    render(<ComposerHarness />);
    expect(screen.getByTestId('composer-action-transition')).toHaveClass('relative', 'shrink-0');
  });
});
