import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatMoreMenu } from './ChatMoreMenu';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const buildProps = (overrides: Partial<React.ComponentProps<typeof ChatMoreMenu>> = {}) => ({
  isMoreMenuOpen: true,
  setIsMoreMenuOpen: vi.fn(),
  moreMenuPanelRef: React.createRef<HTMLDivElement>(),
  moreMenuAnchorRef: React.createRef<HTMLButtonElement>(),
  moreMenuPosition: { top: 8, left: 8 },
  onOpenProfile: vi.fn(),
  isGroupChat: false,
  setIsGroupMembersOpen: vi.fn(),
  setActiveHeaderTab: vi.fn(),
  setIsWallpaperModalOpen: vi.fn(),
  handleCycleChatTheme: vi.fn(),
  chatNotificationsEnabled: true,
  toggleChatNotifications: vi.fn(),
  scheduledMessages: [],
  setIsScheduleModalOpen: vi.fn(),
  botId: undefined,
  setIsReportBotOpen: vi.fn(),
  botBlocked: false,
  getBotSession: vi.fn(),
  setBotBlocked: vi.fn(),
  setIsBlockBotConfirm: vi.fn(),
  showToast: vi.fn(),
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ChatMoreMenu modal transitions', () => {
  it('uses compact menu geometry and avoids heavyweight blur transitions', () => {
    const props = buildProps();
    render(<ChatMoreMenu {...props} />);
    const menu = screen.getByRole('menu');
    expect(menu).toHaveClass('nova-chat-more-menu', 'rounded-[12px]');
    expect(menu).not.toHaveClass('backdrop-blur-xl', 'slide-in-from-top-1');
    expect(menu).toHaveAttribute('aria-label', 'chat.chatActions');
  });

  it('keeps each menu item 44px and supports roving keyboard navigation', () => {
    const props = buildProps({
      botId: 'movie_catalog',
      isGroupChat: true,
      scheduledMessages: [{
        id: 'scheduled-1',
        text: 'Later message',
        targetTimestamp: Date.now() + 60_000,
        createdAt: Date.now(),
      } as never],
    });
    render(<ChatMoreMenu {...props} />);

    const menu = screen.getByRole('menu');
    const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    expect(items.length).toBeGreaterThanOrEqual(10);
    for (const item of items) {
      expect(item.className).toContain('min-h-11');
      expect(item.className).toContain('focus-visible:ring-2');
    }

    expect(items[0]).toBe(document.activeElement);
    fireEvent.keyDown(items[0], { key: 'ArrowDown' });
    expect(items[1]).toBe(document.activeElement);
    fireEvent.keyDown(items[1], { key: 'End' });
    expect(items[items.length - 1]).toBe(document.activeElement);
    fireEvent.keyDown(items[items.length - 1], { key: 'ArrowDown' });
    expect(items[0]).toBe(document.activeElement);
    fireEvent.keyDown(items[0], { key: 'Home' });
    expect(items[0]).toBe(document.activeElement);
  });

  it('opens the wallpaper dialog immediately and closes the appearance menu', () => {
    vi.useFakeTimers();
    const props = buildProps();
    render(<ChatMoreMenu {...props} />);

    fireEvent.click(screen.getByTestId('chat-menu-appearance'));

    expect(props.setIsWallpaperModalOpen).toHaveBeenCalledWith(true);
    expect(props.setIsMoreMenuOpen).toHaveBeenCalledWith(false);
  });

  it('waits for the report menu tap to finish before mounting its modal backdrop', () => {
    vi.useFakeTimers();
    const props = buildProps({ botId: 'movie_catalog' });
    render(<ChatMoreMenu {...props} />);

    fireEvent.click(screen.getByTestId('chat-menu-report-bot'));

    expect(props.setIsMoreMenuOpen).toHaveBeenCalledWith(false);
    expect(props.setIsReportBotOpen).not.toHaveBeenCalled();

    vi.runOnlyPendingTimers();
    expect(props.setIsReportBotOpen).toHaveBeenCalledWith(true);
  });
});
