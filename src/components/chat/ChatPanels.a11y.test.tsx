/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import type { ChatMessage } from '../../types/messenger';
import { AudioWaveformPlayer } from '../AudioWaveformPlayer';
import { ChatProtectionCard } from './ChatProtectionCard';
import { ChatPinnedCarousel } from './ChatPinnedCarousel';
import { ChatSearchNavigator } from './ChatSearchNavigator';
import { ChatForwardToolbar } from './ChatForwardToolbar';
import { ChatReplyBanner } from './ChatReplyBanner';
import { ChatScheduledBanner } from './ChatScheduledBanner';
import { ChatMoreMenu } from './ChatMoreMenu';
import { ChatMediaLightbox } from './ChatMediaLightbox';
import { ChatStatusBanners } from './ChatStatusBanners';
import { ChatThreadDialog } from './ChatThreadDialog';
import { TextSelectionMenu } from './TextSelectionMenu';
import { ChatIncomingCallDialog } from './ChatIncomingCallDialog';
import { MessageReactionActions } from './MessageReactionActions';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const message: ChatMessage = {
  id: 'm1',
  senderId: 'other',
  text: 'Hello there',
  time: '10:00',
  isRead: true,
  isPinned: true,
};

// Page-level landmark and color rules do not apply to a single component
// rendered without the app shell, and jsdom does not compute real colors.
const axeOptions: axe.RunOptions = {
  rules: {
    'color-contrast': { enabled: false },
    region: { enabled: false },
    'landmark-one-main': { enabled: false },
    'page-has-heading-one': { enabled: false },
    'skip-link': { enabled: false },
  },
};

async function expectNoViolations() {
  const results = await axe.run(document.body, axeOptions);
  expect(
    results.violations.map((violation) => `${violation.id}: ${violation.help}`),
  ).toEqual([]);
}

afterEach(() => {
  cleanup();
});

describe('chat panels accessibility', () => {
  it('ChatProtectionCard has no axe violations', async () => {
    render(
      <ChatProtectionCard
        isProtectionOpen
        setIsProtectionOpen={vi.fn()}
        protectionDialogRef={{ current: null }}
        chatId="katie"
        isDemoPeer={() => false}
        profile={{ name: 'Katie' }}
        peerFingerprint="abc123"
        peerKeyChanges={[]}
        keyChangedLabel="Key changed"
        disappearAfter={0}
      />,
    );
    await expectNoViolations();
  });

  it('ChatPinnedCarousel has no axe violations', async () => {
    render(
      <ChatPinnedCarousel
        isPinnedCarouselOpen
        setIsPinnedCarouselOpen={vi.fn()}
        pinnedMessages={[message]}
        currentPinIndex={0}
        setCurrentPinIndex={vi.fn()}
        currentPinnedMsg={message}
        profile={{ name: 'Katie' }}
        handlePrevPin={vi.fn()}
        handleNextPin={vi.fn()}
        handleJumpToMessage={vi.fn()}
        handleUnpinMessage={vi.fn()}
      />,
    );
    expect(screen.getByText('chat.pinnedMessages')).toBeTruthy();
    await expectNoViolations();
  });

  it('ChatSearchNavigator has no axe violations', async () => {
    render(
      <ChatSearchNavigator
        isSearchOpen
        searchQuery="hello"
        matchingMessages={[message]}
        activeMatchIndex={0}
        searchFilterMode="context"
        handlePrevMatch={vi.fn()}
        handleNextMatch={vi.fn()}
      />,
    );
    expect(screen.getByText(/chat.searchMatchCount/)).toBeTruthy();
    await expectNoViolations();
  });

  it('ChatStatusBanners exposes localized search and forwarding labels', async () => {
    render(
      <ChatStatusBanners
        isSearchOpen
        searchQuery="hello"
        matchingMessages={[message]}
        activeMatchIndex={0}
        searchFilterMode="filtered"
        handlePrevMatch={vi.fn()}
        handleNextMatch={vi.fn()}
        isForwardSelecting
        forwardSelectedIds={new Set(['m1', 'm2'])}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={vi.fn()}
        replyingTo={message}
        setReplyingTo={vi.fn()}
        handleJumpToMessage={vi.fn()}
        scheduledMessages={[]}
        setScheduledMessages={vi.fn()}
        setMessages={vi.fn()}
        triggerPinnedToast={vi.fn()}
        profile={{ name: 'Katie' }}
      />,
    );
    expect(screen.getByText('chat.searchWordLabel')).toBeTruthy();
    expect(screen.getByText(/chat.searchMatchCount/)).toBeTruthy();
    expect(screen.getByText(/chat.searchMatchCount/).parentElement?.textContent).toContain('chat.searchFilteredView');
    expect(screen.getByText('chat.manyMessagesSelected')).toBeTruthy();
    expect(screen.getByText('chat.tapMessagesToSelect')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common.forward' })).toBeTruthy();
    await expectNoViolations();
  });

  it('ChatThreadDialog uses a localized dialog name and close action', async () => {
    render(
      <ChatThreadDialog
        activeThreadRootId="m1"
        messages={[message]}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'chat.thread' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common.close' })).toBeTruthy();
    await expectNoViolations();
  });

  it('TextSelectionMenu exposes localized copy and translate actions', async () => {
    render(
      <TextSelectionMenu
        position={{ x: 100, y: 100 }}
        onClose={vi.fn()}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
      />,
    );
    expect(screen.getByRole('group', { name: 'chat.chatActions' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common.copy' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'chat.translate' })).toBeTruthy();
    await expectNoViolations();
  });

  it('ChatIncomingCallDialog localizes the call mode and actions', async () => {
    render(
      <ChatIncomingCallDialog
        incomingCall={{ callId: 'call-1', mode: 'video', from: 'peer-1' }}
        profileName="Katie"
        onAccept={vi.fn()}
        onDecline={vi.fn()}
      />,
    );
    expect(screen.getByText('chat.videoCall')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'videoCall.decline' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'videoCall.accept' })).toBeTruthy();
    await expectNoViolations();
  });

  it('ChatForwardToolbar opens the recipient picker for selected messages', () => {
    const handleOpenForwardModal = vi.fn();
    render(
      <ChatForwardToolbar
        isForwardSelecting
        forwardSelectedIds={new Set(['m1', 'm2'])}
        handleOpenForwardModal={handleOpenForwardModal}
        handleCancelForward={vi.fn()}
      />,
    );
    expect(screen.getByTestId('chat-forward-toolbar')).toBeTruthy();
    fireEvent.click(screen.getByTestId('chat-forward-open-recipient'));
    expect(handleOpenForwardModal).toHaveBeenCalledTimes(1);
  });

  it('disables forward toolbar press transitions for reduced-motion users', () => {
    render(
      <ChatForwardToolbar
        isForwardSelecting
        forwardSelectedIds={new Set(['m1'])}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={vi.fn()}
      />,
    );

    const forward = screen.getByTestId('chat-forward-open-recipient');
    const cancel = screen.getByRole('button', { name: 'common.cancel' });
    for (const button of [forward, cancel]) {
      expect(button.className).toContain('motion-reduce:transition-none');
      expect(button.className).toContain('motion-reduce:active:scale-100');
    }
  });

  it('ChatForwardToolbar cancels message selection', () => {
    const handleCancelForward = vi.fn();
    render(
      <ChatForwardToolbar
        isForwardSelecting
        forwardSelectedIds={new Set(['m1'])}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={handleCancelForward}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(handleCancelForward).toHaveBeenCalledTimes(1);
  });

  it('ChatForwardToolbar does not render when forward selection is inactive', () => {
    render(
      <ChatForwardToolbar
        isForwardSelecting={false}
        forwardSelectedIds={new Set()}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('chat-forward-toolbar')).toBeNull();
  });

  it('ChatForwardToolbar has no axe violations', async () => {
    render(
      <ChatForwardToolbar
        isForwardSelecting
        forwardSelectedIds={new Set(['m1'])}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={vi.fn()}
      />,
    );
    await expectNoViolations();
  });

  it('ChatReplyBanner jumps to the quoted message using an accessible button', () => {
    const handleJumpToMessage = vi.fn();
    render(
      <ChatReplyBanner
        replyingTo={message}
        profile={{ name: 'Katie' }}
        handleJumpToMessage={handleJumpToMessage}
        setReplyingTo={vi.fn()}
        triggerPinnedToast={vi.fn()}
      />,
    );
    const jumpButton = screen.getByRole('button', { name: 'chat.jumpToMessage: Hello there' });
    expect(jumpButton).toBeTruthy();
    fireEvent.click(jumpButton);
    expect(handleJumpToMessage).toHaveBeenCalledWith('m1');
  });

  it('ChatReplyBanner cancels the reply and announces the localized toast', () => {
    const setReplyingTo = vi.fn();
    const triggerPinnedToast = vi.fn();
    render(
      <ChatReplyBanner
        replyingTo={message}
        profile={{ name: 'Katie' }}
        handleJumpToMessage={vi.fn()}
        setReplyingTo={setReplyingTo}
        triggerPinnedToast={triggerPinnedToast}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(setReplyingTo).toHaveBeenCalledWith(null);
    expect(triggerPinnedToast).toHaveBeenCalledWith('chat.replyCancelled');
  });

  it('ChatReplyBanner does not render when no message is being replied to', () => {
    render(
      <ChatReplyBanner
        replyingTo={null}
        profile={{ name: 'Katie' }}
        handleJumpToMessage={vi.fn()}
        setReplyingTo={vi.fn()}
        triggerPinnedToast={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('chat-reply-banner')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ChatReplyBanner has no axe violations', async () => {
    render(
      <ChatReplyBanner
        replyingTo={message}
        profile={{ name: 'Katie' }}
        handleJumpToMessage={vi.fn()}
        setReplyingTo={vi.fn()}
        triggerPinnedToast={vi.fn()}
      />,
    );
    await expectNoViolations();
  });

  it('ChatScheduledBanner has no axe violations', async () => {
    render(
      <ChatScheduledBanner
        scheduledMessages={[
          { id: 's1', text: 'Later', targetTimestamp: Date.now(), formattedTime: '10:00' },
        ]}
        setScheduledMessages={vi.fn()}
        setMessages={vi.fn()}
        triggerPinnedToast={vi.fn()}
      />,
    );
    await expectNoViolations();
  });

  it('ChatMoreMenu has no axe violations', async () => {
    render(
      <ChatMoreMenu
        isMoreMenuOpen
        setIsMoreMenuOpen={vi.fn()}
        moreMenuPanelRef={createRef<HTMLDivElement>()}
        moreMenuPosition={{ top: 8, left: 8 }}
        onOpenProfile={vi.fn()}
        isGroupChat={false}
        setIsGroupMembersOpen={vi.fn()}
        setActiveHeaderTab={vi.fn()}
        setIsWallpaperModalOpen={vi.fn()}
        handleCycleChatTheme={vi.fn()}
        chatNotificationsEnabled
        toggleChatNotifications={vi.fn()}
        scheduledMessages={[]}
        setIsScheduleModalOpen={vi.fn()}
        botId="echo_bot"
        setIsReportBotOpen={vi.fn()}
        botBlocked={false}
        setBotBlocked={vi.fn()}
        setIsBlockBotConfirm={vi.fn()}
        showToast={vi.fn()}
      />,
    );
    await expectNoViolations();
  });

  it('ChatMoreMenu supports arrow, Home, End and Escape keyboard controls', () => {
    const setIsMoreMenuOpen = vi.fn();
    const moreMenuPanelRef = createRef<HTMLDivElement>();
    const moreMenuAnchorRef = createRef<HTMLButtonElement>();
    render(
      <>
        <button ref={moreMenuAnchorRef} type="button">Chat actions trigger</button>
        <ChatMoreMenu
        isMoreMenuOpen
        setIsMoreMenuOpen={setIsMoreMenuOpen}
        moreMenuPanelRef={moreMenuPanelRef}
        moreMenuAnchorRef={moreMenuAnchorRef}
        moreMenuPosition={{ top: 8, left: 8 }}
        onOpenProfile={vi.fn()}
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
        />
      </>,
    );
    const menu = screen.getByRole('menu', { name: 'chat.chatActions' });
    const items = screen.getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'End' });
    expect(items[items.length - 1]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(setIsMoreMenuOpen).toHaveBeenCalledWith(false);
    expect(moreMenuAnchorRef.current).toHaveFocus();
  });

  it('ChatMoreMenu closes on outside click and restores focus to its trigger', () => {
    const setIsMoreMenuOpen = vi.fn();
    const moreMenuPanelRef = createRef<HTMLDivElement>();
    const moreMenuAnchorRef = createRef<HTMLButtonElement>();
    render(
      <>
        <button ref={moreMenuAnchorRef} type="button">Chat actions trigger</button>
        <ChatMoreMenu
          isMoreMenuOpen
          setIsMoreMenuOpen={setIsMoreMenuOpen}
          moreMenuPanelRef={moreMenuPanelRef}
          moreMenuAnchorRef={moreMenuAnchorRef}
          moreMenuPosition={{ top: 8, left: 8 }}
          onOpenProfile={vi.fn()}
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
        />
      </>,
    );

    const outsideClickLayer = document.body.querySelector('.fixed.inset-0.z-40');
    expect(outsideClickLayer).toBeTruthy();
    fireEvent.click(outsideClickLayer!);

    expect(setIsMoreMenuOpen).toHaveBeenCalledWith(false);
    expect(moreMenuAnchorRef.current).toHaveFocus();
  });

  it('ChatMoreMenu closes on Tab and restores focus to its trigger', () => {
    const setIsMoreMenuOpen = vi.fn();
    const moreMenuPanelRef = createRef<HTMLDivElement>();
    const moreMenuAnchorRef = createRef<HTMLButtonElement>();
    render(
      <>
        <button ref={moreMenuAnchorRef} type="button">Chat actions trigger</button>
        <ChatMoreMenu
          isMoreMenuOpen
          setIsMoreMenuOpen={setIsMoreMenuOpen}
          moreMenuPanelRef={moreMenuPanelRef}
          moreMenuAnchorRef={moreMenuAnchorRef}
          moreMenuPosition={{ top: 8, left: 8 }}
          onOpenProfile={vi.fn()}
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
        />
      </>,
    );

    fireEvent.keyDown(screen.getByRole('menu', { name: 'chat.chatActions' }), { key: 'Tab' });

    expect(setIsMoreMenuOpen).toHaveBeenCalledWith(false);
    expect(moreMenuAnchorRef.current).toHaveFocus();
  });

  it('ChatMediaLightbox has no axe violations', async () => {
    render(
      <ChatMediaLightbox
        mediaLightbox={{ urls: ['https://example.com/a.png'], index: 0 }}
        setMediaLightbox={vi.fn()}
        mediaLightboxRef={{ current: null }}
        mediaScale={1}
        setMediaScale={vi.fn()}
        mediaPosition={{ x: 0, y: 0 }}
        setMediaPosition={vi.fn()}
        mediaTouchStartRef={{ current: null }}
        triggerPinnedToast={vi.fn()}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'chat.mediaViewer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'chat.closeMediaViewer' })).toBeTruthy();
    await expectNoViolations();
  });

  it('AudioWaveformPlayer exposes a name for its play control and seek bars', async () => {
    render(
      <AudioWaveformPlayer
        voiceNote={{
          duration: '0:10',
          durationSeconds: 10,
          waveform: [20, 35, 50, 70, 90, 60, 40, 65, 80, 95],
        }}
      />,
    );
    await expectNoViolations();
  });
  it('MessageReactionActions exposes an accessible reaction group and dismiss action', async () => {
    const onSelectReaction = vi.fn();
    const onDismiss = vi.fn();
    render(
      <MessageReactionActions
        message={message}
        emojis={['😊', '❤️']}
        position={{ top: 12, left: 12 }}
        copied={false}
        translating={false}
        translate={(key) => key}
        onDismiss={onDismiss}
        onSelectReaction={onSelectReaction}
        onReply={vi.fn()}
        onTogglePin={vi.fn()}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
        onForward={vi.fn()}
      />,
    );
    expect(screen.getByRole('group', { name: 'chat.chatActions' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'chat.messageActions.react: 😊' }));
    expect(onSelectReaction).toHaveBeenCalledWith('m1', '😊');
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await expectNoViolations();
  });

});
