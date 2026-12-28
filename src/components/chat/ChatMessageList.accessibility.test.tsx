import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { ChatMessageList } from './ChatMessageList';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en', changeLanguage: vi.fn(), languages: [] }),
}));

vi.mock('../VirtualizedList', async () => {
  const ReactModule = await import('react');
  return {
    VirtualizedList: ({ items, renderItem }: {
      items: Array<unknown>;
      renderItem: (item: any, index: number) => React.ReactNode;
    }) => ReactModule.createElement(
      'div',
      null,
      items.map((item, index) => ReactModule.createElement(
        ReactModule.Fragment,
        { key: index },
        renderItem(item, index),
      )),
    ),
  };
});

vi.mock('../../lib/ui', async () => {
  const ReactModule = await import('react');
  const IconButton = ReactModule.forwardRef<HTMLButtonElement, {
    label: string;
    icon: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
  }>(({ label, icon, onClick }, ref) => ReactModule.createElement(
    'button',
    { ref, type: 'button', 'aria-label': label, onClick },
    icon,
  ));
  return {
    Avatar: () => ReactModule.createElement('div'),
    NovaIconButton: IconButton,
    NovaMenu: ({ trigger }: { trigger: React.ReactNode }) => ReactModule.createElement(ReactModule.Fragment, null, trigger),
    NovaTooltip: ({ children }: { children: React.ReactNode }) => ReactModule.createElement(ReactModule.Fragment, null, children),
  };
});

vi.mock('./MessageStatus', () => ({ MessageStatus: () => null }));
vi.mock('./MessageMedia', () => ({ MessageMedia: () => null }));

function renderMessage(message: ChatMessage, overrides: Record<string, unknown> = {}) {
  const props = {
    account: { displayName: 'Me', avatar: '' },
    profile: { name: 'Alex', avatar: '' },
    messages: [message],
    renderedMessages: [{ type: 'message', msg: message, groupStart: false }],
    messagesListWrapperRef: { current: null },
    messagesScrollRef: { current: null },
    messagesViewportHeight: 480,
    setShowScrollToBottom: vi.fn(),
    activeReactionMsgId: null,
    setActiveReactionMsgId: vi.fn(),
    highlightedMsgId: null,
    isSearchOpen: false,
    searchQuery: '',
    matchingMessages: [],
    activeMatchIndex: 0,
    matchingMessageIds: new Set<string>(),
    swipingMsgId: null,
    swipeOffset: 0,
    deletingMsgId: null,
    isDraggingRef: { current: false },
    pickerPosition: null,
    pickerTriggerRef: { current: null },
    onOpenReactionMenu: vi.fn(),
    copiedMsgId: null,
    translatingMsgId: null,
    translationResult: null,
    setTranslationResult: vi.fn(),
    editingMsgId: null,
    editingText: '',
    setEditingText: vi.fn(),
    isForwardSelecting: false,
    forwardSelectedIds: new Set<string>(),
    stickerPx: 96,
    isTyping: false,
    typingActivity: 'typing',
    handlePointerDown: vi.fn(),
    handlePointerMove: vi.fn(),
    handlePointerUp: vi.fn(),
    handlePointerCancel: vi.fn(),
    handleSelectReaction: vi.fn(),
    handleReplyMessage: vi.fn(),
    handleTogglePinMessage: vi.fn(),
    handlePinMessage: vi.fn(),
    handleCopyMessage: vi.fn(),
    handleTranslateMessage: vi.fn(),
    handleStartForward: vi.fn(),
    handleStartEdit: vi.fn(),
    handleDeleteMessage: vi.fn(),
    handleJumpToMessage: vi.fn(),
    handleVotePoll: vi.fn(),
    handleRetractVote: vi.fn(),
    handleDownloadDocument: vi.fn(),
    handleBotCallback: vi.fn(),
    handleOpenWebApp: vi.fn(async () => undefined),
    handleRetrySend: vi.fn(),
    handleSaveEdit: vi.fn(),
    handleCancelEdit: vi.fn(),
    setActiveThreadRootId: vi.fn(),
    setMediaLightbox: vi.fn(),
    setTextSelection: vi.fn(),
    triggerPinnedToast: vi.fn(),
    ...overrides,
  } as unknown as React.ComponentProps<typeof ChatMessageList>;

  return render(<ChatMessageList {...props} />);
}

const makeMessage = (overrides: Record<string, unknown> = {}) => ({
  id: 'message-1',
  senderId: 'peer-1',
  text: '',
  time: '12:00',
  createdAt: 1,
  ...overrides,
} as unknown as ChatMessage);

describe('ChatMessageList inline action accessibility', () => {
  it('gives document download buttons a localized name and 44px target', () => {
    renderMessage(makeMessage({
      document: { name: 'report.pdf', size: '4 KB' },
    }));

    const download = screen.getByRole('button', { name: 'chat.downloadDocument' });
    expect(download.className).toContain('min-h-11');
    expect(download.className).toContain('min-w-11');
  });

  it('gives translation dismiss an accessible name and 44px target', () => {
    const message = makeMessage({ senderId: 'me', text: 'Hello' });
    renderMessage(message, {
      translationResult: { msgId: 'message-1', translatedText: 'Hola' },
    });

    const dismiss = screen.getByRole('button', { name: 'common.dismiss' });
    expect(dismiss.className).toContain('min-h-11');
    expect(dismiss.className).toContain('min-w-11');
  });

  it('keeps reply and edit actions at least 44px in the message footer', () => {
    renderMessage(makeMessage({ senderId: 'me', text: 'Hello' }));

    for (const label of ['common.reply', 'chat.messageActions.edit']) {
      const action = screen
        .getAllByRole('button', { name: label })
        .find((button) => button.className.includes('min-h-11'));
      expect(action).toBeDefined();
      expect(action?.className).toContain('min-w-11');
    }
  });

  it('keeps incoming reaction actions at least 44px', () => {
    renderMessage(makeMessage({ text: 'Hello' }));

    const reaction = screen
      .getAllByRole('button', { name: 'common.customReaction' })
      .find((button) => button.className.includes('min-h-11'));
    expect(reaction).toBeDefined();
    expect(reaction?.className).toContain('min-w-11');
  });
});
