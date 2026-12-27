import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatStatusBanners } from './ChatStatusBanners';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en', changeLanguage: vi.fn(), languages: [] }),
}));

const defaults = {
  isSearchOpen: false,
  searchQuery: '',
  matchingMessages: [],
  activeMatchIndex: 0,
  searchFilterMode: 'context' as const,
  handlePrevMatch: vi.fn(),
  handleNextMatch: vi.fn(),
  isForwardSelecting: false,
  forwardSelectedIds: new Set<string>(),
  handleOpenForwardModal: vi.fn(),
  handleCancelForward: vi.fn(),
  replyingTo: null,
  setReplyingTo: vi.fn(),
  handleJumpToMessage: vi.fn(),
  scheduledMessages: [],
  setScheduledMessages: vi.fn(),
  setMessages: vi.fn(),
  triggerPinnedToast: vi.fn(),
  profile: { name: 'Alex' },
};

describe('ChatStatusBanners compact surfaces', () => {
  it('renders a low-blur search navigator with square 44px controls', () => {
    render(
      <ChatStatusBanners
        {...defaults}
        isSearchOpen
        searchQuery="needle"
        matchingMessages={[{ id: 'message-1', senderId: 'peer', text: 'needle' } as any]}
      />,
    );
    const banner = screen.getByTestId('chat-search-match-banner');
    expect(banner.className).toContain('backdrop-blur-[2px]');
    expect(banner.className).toContain('rounded-[14px]');
    for (const label of ['common.previous', 'common.next']) {
      const button = screen.getByRole('button', { name: label });
      expect(button.className).toContain('h-11 w-11');
      expect(button.className).toContain('rounded-[8px]');
    }
  });

  it('keeps forward, reply and scheduled-message actions accessible', () => {
    const { rerender } = render(
      <ChatStatusBanners {...defaults} isForwardSelecting forwardSelectedIds={new Set(['m1'])} />,
    );
    const forwardBanner = screen.getByTestId('chat-forward-selection-banner');
    expect(forwardBanner.className).toContain('backdrop-blur-[2px]');
    expect(screen.getByRole('button', { name: 'common.forward' }).className).toContain('rounded-[10px]');
    expect(screen.getByRole('button', { name: 'common.cancel' }).className).toContain('h-11 w-11');

    rerender(
      <ChatStatusBanners
        {...defaults}
        replyingTo={{ id: 'm1', senderId: 'peer', text: 'hello' } as any}
      />,
    );
    const replyBanner = screen.getByTestId('chat-reply-preview-banner');
    expect(replyBanner.className).toContain('backdrop-blur-[2px]');
    expect(screen.getByRole('button', { name: 'common.cancel' }).className).toContain('h-11 w-11');

    rerender(
      <ChatStatusBanners
        {...defaults}
        scheduledMessages={[{ id: 's1', formattedTime: '12:30', targetTimestamp: 1 }]}
      />,
    );
    expect(screen.getByTestId('chat-scheduled-messages-banner').className).toContain('backdrop-blur-[2px]');
    expect(screen.getByRole('button', { name: 'chat.scheduledMessagesCancelled' }).className).toContain('h-11 w-11');
  });
});
