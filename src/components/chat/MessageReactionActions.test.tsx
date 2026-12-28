/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { MessageReactionActions } from './MessageReactionActions';
import { REACTION_EMOJI_OPTIONS } from './constants';

const labels: Record<string, string> = {
  'chat.translate': 'Translate',
  'common.reply': 'Reply',
  'common.copy': 'Copy',
  'common.emojis': 'Emojis',
  'chat.messageActions.react': 'React with',
  'chat.messageActions.unpin': 'Unpin message',
  'chat.messageActions.forward': 'Forward message',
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
    returnFocusTo: null,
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
    expect(screen.getByRole('button', { name: 'React with: ❤️' })).toHaveClass('scale-105');
    expect(screen.getByRole('button', { name: 'React with: 😂' })).toBeInTheDocument();
    expect(screen.getByTestId('message-reaction-actions')).toHaveStyle({ left: '12px', top: '24px' });
    expect(screen.getByTestId('message-reaction-actions').parentElement).toBe(document.body);
    expect(screen.getByTestId('message-reaction-actions').className).toContain('rounded-[14px]');
    expect(screen.getByTestId('message-reaction-actions').className).toContain('backdrop-blur-[2px]');
    expect(screen.getByRole('button', { name: 'Reply' }).className).toContain('rounded-md');
  });

  it('disables decorative motion for reaction and message action controls', () => {
    renderActions({ translating: true, message: message({ isPinned: true }) });
    const emoji = screen.getByRole('button', { name: 'React with: ❤️' });
    const reply = screen.getByRole('button', { name: 'Reply' });
    const pin = screen.getByRole('button', { name: 'Unpin message' });
    const copy = screen.getByRole('button', { name: 'Copy' });
    const translateButton = screen.getByRole('button', { name: 'Translate' });
    const forward = screen.getByRole('button', { name: 'Forward message' });
    expect(forward).toHaveAttribute('data-testid', 'message-action-forward');

    expect(emoji.className).toContain('motion-reduce:transition-none');
    expect(emoji.className).toContain('motion-reduce:hover:scale-100');
    expect(emoji.className).toContain('motion-reduce:active:scale-100');
    for (const button of [reply, pin, copy, translateButton, forward]) {
      expect(button.className).toContain('motion-reduce:transition-none');
    }
    expect(reply.className).toContain('motion-reduce:active:scale-100');
    expect(translateButton.querySelector('svg')?.getAttribute('class')).toContain('motion-reduce:animate-none');
  });

  it('expands the quick reactions into a touch-friendly emoji grid and keeps the toggle anchored', async () => {
    const { props } = renderActions({ emojis: REACTION_EMOJI_OPTIONS });
    const toggle = screen.getByRole('button', { name: 'Emojis' });

    toggle.focus();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'React with: ❤️' })).toBeInTheDocument();
    expect(screen.queryByTestId('reaction-picker-expanded-grid')).toBeNull();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveFocus();
    const grid = screen.getByTestId('reaction-picker-expanded-grid');
    expect(grid).toHaveAttribute('role', 'group');
    expect(screen.getByRole('button', { name: 'React with: 🎉' })).toBeInTheDocument();
    expect(grid.querySelectorAll('button')).toHaveLength(27);
    expect(Array.from(grid.querySelectorAll('button')).every((button) =>
      button.className.includes('min-h-11') && button.className.includes('min-w-11')
    )).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'React with: 🎉' }));
    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '🎉');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(screen.queryByTestId('reaction-picker-expanded-grid')).toBeNull());
  });

  it('moves focus into the dialog, wraps Tab, and restores focus to its trigger', () => {
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Message actions');
    document.body.appendChild(trigger);

    const view = renderActions({ returnFocusTo: trigger });
    const dialog = screen.getByRole('dialog', { name: 'chat.chatActions' });
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));

    expect(buttons[0]).toHaveFocus();

    fireEvent.keyDown(buttons[0], { key: 'Tab', shiftKey: true });
    expect(buttons[buttons.length - 1]).toHaveFocus();

    fireEvent.keyDown(buttons[buttons.length - 1], { key: 'Tab' });
    expect(buttons[0]).toHaveFocus();

    view.unmount();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('keeps all quick reactions and message actions visibly focusable by keyboard', () => {
    renderActions({ emojis: REACTION_EMOJI_OPTIONS });

    const quickReaction = screen.getByRole('button', { name: 'React with: ❤️' });
    expect(quickReaction).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');

    const expand = screen.getByRole('button', { name: 'Emojis' });
    fireEvent.click(expand);
    const expandedGrid = screen.getByTestId('reaction-picker-expanded-grid');
    Array.from(expandedGrid.querySelectorAll('button')).forEach((button) => {
      expect(button).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    });

    const primaryActions = [
      screen.getByRole('button', { name: 'Reply' }),
      screen.getByRole('button', { name: 'chat.messageActions.pin' }),
      screen.getByRole('button', { name: 'Copy' }),
      screen.getByRole('button', { name: 'Translate' }),
      screen.getByRole('button', { name: 'Forward message' }),
    ];
    primaryActions.forEach((button) => {
      expect(button).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
      button.focus();
      expect(button).toHaveFocus();
    });
  });

  it('dispatches reaction and message actions with the current message', () => {
    const { props } = renderActions({ message: message({ isPinned: true }) });
    fireEvent.click(screen.getByRole('button', { name: 'React with: 😂' }));
    fireEvent.click(screen.getByRole('button', { name: 'Unpin message' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    fireEvent.click(screen.getByRole('button', { name: 'Translate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Forward message' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
    expect(props.onSelectReaction).toHaveBeenCalledWith('message-1', '😂');
    expect(props.onTogglePin).toHaveBeenCalledWith('message-1');
    expect(props.onCopy).toHaveBeenCalledWith(props.message);
    expect(props.onTranslate).toHaveBeenCalledWith(props.message);
    expect(props.onForward).toHaveBeenCalledWith('message-1');
    expect(props.onReply).toHaveBeenCalledWith(props.message);
  });

  it('dismisses on backdrop click and disables translation for empty messages', () => {
    const { props } = renderActions({ message: message({ text: '' }) });
    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();
    fireEvent.click(screen.getByTestId('reaction-picker-backdrop'));
    expect(props.onDismiss).toHaveBeenCalledOnce();
  });
});
