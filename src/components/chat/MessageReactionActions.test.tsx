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
  'chat.moreReactions': 'More reactions',
  'chat.fewerReactions': 'Fewer reactions',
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
    expect(screen.getByTitle('React with ❤️')).toHaveClass('scale-120');
    expect(screen.getByTitle('React with 😂')).toBeInTheDocument();
    expect(screen.getByTestId('message-reaction-actions')).toHaveStyle({ left: '12px', top: '24px' });
  });

  it('dispatches reaction and message actions with the current message', () => {
    const { props } = renderActions({ message: message({ isPinned: true }) });
    fireEvent.click(screen.getByTitle('React with 😂'));
    fireEvent.click(screen.getByTitle('Unpin message'));
    fireEvent.click(screen.getByTitle('Copy'));
    fireEvent.click(screen.getByTitle('Translate'));
    fireEvent.click(screen.getByTitle('Forward message'));
    fireEvent.click(screen.getByTitle('Reply'));
    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '😂');
    expect(props.onTogglePin).toHaveBeenCalledWith('message-1');
    expect(props.onCopy).toHaveBeenCalledWith(props.message);
    expect(props.onTranslate).toHaveBeenCalledWith(props.message);
    expect(props.onForward).toHaveBeenCalledWith('message-1');
    expect(props.onReply).toHaveBeenCalledWith(props.message);
  });

  it('expands quick reactions into an accessible staggered grid and can collapse it', () => {
    const emojis = ['❤️', '👍', '🔥', '😂', '😱', '👏', '🥰', '🎉', '🤔', '😍', '🙌', '😭', '👀', '💯', '🙏', '🤝'];
    renderActions({ emojis });

    const trigger = screen.getByTestId('message-reaction-expand');
    const grid = screen.getByTestId('message-reaction-grid');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(grid).toHaveAttribute('hidden');
    expect(screen.getAllByTestId('message-reaction-quick-option')).toHaveLength(5);

    fireEvent.click(trigger);

    expect(grid).not.toHaveAttribute('hidden');
    expect(screen.getAllByTestId('message-reaction-grid-option')).toHaveLength(16);
    expect(screen.getByTestId('message-reaction-actions')).toHaveAttribute('data-expanded', 'true');
    expect(screen.getByTestId('message-reaction-collapse')).toHaveAttribute('aria-label', 'Fewer reactions');
  });

  it('selects an expanded reaction using the existing message callback', () => {
    const { props } = renderActions({
      emojis: ['❤️', '👍', '🔥', '😂', '😱', '👏', '🥰', '🎉', '🤔', '😍', '🙌', '😭', '👀', '💯', '🙏', '🤝'],
    });

    fireEvent.click(screen.getByTestId('message-reaction-expand'));
    fireEvent.click(screen.getByTitle('React with 🤝'));

    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '🤝');
  });

  it('dismisses on backdrop click and disables translation for empty messages', () => {
    const { props } = renderActions({ message: message({ text: '' }) });
    expect(screen.getByTitle('Translate')).toBeDisabled();
    fireEvent.click(screen.getByTestId('reaction-picker-backdrop'));
    expect(props.onDismiss).toHaveBeenCalledOnce();
  });
});
