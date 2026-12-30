/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { createRef, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ChatComposer } from './ChatComposer';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));
vi.mock('../LazyMedia', () => ({ LazyMedia: () => null }));
vi.mock('../VoiceMemoInput', () => ({ VoiceMemoInput: () => null }));
vi.mock('./ChatAttachmentMenu', () => ({ ChatAttachmentMenu: () => null }));
vi.mock('./ChatEmojiQuickBar', () => ({ ChatEmojiQuickBar: () => null }));
vi.mock('./CommandMenu', () => ({ CommandMenu: () => null }));
vi.mock('./StickerPickerDrawer', () => ({ StickerPickerDrawer: () => null }));

type ComposerProps = ComponentProps<typeof ChatComposer>;

function renderComposer(overrides: Partial<ComposerProps> = {}) {
  const props = {
    chatId: 'chat-1',
    profile: { name: 'Alex' },
    botId: 'bot-1',
    botCommands: [{ command: 'help', description: 'Help' }],
    receiptManager: { sendReceipt: vi.fn() },
    mainInputRef: createRef<HTMLTextAreaElement>(),
    voiceMemoRef: createRef<never>(),
    attachmentMenuRef: createRef<HTMLDivElement>(),
    emojiBarRef: createRef<HTMLDivElement>(),
    sendOptionsPanelRef: createRef<HTMLDivElement>(),
    sendOptionsPosition: { top: 120, left: 24 },
    isSendOptionsOpen: true,
    setIsSendOptionsOpen: vi.fn(),
    openSendOptions: vi.fn(),
    sendSilently: false,
    setSendSilently: vi.fn(),
    disappearAfter: 0,
    setDisappearAfter: vi.fn(),
    viewOnceMode: false,
    setViewOnceMode: vi.fn(),
    isAttachmentMenuOpen: false,
    setIsAttachmentMenuOpen: vi.fn(),
    isEmojiPickerOpen: false,
    setIsEmojiPickerOpen: vi.fn(),
    isFileModalOpen: false,
    setIsFileModalOpen: vi.fn(),
    isStickerDrawerOpen: false,
    setIsStickerDrawerOpen: vi.fn(),
    mediaPreferences: {},
    setMediaPreferences: vi.fn(),
    stagedAttachment: null,
    setStagedAttachment: vi.fn(),
    inputText: 'Draft message',
    setInputText: vi.fn(),
    replyingTo: null,
    commandMenuOpen: true,
    setCommandMenuOpen: vi.fn(),
    formatState: { bold: true, italic: false, code: false, strike: false },
    wrapSelection: vi.fn(),
    scheduledMessages: [],
    setIsScheduleModalOpen: vi.fn(),
    setRecordedVoiceNote: vi.fn(),
    isSearchOpen: false,
    handleAttachItem: vi.fn(),
    handleSendSticker: vi.fn(),
    handleSendGif: vi.fn(),
    handleInsertStickerText: vi.fn(),
    handleSendVoiceNote: vi.fn(),
    handleSendMessage: vi.fn(),
    handleSendPointerDown: vi.fn(),
    handleSendPointerUp: vi.fn(),
    handleSendPointerCancel: vi.fn(),
    triggerPinnedToast: vi.fn(),
    ...overrides,
  } as unknown as ComposerProps;

  return render(<ChatComposer {...props} />);
}

describe('ChatComposer visual and accessibility controls', () => {
  it('keeps composer actions at 44px and exposes selected states and keyboard focus', () => {
    renderComposer();

    const actions = [
      screen.getByRole('button', { name: 'chat.sendOptions.title' }),
      screen.getByRole('button', { name: 'common.attach' }),
      screen.getByRole('button', { name: 'bot.commands' }),
      screen.getByRole('button', { name: 'common.react' }),
      screen.getByRole('button', { name: 'common.send' }),
    ];

    actions.forEach((button) => {
      expect(button.className).toContain('focus-visible:ring-2');
    });

    expect(actions[0].className).toContain('w-11 h-11');
    expect(actions[1].className).toContain('w-11 h-11');
    expect(actions[2].className).toContain('min-w-11 min-h-11');
    expect(actions[3].className).toContain('min-w-11 min-h-11');
    expect(actions[2]).toHaveAttribute('aria-pressed', 'true');
    expect(actions[3]).toHaveAttribute('aria-pressed', 'false');
    expect(actions[4]).toHaveAttribute('aria-label', 'common.send');
    expect(actions[4].className).toContain('motion-reduce:transition-none');

    const bold = screen.getByRole('button', { name: 'chat.format.bold' });
    const italic = screen.getByRole('button', { name: 'chat.format.italic' });
    expect(bold.className).toContain('w-11 h-11');
    expect(bold.className).toContain('focus-visible:ring-2');
    expect(bold).toHaveAttribute('aria-pressed', 'true');
    expect(italic).toHaveAttribute('aria-pressed', 'false');
  });

  it('announces staged attachments and keeps removal keyboard-accessible', () => {
    renderComposer({
      stagedAttachment: {
        document: { name: 'brief.pdf', size: '1 MB' },
      } as unknown as ComposerProps['stagedAttachment'],
    });

    const preview = screen.getByTestId('staged-attachment-preview');
    expect(preview).toHaveAttribute('aria-live', 'polite');
    expect(preview).toHaveAttribute('aria-atomic', 'true');
    expect(preview.className).toContain('motion-reduce:animate-none');
    expect(screen.getByText('brief.pdf')).toBeInTheDocument();

    const remove = screen.getByRole('button', { name: 'chat.removeAttachment' });
    expect(remove.className).toContain('min-w-11 min-h-11');
    expect(remove.className).toContain('focus-visible:ring-2');
    expect(remove.className).toContain('motion-reduce:transition-none');
  });

  it('removes a staged attachment when its accessible action is activated', () => {
    const setStagedAttachment = vi.fn();
    renderComposer({
      stagedAttachment: {
        document: { name: 'brief.pdf', size: '1 MB' },
      } as unknown as ComposerProps['stagedAttachment'],
      setStagedAttachment,
    });

    fireEvent.click(screen.getByRole('button', { name: 'chat.removeAttachment' }));
    expect(setStagedAttachment).toHaveBeenCalledWith(null);
  });

  it('uses a labelled control group with 44px keyboard-visible send options', () => {
    renderComposer();

    const options = screen.getByRole('group', { name: 'chat.sendOptions.title' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    const silent = within(options).getByRole('button', { name: 'chat.sendOptions.silent' });
    const schedule = within(options).getByRole('button', { name: 'chat.sendOptions.schedule' });
    const viewOnce = within(options).getByRole('button', { name: 'chat.sendOptions.viewOnce' });
    [silent, schedule, viewOnce].forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('focus-visible:ring-2');
    });

    const expiry = within(options).getByRole('button', { name: 'chat.sendOptions.off' });
    expect(expiry.className).toContain('min-h-11');
    expect(expiry.className).toContain('focus-visible:ring-inset');
    expect(expiry).toHaveAttribute('aria-pressed', 'true');
  });
});
