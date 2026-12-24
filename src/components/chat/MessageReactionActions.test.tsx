/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { MessageReactionActions } from './MessageReactionActions';

const labels: Record<string, string> = {
  'chat.translate': 'Translate',
  'common.reply': 'Reply',
  'common.copy': 'Copy',
  'common.more': 'More',
  'common.pin': 'Pin',
  'common.unpin': 'Unpin',
  'common.forward': 'Forward',
};
const translate = (key: string) => labels[key] ?? key;
const message = (overrides: Partial<ChatMessage> = {}) =>
  ({ id: 'message-1', text: 'Hello', time: '12:00', isPinned: false, ...overrides }) as ChatMessage;

function renderActions(overrides: Partial<ComponentProps<typeof MessageReactionActions>> = {}) {
  const props: React.ComponentProps<typeof MessageReactionActions> = {
    message: message(),
    emojis: ['❤️', '😂'],
    position: { left: 12, top: 24 },
    copied: false,
    translating: false,
    translate,
    onDismiss: vi.fn(),
    onSelectReaction: vi.fn(),
    onReply: vi.fn(),
    onTogglePin: vi.fn(),
    onCopy: vi.fn(),
    onTranslate: vi.fn(),
    onForward: vi.fn(),
    ...overrides,
  };
  return { ...render(<MessageReactionActions {...props} />), props };
}

describe('MessageReactionActions', () => {
  it('renders selected reactions and preserves the picker position', () => {
    renderActions({ message: message({ reactions: [{ emoji: '❤️', count: 1, fromMe: true }] }) });
    expect(screen.getByTitle('React with ❤️')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTitle('React with 😂')).toBeInTheDocument();
    expect(screen.getByTestId('message-reaction-actions')).toHaveStyle({ left: '12px', top: '24px' });
  });

  it('dispatches reaction and message actions with the current message', () => {
    const { props } = renderActions({ message: message({ isPinned: true }) });
    fireEvent.click(screen.getByTitle('React with 😂'));
    fireEvent.click(screen.getByTitle('Unpin'));
    fireEvent.click(screen.getByTitle('Copy'));
    fireEvent.click(screen.getByTitle('Translate'));
    fireEvent.click(screen.getByTitle('Forward'));
    fireEvent.click(screen.getByTitle('Reply'));
    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '😂');
    expect(props.onTogglePin).toHaveBeenCalledWith('message-1');
    expect(props.onCopy).toHaveBeenCalledWith(props.message);
    expect(props.onTranslate).toHaveBeenCalledWith(props.message);
    expect(props.onForward).toHaveBeenCalledWith('message-1');
    expect(props.onReply).toHaveBeenCalledWith(props.message);
  });

  it('expands the additional reaction grid and sends the selected emoji through the existing callback', () => {
    const { props } = renderActions();
    const moreButton = screen.getByRole('button', { name: 'More' });

    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('more-message-reactions')).not.toBeInTheDocument();

    fireEvent.click(moreButton);

    expect(moreButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('more-message-reactions')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('React with 🥳'));
    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '🥳');
  });

  it('dismisses on backdrop click and disables translation for empty messages', () => {
    const { props } = renderActions({ message: message({ text: '' }) });
    expect(screen.getByTitle('Translate')).toBeDisabled();
    fireEvent.click(screen.getByTestId('reaction-picker-backdrop'));
    expect(props.onDismiss).toHaveBeenCalledOnce();
  });
});
