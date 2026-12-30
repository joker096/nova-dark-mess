/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ThreadSidebar from './ThreadSidebar';
import type { ChatMessage } from '../types/messenger';

const { getMessages } = vi.hoisted(() => ({
  getMessages: vi.fn(),
}));

vi.mock('../lib/chats/chatRepository', () => ({
  chatRepository: {
    getMessages,
    getProfile: vi.fn(() => null),
  },
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: () => null,
}));

vi.mock('../lib/ui', () => ({
  NovaIconButton: ({ label, onClick }: { label: string; onClick: () => void }) => (
    <button aria-label={label} onClick={onClick} />
  ),
}));

const messages = [
  {
    id: 'root',
    senderId: 'me',
    text: 'Root message',
    time: '10:00',
    createdAt: 1,
  },
  {
    id: 'reply',
    senderId: 'me',
    text: 'Reply message',
    time: '10:01',
    createdAt: 2,
    replyTo: { id: 'root', senderName: 'You' },
  },
] as ChatMessage[];

describe('ThreadSidebar keyboard activation', () => {
  beforeEach(() => {
    getMessages.mockReturnValue(messages);
  });

  it.each(['Enter', ' '])('activates a thread message with %s', (key) => {
    const onScrollToMessage = vi.fn();
    render(
      <ThreadSidebar
        threadRootId="root"
        chatId="chat"
        onClose={vi.fn()}
        onScrollToMessage={onScrollToMessage}
      />,
    );

    const reply = screen.getAllByRole('button', { name: 'Thread message from chat.you' })[1];
    fireEvent.keyDown(reply, { key });

    expect(onScrollToMessage).toHaveBeenCalledWith('reply');
  });
});
