/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));
vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));
vi.mock('../../lib/chats/chatRepository', () => ({
  chatRepository: {
    listChats: () => [
      { id: 'current', type: 'direct', name: 'Current', avatar: '' },
      { id: 'friend', type: 'direct', name: 'Friend', avatar: '' },
    ],
  },
}));
vi.mock('../LazyMedia', () => ({
  LazyMedia: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

import { ChatForwardRecipientModal } from './ChatForwardRecipientModal';

describe('ChatForwardRecipientModal reduced motion', () => {
  beforeEach(() => { motionPreference.reduced = true; });

  it('disables button transitions when reduced motion is preferred', () => {
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="current"
        onClose={vi.fn()}
        onForwardToChat={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'common.close' }).className)
      .toContain('motion-reduce:transition-none');
    expect(screen.getByRole('button', { name: /Friend/ }).className)
      .toContain('motion-reduce:transition-none');
  });

  it('preserves recipient forwarding behavior', () => {
    const onForwardToChat = vi.fn();
    render(
      <ChatForwardRecipientModal
        isOpen
        chatId="current"
        onClose={vi.fn()}
        onForwardToChat={onForwardToChat}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Friend/ }));
    expect(onForwardToChat).toHaveBeenCalledWith('friend');
  });
});
