/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { MessageReactionActions } from './MessageReactionActions';

const labels: Record<string, string> = { 'chat.translate': 'Translate', 'common.reply': 'Reply', 'common.copy': 'Copy' };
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
    fireEvent.click(screen.getByTitle('common.copy'));
    fireEvent.click(screen.getByTitle('Translate'));
    fireEvent.click(screen.getByTitle('Forward message'));
    fireEvent.click(screen.getByTitle('common.reply'));
    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '😂');
    expect(props.onTogglePin).toHaveBeenCalledWith('message-1');
    expect(props.onCopy).toHaveBeenCalledWith(props.message);
    expect(props.onTranslate).toHaveBeenCalledWith(props.message);
    expect(props.onForward).toHaveBeenCalledWith('message-1');
    expect(props.onReply).toHaveBeenCalledWith(props.message);
  });

  it('dismisses on backdrop click and disables translation for empty messages', () => {
    const { props } = renderActions({ message: message({ text: '' }) });
    expect(screen.getByTitle('Translate')).toBeDisabled();
    fireEvent.click(screen.getByTestId('reaction-picker-backdrop'));
    expect(props.onDismiss).toHaveBeenCalledOnce();
  });
});
