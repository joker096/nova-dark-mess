/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ChatMessage } from '../../types/messenger';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

import { ChatThreadDialog } from './ChatThreadDialog';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const messages: ChatMessage[] = [
  { id: 'root', senderId: 'me', text: 'Root message', time: '10:00' },
  { id: 'reply-one', senderId: 'other', text: 'First reply', time: '10:01', replyTo: { id: 'root', senderName: 'Alex' } },
  { id: 'reply-two', senderId: 'me', text: 'Nested reply', time: '10:02', replyTo: { id: 'reply-one', senderName: 'Me' } },
  { id: 'unrelated', senderId: 'other', text: 'Unrelated message', time: '10:03' },
];

describe('ChatThreadDialog', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('renders the root message and its replies in the accessible dialog', () => {
    render(<ChatThreadDialog activeThreadRootId="root" messages={messages} onClose={vi.fn()} />);

    const dialog = screen.getByRole('dialog', { name: 'chat.thread' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-testid', 'chat-thread-backdrop');
    expect(screen.getByText('Root message')).toBeInTheDocument();
    expect(screen.getByText('First reply')).toBeInTheDocument();
    expect(screen.getByText('Nested reply')).toBeInTheDocument();
    expect(screen.queryByText('Unrelated message')).toBeNull();
    expect(dialog.className).toContain('backdrop-blur-sm');
  });

  it('does not dismiss when the backdrop is clicked and closes only from its close control', () => {
    const onClose = vi.fn();
    render(<ChatThreadDialog activeThreadRootId="root" messages={messages} onClose={onClose} />);

    fireEvent.click(screen.getByTestId('chat-thread-backdrop'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders the empty-thread state when the root is missing', () => {
    render(<ChatThreadDialog activeThreadRootId="missing" messages={messages} onClose={vi.fn()} />);
    expect(screen.getByText('chat.noThreadMessages')).toBeInTheDocument();
  });

  it('keeps the thread dialog and close control static for reduced motion', () => {
    render(<ChatThreadDialog activeThreadRootId="root" messages={messages} onClose={vi.fn()} />);

    expect(screen.getByTestId('chat-thread-backdrop'))
      .toHaveAttribute('data-reduced-motion', 'true');
    expect(screen.getByRole('button', { name: 'common.close' }).className)
      .toContain('motion-reduce:transition-none');
  });

  it('renders nothing when no thread is active', () => {
    const { container } = render(<ChatThreadDialog activeThreadRootId={null} messages={messages} onClose={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
