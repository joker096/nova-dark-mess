import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import type { ChatMessage, ContactProfile } from '../types/messenger';
import { renderWithLanguage } from '../test/renderWithLanguage';

const mockMessages = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
}));

vi.mock('../lib/chats/chatRepository', () => ({
  chatRepository: {
    getMessages: () => mockMessages.rows,
    getProfile: () => null,
  },
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ alt, className }: { alt: string; className?: string }) => (
    <div role="img" aria-label={alt || 'Avatar'} className={className} />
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

describe('ThreadSidebar keyboard accessibility', () => {
  beforeEach(() => {
    mockMessages.rows = [rootMessage, replyMessage] as unknown as Array<Record<string, unknown>>;
  });

  it('activates a focused thread message with Enter', () => {
    const onScrollToMessage = vi.fn();
    renderWithLanguage(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={onScrollToMessage}
        profile={profile}
      />,
    );

    const message = screen.getByRole('button', { name: /The project is ready/ });
    fireEvent.keyDown(message, { key: 'Enter' });

    expect(onScrollToMessage).toHaveBeenCalledOnce();
    expect(onScrollToMessage).toHaveBeenCalledWith('root-1');
  });

  it('activates a focused thread message with Space without scrolling the page', () => {
    const onScrollToMessage = vi.fn();
    renderWithLanguage(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={onScrollToMessage}
        profile={profile}
      />,
    );

    const message = screen.getByRole('button', { name: /Thanks, I will review it/ });
    fireEvent.keyDown(message, { key: ' ' });
    expect(onScrollToMessage).not.toHaveBeenCalled();

    fireEvent.keyUp(message, { key: ' ' });
    expect(onScrollToMessage).toHaveBeenCalledOnce();
    expect(onScrollToMessage).toHaveBeenCalledWith('reply-1');
  });

  it('uses localized copy for own-message labels and reply context', () => {
    renderWithLanguage(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={vi.fn()}
        profile={profile}
      />,
    );

    expect(screen.getAllByText('You')).toHaveLength(2);
    expect(screen.getByText('Replying to Alex...')).toBeInTheDocument();
  });

  it('uses the localized unknown label when sender metadata is missing', () => {
    const unknownMessage = {
      id: 'unknown-1',
      senderId: 'peer-2',
      text: 'Message from an unknown peer',
      time: '10:10',
      createdAt: 3,
      replyTo: { id: 'root-1' },
    } as unknown as ChatMessage;
    mockMessages.rows = [rootMessage, unknownMessage] as unknown as Array<Record<string, unknown>>;

    renderWithLanguage(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={vi.fn()}
      />,
    );

    expect(screen.getByText('Unknown', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Replying to Unknown...')).toBeInTheDocument();
  });

  it('caps the thread sidebar at 360px while allowing narrow viewport width', () => {
    renderWithLanguage(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={vi.fn()}
        profile={profile}
      />,
    );

    const sidebar = screen.getByRole('complementary');
    expect(sidebar.className).toContain('w-full max-w-[360px] md:w-[360px]');

    const messageCard = screen.getByRole('button', { name: /The project is ready/ });
    expect(messageCard.className).toContain('rounded-[14px]');
    expect(messageCard.className).not.toContain('rounded-[22px]');
  });

  it('does not activate a message for unrelated keys', () => {
    const onScrollToMessage = vi.fn();
    renderWithLanguage(
      <ThreadSidebar
        threadRootId="root-1"
        chatId="chat-1"
        onClose={vi.fn()}
        onScrollToMessage={onScrollToMessage}
        profile={profile}
      />,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: /The project is ready/ }), { key: 'ArrowDown' });

    expect(onScrollToMessage).not.toHaveBeenCalled();
  });
});
