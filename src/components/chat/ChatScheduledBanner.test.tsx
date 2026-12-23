/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { ChatScheduledBanner } from './ChatScheduledBanner';
import type { ScheduledMessageItem } from './types';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const firstScheduled: ScheduledMessageItem = {
  id: 'scheduled-1',
  text: 'A scheduled note',
  targetTimestamp: 1_900_000_000_000,
  formattedTime: '10:30',
};

const secondScheduled: ScheduledMessageItem = {
  id: 'scheduled-2',
  text: 'Another note',
  targetTimestamp: 1_900_000_060_000,
  formattedTime: '10:31',
};

describe('ChatScheduledBanner', () => {
  it('stays hidden when there are no scheduled messages', () => {
    render(
      <ChatScheduledBanner
        scheduledMessages={[]}
        setScheduledMessages={vi.fn()}
        setMessages={vi.fn()}
        triggerPinnedToast={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('chat-scheduled-banner')).not.toBeInTheDocument();
  });

  it('sends the first scheduled message immediately and removes it from the queue', () => {
    const setScheduledMessages = vi.fn();
    const setMessages = vi.fn();
    const triggerPinnedToast = vi.fn();
    const existingMessage: ChatMessage = {
      id: 'existing',
      senderId: 'other',
      text: 'Existing message',
      time: '10:00',
    };

    render(
      <ChatScheduledBanner
        scheduledMessages={[firstScheduled, secondScheduled]}
        setScheduledMessages={setScheduledMessages}
        setMessages={setMessages}
        triggerPinnedToast={triggerPinnedToast}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'chat.sendNow' }));

    const removeFirst = setScheduledMessages.mock.calls[0][0] as (
      previous: ScheduledMessageItem[],
    ) => ScheduledMessageItem[];
    expect(removeFirst([firstScheduled, secondScheduled])).toEqual([secondScheduled]);

    const appendMessage = setMessages.mock.calls[0][0] as (
      previous: ChatMessage[],
    ) => ChatMessage[];
    const nextMessages = appendMessage([existingMessage]);
    expect(nextMessages).toHaveLength(2);
    expect(nextMessages[0]).toBe(existingMessage);
    expect(nextMessages[1]).toMatchObject({
      senderId: 'me',
      text: 'A scheduled note',
      isRead: true,
    });
    expect(nextMessages[1].id).toMatch(/^m-\d+$/);
    expect(triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessageSentNow');
  });

  it('clears the scheduled queue and announces cancellation', () => {
    const setScheduledMessages = vi.fn();
    const triggerPinnedToast = vi.fn();

    render(
      <ChatScheduledBanner
        scheduledMessages={[firstScheduled]}
        setScheduledMessages={setScheduledMessages}
        setMessages={vi.fn()}
        triggerPinnedToast={triggerPinnedToast}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    expect(setScheduledMessages).toHaveBeenCalledWith([]);
    expect(triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessagesCancelled');
  });
});
