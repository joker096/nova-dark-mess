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
  [{ text: 'Mini app', web_app: { url: 'https://mini.example.test/' } }],
];

const renderKeyboard = (
  onCallback = vi.fn(),
  disabled = false,
  onOpenWebApp = vi.fn(),
) =>
  render(
    <MessageInlineKeyboard
      keyboard={keyboard}
      botId="echo"
      messageId="m1"
      onCallback={onCallback}
      onOpenWebApp={onOpenWebApp}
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

  it('keeps callback, link and Mini App actions 44px high with visible keyboard focus', () => {
    const onOpenWebApp = vi.fn();
    renderKeyboard(vi.fn(), false, onOpenWebApp);

    const callback = screen.getByRole('button', { name: 'Ping' });
    const link = screen.getByRole('link', { name: /Docs/ });
    const miniApp = screen.getByRole('button', { name: 'Mini app' });

    [callback, link, miniApp].forEach((control) => {
      expect(control.className).toContain('min-h-11');
      expect(control.className).toContain('focus-visible:ring-2');
      expect(control.className).toContain('motion-reduce:transition-none');
    });

    fireEvent.click(miniApp);
    expect(onOpenWebApp).toHaveBeenCalledWith('echo', 'https://mini.example.test/');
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
