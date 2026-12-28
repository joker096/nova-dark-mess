/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatScheduledBanner } from './ChatScheduledBanner';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

type BannerProps = ComponentProps<typeof ChatScheduledBanner>;

function renderBanner(overrides: Partial<BannerProps> = {}) {
  const setScheduledMessages = vi.fn();
  const setMessages = vi.fn();
  const triggerPinnedToast = vi.fn();
  const props = {
    scheduledMessages: [{
      id: 'scheduled-1',
      text: 'Meet at six',
      targetTimestamp: 1_800_000_000_000,
      formattedTime: '18:00',
    }],
    setScheduledMessages,
    setMessages,
    triggerPinnedToast,
    ...overrides,
  } as BannerProps;

  return {
    ...render(<ChatScheduledBanner {...props} />),
    setScheduledMessages,
    setMessages,
    triggerPinnedToast,
  };
}

describe('ChatScheduledBanner visual and accessibility', () => {
  it('announces the scheduled queue and keeps its actions keyboard-accessible', () => {
    renderBanner();

    const banner = screen.getByRole('status');
    expect(banner).toHaveAttribute('aria-live', 'polite');
    expect(banner).toHaveAttribute('aria-atomic', 'true');
    expect(banner.className).toContain('backdrop-blur-[2px]');
    expect(banner.className).toContain('motion-reduce:animate-none');
    expect(banner).toHaveTextContent('18:00');

    const sendNow = screen.getByRole('button', { name: 'chat.sendNow' });
    const cancel = screen.getByRole('button', { name: 'common.cancel' });
    [sendNow, cancel].forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('focus-visible:ring-2');
      expect(button.className).toContain('motion-reduce:transition-none');
    });
    expect(cancel.className).toContain('min-w-11');
  });

  it('announces the queue count when several messages are scheduled', () => {
    renderBanner({
      scheduledMessages: [
        { id: 'scheduled-1', text: 'First', targetTimestamp: 1_800_000_000_000, formattedTime: '18:00' },
        { id: 'scheduled-2', text: 'Second', targetTimestamp: 1_800_000_060_000, formattedTime: '18:01' },
      ],
    });

    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('chat.manyMessagesScheduled');
    expect(banner).toHaveTextContent('18:00');
    expect(banner).toHaveAttribute('aria-live', 'polite');
  });

  it('preserves send-now and cancel callbacks', () => {
    const { setScheduledMessages, setMessages, triggerPinnedToast } = renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'chat.sendNow' }));
    expect(setScheduledMessages).toHaveBeenCalledWith(expect.any(Function));
    expect(setMessages).toHaveBeenCalledWith(expect.any(Function));
    expect(triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessageSentNow');

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(setScheduledMessages).toHaveBeenLastCalledWith([]);
    expect(triggerPinnedToast).toHaveBeenLastCalledWith('chat.scheduledMessagesCancelled');
  });

  it('renders nothing when the queue is empty', () => {
    renderBanner({ scheduledMessages: [] });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
