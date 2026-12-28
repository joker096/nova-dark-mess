/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { PinnedMessagesCarousel } from './PinnedMessagesCarousel';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const makeMessage = (id: string, text: string): ChatMessage => ({
  id,
  text,
  time: '12:00',
  senderId: 'me',
  isPinned: true,
} as ChatMessage);

function renderCarousel(overrides: Partial<React.ComponentProps<typeof PinnedMessagesCarousel>> = {}) {
  const props: React.ComponentProps<typeof PinnedMessagesCarousel> = {
    isPinnedCarouselOpen: true,
    pinnedMessages: [makeMessage('pin-1', 'First pinned message'), makeMessage('pin-2', 'Second pinned message')],
    currentPinIndex: 0,
    setCurrentPinIndex: vi.fn(),
    setIsPinnedCarouselOpen: vi.fn(),
    handlePrevPin: vi.fn(),
    handleNextPin: vi.fn(),
    handleUnpinMessage: vi.fn(),
    handleJumpToMessage: vi.fn(),
    profile: { name: 'Alex' },
    ...overrides,
  };
  return { ...render(<PinnedMessagesCarousel {...props} />), props };
}

describe('PinnedMessagesCarousel mobile touch targets', () => {
  it('keeps previous, next and close actions at 44px with visible focus', () => {
    const { props } = renderCarousel();

    const previous = screen.getByRole('button', { name: 'common.previous' });
    const next = screen.getByRole('button', { name: 'common.next' });
    const close = screen.getByRole('button', { name: 'common.close' });

    for (const button of [previous, next, close]) {
      expect(button).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'focus-visible:ring-2');
    }

    fireEvent.click(previous);
    fireEvent.click(next);
    fireEvent.click(close);
    expect(props.handlePrevPin).toHaveBeenCalledOnce();
    expect(props.handleNextPin).toHaveBeenCalledOnce();
    expect(props.setIsPinnedCarouselOpen).toHaveBeenCalledWith(false);
  });

  it('uses a native button for jumping to the pinned message and a separate 44px unpin action', () => {
    const { props } = renderCarousel();

    const jump = screen.getByTestId('pinned-message-jump');
    const unpin = screen.getByTestId('pinned-message-unpin');

    expect(jump.tagName).toBe('BUTTON');
    expect(jump).toHaveAttribute('aria-label', 'chat.replyingTo: First pinned message');
    expect(jump).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(unpin).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'focus-visible:ring-2');

    fireEvent.click(jump);
    fireEvent.click(unpin);
    expect(props.handleJumpToMessage).toHaveBeenCalledWith('pin-1');
    expect(props.handleUnpinMessage).toHaveBeenCalledWith('pin-1', expect.anything());
  });

  it('keeps pagination dots visually compact while exposing 44px hit areas and selected state', () => {
    const { props } = renderCarousel({ currentPinIndex: 1 });

    const first = screen.getByTestId('pinned-message-page-0');
    const second = screen.getByTestId('pinned-message-page-1');
    for (const button of [first, second]) {
      expect(button).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'focus-visible:ring-2');
    }
    expect(first).toHaveAttribute('aria-pressed', 'false');
    expect(second).toHaveAttribute('aria-pressed', 'true');
    expect(second.querySelector('span')).toHaveClass('w-4', 'h-1');

    fireEvent.click(first);
    expect(props.setCurrentPinIndex).toHaveBeenCalledWith(0);
  });

  it('renders no carousel controls while closed', () => {
    renderCarousel({ isPinnedCarouselOpen: false });
    expect(screen.queryByRole('button', { name: 'common.close' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('pinned-message-jump')).not.toBeInTheDocument();
  });
});
