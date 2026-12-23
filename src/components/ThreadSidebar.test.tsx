/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ChatMessage, ContactProfile } from '../types/messenger';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
const mockMessages = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
}));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../lib/chats/chatRepository', () => ({
  chatRepository: {
    getMessages: () => mockMessages.rows,
    getProfile: () => ({ name: 'Alex', avatar: '' }),
  },
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ alt, className }: { alt: string; className?: string }) => (
    <div role="img" aria-label={alt || 'Avatar'} className={className} />
  ),
}));

vi.mock('../lib/ui', () => ({
  NovaIconButton: ({
    label,
    onClick,
  }: {
    label: string;
    onClick: () => void;
  }) => (
    <button type="button" aria-label={label} onClick={onClick}>
      {label}
    </button>
  ),
}));

import { ThreadSidebar } from './ThreadSidebar';

const rootMessage = {
  id: 'root-1',
  senderId: 'peer-1',
  senderName: 'Alex',
  text: 'The project is ready',
  time: '10:00',
  createdAt: 1,
} as unknown as ChatMessage;

const replyMessage = {
  id: 'reply-1',
  senderId: 'me',
  text: 'Thanks, I will review it',
  time: '10:05',
  createdAt: 2,
  replyTo: { id: 'root-1', senderName: 'Alex' },
} as unknown as ChatMessage;

const profile = { name: 'Alex', avatar: '' } as ContactProfile;

describe('ThreadSidebar reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    mockMessages.rows = [rootMessage, replyMessage] as unknown as Array<Record<string, unknown>>;
  });

  it('renders thread content without the side entrance or card transitions when reduced motion is preferred', () => {
    render(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={vi.fn()}
        profile={profile}
      />,
    );

    const sidebar = screen.getByRole('complementary');
    const threadCards = Array.from(sidebar.querySelectorAll('[role="button"]'));

    expect(sidebar.className).not.toContain('animate-in');
    expect(threadCards).toHaveLength(2);
    for (const card of threadCards) {
      expect(card.className).not.toContain('transition-all');
    }
    expect(screen.getByText('The project is ready')).toBeInTheDocument();
    expect(screen.getByText('Thanks, I will review it')).toBeInTheDocument();
  });

  it('keeps the side entrance and card feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={vi.fn()}
        profile={profile}
      />,
    );

    const sidebar = screen.getByRole('complementary');
    const threadCard = screen.getByRole('button', { name: 'Thread message from Alex' });

    expect(sidebar.className).toContain('animate-in slide-in-from-right-4 duration-200');
    expect(threadCard.className).toContain('transition-all duration-150');
  });

  it('keeps message navigation and sidebar close actions available', () => {
    const onScrollToMessage = vi.fn();
    const onClose = vi.fn();
    render(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={onClose}
        onScrollToMessage={onScrollToMessage}
        profile={profile}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Thread message from Alex' }));
    expect(onScrollToMessage).toHaveBeenCalledWith('root-1');

    fireEvent.click(screen.getByRole('button', { name: 'common.back' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders nothing without an active thread root', () => {
    const { container } = render(
      <ThreadSidebar
        threadRootId={null}
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={vi.fn()}
        profile={profile}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
