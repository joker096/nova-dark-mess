import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type { ChatMessage } from '../../types/messenger';
import { ChatPinnedCarousel } from './ChatPinnedCarousel';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const firstMessage = {
  id: 'pin-1',
  senderId: 'other',
  text: 'First pinned message',
  time: '10:00',
} as unknown as ChatMessage;

const secondMessage = {
  id: 'pin-2',
  senderId: 'me',
  text: 'Second pinned message',
  time: '10:05',
} as unknown as ChatMessage;

const createProps = (): ComponentProps<typeof ChatPinnedCarousel> => ({
  isPinnedCarouselOpen: true,
  setIsPinnedCarouselOpen: vi.fn(),
  pinnedMessages: [firstMessage, secondMessage],
  currentPinIndex: 0,
  setCurrentPinIndex: vi.fn(),
  currentPinnedMsg: firstMessage,
  profile: { name: 'Katie' },
  handlePrevPin: vi.fn(),
  handleNextPin: vi.fn(),
  handleJumpToMessage: vi.fn(),
  handleUnpinMessage: vi.fn(),
});

describe('ChatPinnedCarousel', () => {
  it('reveals the carousel with a motion state and keeps the existing jump action', () => {
    const props = createProps();
    render(<ChatPinnedCarousel {...props} />);

    const carousel = screen.getByTestId('pinned-message-carousel');
    expect(['spring', 'reduced']).toContain(carousel.getAttribute('data-motion'));
    expect(screen.getByText('First pinned message')).toBeTruthy();

    fireEvent.click(screen.getByTestId('pinned-message-card'));
    expect(props.handleJumpToMessage).toHaveBeenCalledWith('pin-1');
  });

  it('moves one shared active pagination indicator when another pin is selected', () => {
    const props = createProps();
    const view = render(<ChatPinnedCarousel {...props} />);

    const firstPage = screen.getByTestId('pinned-message-page-1');
    const secondPage = screen.getByTestId('pinned-message-page-2');
    expect(firstPage).toHaveAttribute('aria-current', 'step');
    expect(secondPage).not.toHaveAttribute('aria-current', 'step');
    expect(within(firstPage).getByTestId('pinned-message-active-indicator')).toBeTruthy();
    expect(within(secondPage).queryByTestId('pinned-message-active-indicator')).toBeNull();

    fireEvent.click(secondPage);
    expect(props.setCurrentPinIndex).toHaveBeenCalledWith(1);

    view.rerender(
      <ChatPinnedCarousel
        {...props}
        currentPinIndex={1}
        currentPinnedMsg={secondMessage}
      />,
    );

    expect(firstPage).not.toHaveAttribute('aria-current', 'step');
    expect(secondPage).toHaveAttribute('aria-current', 'step');
    expect(within(firstPage).queryByTestId('pinned-message-active-indicator')).toBeNull();
    expect(within(secondPage).getByTestId('pinned-message-active-indicator')).toBeTruthy();
    expect(screen.getByText('Second pinned message')).toBeTruthy();
  });

  it('keeps the close control connected to the existing open state callback', () => {
    const props = createProps();
    render(<ChatPinnedCarousel {...props} />);

    fireEvent.click(screen.getByTitle('common.close'));
    expect(props.setIsPinnedCarouselOpen).toHaveBeenCalledWith(false);
  });
});
