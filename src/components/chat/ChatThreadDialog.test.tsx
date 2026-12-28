import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatThreadDialog } from './ChatThreadDialog';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en', changeLanguage: vi.fn(), languages: [] }),
}));
vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));
vi.mock('../../lib/messaging/threads', () => ({
  getThreadMessages: () => [{ id: 'reply-1', text: 'Thread reply' }],
}));

describe('ChatThreadDialog compact surface', () => {
  it('uses a 14px panel and 10px close/message controls', () => {
    const onClose = vi.fn();
    render(
      <ChatThreadDialog
        activeThreadRootId="root-1"
        messages={[] as any}
        onClose={onClose}
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'chat.thread' });
    expect(dialog.className).toContain('backdrop-blur-[2px]');
    const panel = screen.getByText('chat.thread').parentElement?.parentElement as HTMLElement;
    expect(panel.className).toContain('rounded-[14px]');
    const close = screen.getByRole('button', { name: 'common.close' });
    expect(close).toHaveAttribute('data-testid', 'chat-thread-close');
    expect(close.className).toContain('h-11 w-11');
    expect(close.className).toContain('min-h-11 min-w-11');
    expect(close.className).toContain('focus-visible:ring-2');
    close.focus();
    expect(close).toHaveFocus();
    expect(close.className).toContain('rounded-[10px]');
    const reply = screen.getByText('Thread reply');
    expect(reply.className).toContain('rounded-[10px]');
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
