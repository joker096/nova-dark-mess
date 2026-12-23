/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
const mockChats = vi.hoisted(() => ({
  entries: [
    { id: 'source', name: 'Source chat', avatar: '', type: 'direct' },
    { id: 'direct-a', name: 'Alpha', avatar: 'https://example.com/a.png', type: 'direct' },
    { id: 'group-b', name: 'Beta group', avatar: '', type: 'group' },
    { id: 'channel-c', name: 'News channel', avatar: '', type: 'channel' },
  ],
}));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

vi.mock('../../lib/chats/chatRepository', () => ({
  chatRepository: {
    listChats: () => mockChats.entries,
  },
}));

vi.mock('../LazyMedia', () => ({
  LazyMedia: ({ alt, className }: { alt: string; className?: string }) => (
    <div role="img" aria-label={alt || 'Chat avatar'} className={className} />
  ),
}));

import { ChatForwardRecipientModal } from './ChatForwardRecipientModal';

describe('ChatForwardRecipientModal reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('stays hidden while closed', () => {
    const { container } = render(
      <ChatForwardRecipientModal
        isOpen={false}
        chatId="source"
        onClose={vi.fn()}
        onForwardToChat={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('shows only eligible chats without entrance or control transitions when reduced motion is preferred', () => {
    const onClose = vi.fn();
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source"
        onClose={onClose}
        onForwardToChat={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'common.forward' });
    const backdrop = dialog.parentElement as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });
    const alpha = screen.getByRole('button', { name: /Alpha/ });
    const beta = screen.getByRole('button', { name: /Beta group/ });

    expect(dialog.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
    expect(alpha.className).not.toContain('transition');
    expect(beta.className).not.toContain('transition');
    expect(screen.queryByText('Source chat')).toBeNull();
    expect(screen.queryByText('News channel')).toBeNull();

    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps the normal entrance and control feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source"
        onClose={vi.fn()}
        onForwardToChat={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'common.forward' });
    const close = screen.getByRole('button', { name: 'common.close' });
    const alpha = screen.getByRole('button', { name: /Alpha/ });

    expect(dialog.className).toContain('animate-in zoom-in-95 fade-in duration-200');
    expect(close.className).toContain('transition');
    expect(alpha.className).toContain('transition');
  });

  it('forwards to the selected chat without closing or changing other chat state', () => {
    const onForwardToChat = vi.fn();
    const onClose = vi.fn();
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source"
        onClose={onClose}
        onForwardToChat={onForwardToChat}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Beta group/ }));
    expect(onForwardToChat).toHaveBeenCalledWith('group-b');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes from the backdrop and close control, but not from inside the dialog', () => {
    const onClose = vi.fn();
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="source"
        onClose={onClose}
        onForwardToChat={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('dialog', { name: 'common.forward' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
