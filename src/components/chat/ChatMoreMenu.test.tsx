/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatMoreMenu } from './ChatMoreMenu';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

function renderMenu(overrides: Partial<React.ComponentProps<typeof ChatMoreMenu>> = {}) {
  const moreMenuPanelRef = createRef<HTMLDivElement>();
  const moreMenuAnchorRef = createRef<HTMLButtonElement>();
  const setIsMoreMenuOpen = vi.fn();
  const onOpenProfile = vi.fn();

  render(
    <>
      <button ref={moreMenuAnchorRef} type="button">Open menu</button>
      <ChatMoreMenu
        isMoreMenuOpen
        setIsMoreMenuOpen={setIsMoreMenuOpen}
        moreMenuPanelRef={moreMenuPanelRef}
        moreMenuAnchorRef={moreMenuAnchorRef}
        moreMenuPosition={{ top: 40, left: 220 }}
        onOpenProfile={onOpenProfile}
        isGroupChat={false}
        setIsGroupMembersOpen={vi.fn()}
        setActiveHeaderTab={vi.fn()}
        setIsWallpaperModalOpen={vi.fn()}
        handleCycleChatTheme={vi.fn()}
        chatNotificationsEnabled
        toggleChatNotifications={vi.fn()}
        scheduledMessages={[]}
        setIsScheduleModalOpen={vi.fn()}
        setIsReportBotOpen={vi.fn()}
        botBlocked={false}
        setBotBlocked={vi.fn()}
        setIsBlockBotConfirm={vi.fn()}
        showToast={vi.fn()}
        {...overrides}
      />
    </>,
  );

  return { moreMenuAnchorRef, setIsMoreMenuOpen, onOpenProfile };
}

describe('ChatMoreMenu', () => {
  it('renders the portal menu and focuses the first item on open', async () => {
    renderMenu();

    const menu = screen.getByRole('menu', { name: 'chat.chatActions' });
    expect(menu).toHaveAttribute('data-testid', 'chat-more-menu');

    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'chat.contactInfo' })).toHaveFocus();
    });
  });

  it('runs a menu action and closes the menu', () => {
    const { setIsMoreMenuOpen, onOpenProfile } = renderMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: 'chat.contactInfo' }));

    expect(onOpenProfile).toHaveBeenCalledTimes(1);
    expect(setIsMoreMenuOpen).toHaveBeenCalledWith(false);
  });

  it('closes on Escape and restores focus to the trigger', () => {
    const { moreMenuAnchorRef, setIsMoreMenuOpen } = renderMenu();
    const menu = screen.getByRole('menu', { name: 'chat.chatActions' });

    fireEvent.keyDown(menu, { key: 'Escape' });

    expect(setIsMoreMenuOpen).toHaveBeenCalledWith(false);
    expect(moreMenuAnchorRef.current).toHaveFocus();
  });
});
