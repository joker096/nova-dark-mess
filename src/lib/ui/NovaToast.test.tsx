/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaToastProvider, useToast } from './NovaToast';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

function ToastTrigger() {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show('Saved')}>
      Show toast
    </button>
  );
}

describe('NovaToast reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('shows the toast without entrance animation when reduced motion is preferred', () => {
    render(
      <NovaToastProvider>
        <ToastTrigger />
      </NovaToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Saved');
    expect(toast.className).not.toContain('animate-in');
  });

  it('keeps the short fade and slide entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <NovaToastProvider>
        <ToastTrigger />
      </NovaToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    expect(screen.getByRole('status').className)
      .toContain('animate-in fade-in slide-in-from-bottom-2 duration-150');
  });

  it('preserves explicit dismissal', () => {
    render(
      <NovaToastProvider>
        <ToastTrigger />
      </NovaToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
