import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageInlineKeyboard } from './MessageInlineKeyboard';
import type { InlineKeyboard } from '../lib/bots/types';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      key === 'bot.callbackAction' ? `Sends: ${opts?.action}` : key,
    language: 'en',
  }),
}));

const keyboard: InlineKeyboard = [
  [{ text: 'Ping', callback_data: 'echo:ping' }],
  [{ text: 'Docs', url: 'https://mess.cvr.name/' }],
];

const renderKeyboard = (onCallback = vi.fn(), disabled = false) =>
  render(
    <MessageInlineKeyboard
      keyboard={keyboard}
      botId="echo"
      messageId="m1"
      onCallback={onCallback}
      disabled={disabled}
    />,
  );

describe('MessageInlineKeyboard', () => {
  beforeEach(() => {});

  it('renders callback and url buttons', () => {
    renderKeyboard();
    expect(screen.getByRole('button', { name: 'Ping' })).toBeTruthy();
    const link = screen.getByRole('link', { name: /Docs/ }) as HTMLAnchorElement;
    expect(link.href).toBe('https://mess.cvr.name/');
    expect(link.rel).toContain('noopener');
  });

  it('keeps callback and external URL actions touch-friendly and keyboard visible', () => {
    renderKeyboard();
    const callback = screen.getByRole('button', { name: 'Ping' });
    const link = screen.getByRole('link', { name: /Docs/ });

    for (const control of [callback, link]) {
      expect(control).toHaveClass('min-h-11', 'touch-manipulation', 'focus-visible:ring-2');
      expect(control).toHaveAttribute('data-testid');
      control.focus();
      expect(control).toHaveFocus();
    }
    expect(callback).toHaveAttribute('type', 'button');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow');
  });

  it('keeps Mini App actions as accessible 44px controls', () => {
    const miniAppKeyboard: InlineKeyboard = [
      [{ text: 'Open catalogue', web_app: { url: 'https://example.com/app' } }],
    ];
    render(
      <MessageInlineKeyboard
        keyboard={miniAppKeyboard}
        botId="catalogue"
        messageId="m2"
        onCallback={vi.fn()}
        onOpenWebApp={vi.fn()}
      />,
    );
    const button = screen.getByRole('button', { name: 'Open catalogue' });
    expect(button).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(button).toHaveAttribute('data-testid', 'bot-keyboard-catalogue-action-0-0');
  });

  it('emits a callback_query with bot id, message id and data', () => {
    const onCallback = vi.fn();
    renderKeyboard(onCallback);
    fireEvent.click(screen.getByRole('button', { name: 'Ping' }));
    expect(onCallback).toHaveBeenCalledWith('echo', 'm1', 'echo:ping');
  });

  it('does not emit when disabled', () => {
    const onCallback = vi.fn();
    renderKeyboard(onCallback, true);
    fireEvent.click(screen.getByRole('button', { name: 'Ping' }));
    expect(onCallback).not.toHaveBeenCalled();
  });

  it('reveals the action behind a button on context menu (anti-phishing disclosure)', () => {
    renderKeyboard();
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Ping' }));
    expect(screen.getByRole('status').textContent).toContain('echo:ping');
    // Toggle off on the second context menu.
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Ping' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
