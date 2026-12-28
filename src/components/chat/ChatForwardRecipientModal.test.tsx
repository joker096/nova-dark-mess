import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatForwardRecipientModal } from './ChatForwardRecipientModal';

const mockListChats = vi.hoisted(() => vi.fn());
const mockTranslations = vi.hoisted((): Record<string, string> => ({
  'common.forward': 'Forward',
  'common.close': 'Close',
  'chat.forwardNoRecipients': 'No chats available',
  'chat.forwardNoRecipientsHint': 'Create another chat before forwarding a message.',
}));

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => mockTranslations[key] ?? key }),
}));
vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));
vi.mock('../../lib/chats/chatRepository', () => ({
  chatRepository: { listChats: mockListChats },
}));
vi.mock('../LazyMedia', () => ({
  LazyMedia: ({ alt }: { alt: string }) => <div role="img" aria-label={alt || 'avatar'} />,
}));

describe('ChatForwardRecipientModal', () => {
  beforeEach(() => {
    mockListChats.mockReturnValue([
      { id: 'source-chat', type: 'direct', name: 'Source chat', avatar: '' },
      { id: 'target-chat', type: 'direct', name: 'Target chat', avatar: '' },
      { id: 'news-channel', type: 'channel', name: 'News channel', avatar: '' },
    ]);
  });

  it('renders a bounded recipient list and forwards to a direct chat', () => {
    const onClose = vi.fn();
    const onForwardToChat = vi.fn();
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source-chat"
        onClose={onClose}
        onForwardToChat={onForwardToChat}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Forward' });
    expect(dialog).toHaveAttribute('data-testid', 'chat-forward-dialog');
    expect(dialog.className).toContain('nova-forward-dialog');
    expect(dialog.className).toContain('rounded-t-[14px]');
    expect(dialog.className).toContain('sm:rounded-[14px]');
    expect(dialog.className).toContain('motion-reduce:animate-none');
    expect(screen.getByTestId('forward-recipient-list').className).toContain('nova-forward-list');
    expect(dialog.querySelector('.nova-forward-close')).toBeTruthy();
    const recipient = screen.getByTestId('forward-recipient-target-chat');
    expect(recipient).toHaveAttribute('aria-label', 'Target chat, chat.directChat');
    expect(recipient).toHaveClass('min-h-11', 'focus-visible:ring-2');
    recipient.focus();
    expect(recipient).toHaveFocus();
    expect(screen.queryByText('Source chat')).toBeNull();
    expect(screen.queryByText('News channel')).toBeNull();

    fireEvent.click(screen.getByText('Target chat'));
    expect(onForwardToChat).toHaveBeenCalledWith('target-chat');
  });


  it('explains when there are no other chats to forward to', () => {
    mockListChats.mockReturnValue([
      { id: 'source-chat', type: 'direct', name: 'Source chat', avatar: '' },
      { id: 'news-channel', type: 'channel', name: 'News channel', avatar: '' },
    ]);
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source-chat"
        onClose={vi.fn()}
        onForwardToChat={vi.fn()}
      />,
    );

    expect(screen.getByTestId('forward-empty-state')).toHaveAttribute('role', 'status');
    expect(screen.getByText('No chats available')).toBeVisible();
    expect(screen.getByText('Create another chat before forwarding a message.')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Source chat|News channel/ })).toBeNull();
  });

  it('closes from the 44px close control', () => {
    const onClose = vi.fn();
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source-chat"
        onClose={onClose}
        onForwardToChat={vi.fn()}
      />,
    );
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveAttribute('data-testid', 'chat-forward-close');
    expect(close.className).toContain('min-h-11');
    expect(close.className).toContain('min-w-11');
    expect(close.className).toContain('focus-visible:ring-2');
    expect(close.className).toContain('nova-forward-close');
    close.focus();
    expect(close).toHaveFocus();
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
