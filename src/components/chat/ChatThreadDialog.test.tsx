/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { ChatThreadDialog } from './ChatThreadDialog';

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

const thread: ChatMessage[] = [
  {
    id: 'root-message',
    senderId: 'other',
    text: 'Root message',
    time: '10:00',
  },
  {
    id: 'reply-message',
    senderId: 'me',
    text: 'Thread reply',
    time: '10:05',
    replyTo: { id: 'root-message', senderName: 'Alex' },
  },
];

describe('ChatThreadDialog', () => {
  it('stays hidden when there is no active thread', () => {
    render(
      <ChatThreadDialog
        activeThreadRootId={null}
        messages={thread}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('chat-thread-dialog')).not.toBeInTheDocument();
  });

  it('renders the thread and closes through its accessible button', () => {
    const onClose = vi.fn();
    render(
      <ChatThreadDialog
        activeThreadRootId="root-message"
        messages={thread}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'chat.thread' })).toBeInTheDocument();
    expect(screen.getByText('Root message')).toBeInTheDocument();
    expect(screen.getByText('Thread reply')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state for a thread without messages', () => {
    render(
      <ChatThreadDialog
        activeThreadRootId="missing-root"
        messages={[]}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('chat.noThreadMessages')).toBeInTheDocument();
  });
});
