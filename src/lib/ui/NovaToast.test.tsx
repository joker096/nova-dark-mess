/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NovaToastProvider, useToast, type ToastOptions } from './NovaToast';

function Trigger({ options }: { options?: ToastOptions }) {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show('Saved', options)}>
      Show toast
    </button>
  );
}

const renderToast = (options?: ToastOptions) =>
  render(
    <NovaToastProvider>
      <Trigger options={options} />
    </NovaToastProvider>,
  );

describe('NovaToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a polite live region and auto-dismisses after the duration', () => {
    renderToast();
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));

    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Saved');
    expect(toast.className).toContain('animate-in');
    expect(toast.className).toContain('slide-in-from-bottom-2');
    expect(toast.parentElement).toHaveAttribute('aria-live', 'polite');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('runs the undo action and dismisses the toast once', () => {
    const onUndo = vi.fn();
    renderToast({ undo: { label: 'Undo', onUndo } });
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('keeps at most three toasts on screen', () => {
    const { container } = render(
      <NovaToastProvider>
        <Trigger />
      </NovaToastProvider>,
    );
    const trigger = container.querySelector('button')!;
    for (let i = 0; i < 5; i++) fireEvent.click(trigger);
    expect(screen.getAllByRole('status')).toHaveLength(3);
  });

  it('dismisses from the close button', () => {
    renderToast();
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
