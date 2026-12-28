/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { PinnedMessagesCarousel } from './PinnedMessagesCarousel';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count ? `${key} ${options.count}` : key,
  }),
}));

const message = (id: string, text: string): ChatMessage => ({
  id,
  senderId: 'me',
  text,
  time: '10:25',
  system: false,
  deleted: false,
} as ChatMessage);

const renderCarousel = (overrides: Partial<ComponentProps<typeof PinnedMessagesCarousel>> = {}) => {
  const props = {
    isPinnedCarouselOpen: true,
    pinnedMessages: [message('pinned-1', 'A pinned message')],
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
};

describe('PinnedMessagesCarousel', () => {
  it('does not render when closed', () => {
    const { container } = renderCarousel({ isPinnedCarouselOpen: false });
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a localized, keyboard-focusable jump action and a separate 44px unpin action', () => {
    const { props } = renderCarousel();
    const region = screen.getByRole('region', { name: 'chat.pinnedMessages' });
    const jump = screen.getByRole('button', { name: 'chat.jumpToMessage' });
    const unpin = screen.getByRole('button', { name: 'common.unpin' });

    expect(region).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'chat.pinnedMessages' })).toBeInTheDocument();
    expect(jump.className).toContain('min-h-11');
    expect(jump.className).toContain('focus-visible:ring-2');
    expect(unpin.className).toContain('min-h-11');
    expect(unpin.className).toContain('min-w-11');

    fireEvent.click(jump);
    expect(props.handleJumpToMessage).toHaveBeenCalledWith('pinned-1');
    fireEvent.click(unpin);
    expect(props.handleUnpinMessage).toHaveBeenCalledWith('pinned-1', expect.any(Object));
    expect(props.handleJumpToMessage).toHaveBeenCalledTimes(1);
  });

  it('keeps carousel navigation and pagination controls at 44px touch targets', () => {
    const { props } = renderCarousel({
      pinnedMessages: [message('pinned-1', 'First'), message('pinned-2', 'Second')],
    });
    const previous = screen.getByRole('button', { name: 'common.previous' });
    const next = screen.getByRole('button', { name: 'common.next' });
    const secondDot = screen.getByRole('button', { name: 'chat.goToPinnedMessage 2' });

    for (const control of [previous, next, secondDot]) {
      expect(control.className).toContain('min-h-11');
      expect(control.className).toContain('min-w-11');
      expect(control.className).toContain('focus-visible:ring-2');
    }

    fireEvent.click(previous);
    fireEvent.click(next);
    fireEvent.click(secondDot);
    expect(props.handlePrevPin).toHaveBeenCalledOnce();
    expect(props.handleNextPin).toHaveBeenCalledOnce();
    expect(props.setCurrentPinIndex).toHaveBeenCalledWith(1);
  });

  it('localizes the empty state and closes the carousel', () => {
    const { props } = renderCarousel({ pinnedMessages: [] });
    expect(screen.getByText('chat.noPinnedMessages')).toBeInTheDocument();
    expect(screen.getByText('chat.noPinnedMessagesHint')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(props.setIsPinnedCarouselOpen).toHaveBeenCalledWith(false);
  });
});
