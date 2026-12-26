import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type { ChatMessage } from '../../types/messenger';
import type { ScheduledMessageItem } from './types';
import { ChatScheduledBanner } from './ChatScheduledBanner';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const queue: ScheduledMessageItem[] = [
  { id: 'scheduled-1', text: 'First scheduled message', targetTimestamp: 1000, formattedTime: '10:15' },
  { id: 'scheduled-2', text: 'Second scheduled message', targetTimestamp: 2000, formattedTime: '10:30' },
];

const createProps = (
  scheduledMessages: ScheduledMessageItem[] = queue,
): ComponentProps<typeof ChatScheduledBanner> => ({
  scheduledMessages,
  setScheduledMessages: vi.fn(),
  setMessages: vi.fn(),
  triggerPinnedToast: vi.fn(),
});

describe('ChatScheduledBanner', () => {
  it('reveals the scheduled queue with a motion state and announces the count', () => {
    render(<ChatScheduledBanner {...createProps()} />);

    const banner = screen.getByTestId('scheduled-queue-banner');
    expect(['spring', 'reduced']).toContain(banner.getAttribute('data-motion'));
    expect(screen.getByTestId('scheduled-queue-count').textContent).toBe('chat.manyMessagesScheduled');
    expect(screen.getByText('10:15')).toBeTruthy();
    expect(screen.getByTestId('scheduled-queue-count')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('scheduled-queue-count')).toHaveAttribute('aria-atomic', 'true');
  });

  it('removes only the first queued message when Send now is pressed', () => {
    const props = createProps();
    render(<ChatScheduledBanner {...props} />);

    fireEvent.click(screen.getByText('chat.sendNow'));

    const updateQueue = vi.mocked(props.setScheduledMessages).mock.calls[0][0] as (
      previous: ScheduledMessageItem[],
    ) => ScheduledMessageItem[];
    expect(updateQueue(queue)).toEqual([queue[1]]);

    const updateMessages = vi.mocked(props.setMessages).mock.calls[0][0] as (
      previous: ChatMessage[],
    ) => ChatMessage[];
    const added = updateMessages([]);
    expect(added).toHaveLength(1);
    expect(added[0].text).toBe('First scheduled message');
    expect(added[0].senderId).toBe('me');
    expect(added[0].isRead).toBe(true);
    expect(props.triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessageSentNow');
  });

  it('clears the queued messages only when the cancel action is pressed', () => {
    const props = createProps();
    render(<ChatScheduledBanner {...props} />);

    fireEvent.click(screen.getByTitle('common.cancel'));

    expect(props.setScheduledMessages).toHaveBeenCalledWith([]);
    expect(props.triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessagesCancelled');
    expect(props.setMessages).not.toHaveBeenCalled();
  });

  it('does not render a banner when no messages are scheduled', () => {
    render(<ChatScheduledBanner {...createProps([])} />);
    expect(screen.queryByTestId('scheduled-queue-banner')).toBeNull();
  });
});
