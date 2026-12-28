import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatForwardToolbar } from './ChatForwardToolbar';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

describe('ChatForwardToolbar', () => {
  it('shows compact touch-friendly actions while forwarding messages', () => {
    render(
      <ChatForwardToolbar
        isForwardSelecting
        forwardSelectedIds={new Set(['message-1'])}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={vi.fn()}
      />,
    );
    const toolbar = screen.getByTestId('chat-forward-toolbar');
    const forwardButton = screen.getByTestId('chat-forward-open-recipient');
    const cancelButton = screen.getByTestId('chat-forward-cancel');

    expect(toolbar).toBeInTheDocument();
    expect(toolbar.className).toContain('flex-wrap');
    expect(toolbar.className).toContain('gap-2');
    expect(forwardButton.className).toContain('min-w-0');
    expect(cancelButton.className).toContain('min-w-0');
    expect(toolbar.className).toContain('backdrop-blur-[2px]');
    expect(toolbar.className).toContain('px-3 py-2');
    expect(forwardButton.className).toContain('min-h-11');
    expect(forwardButton.className).toContain('rounded-[8px]');
    expect(forwardButton.className).toContain('transition-colors');
    expect(forwardButton.className).not.toContain('shadow-md');
    expect(cancelButton.className).toContain('min-h-11');
    expect(cancelButton.className).toContain('rounded-[8px]');
    expect(cancelButton.className).toContain('transition-colors');
    expect(forwardButton.className).toContain('focus-visible:ring-2');
    expect(forwardButton.className).toContain('motion-reduce:active:scale-100');
    expect(cancelButton.className).toContain('focus-visible:ring-2');
    expect(cancelButton.className).toContain('motion-reduce:active:scale-100');
    fireEvent.click(forwardButton);
  });

  it('cancels the current message selection', () => {
    const handleCancelForward = vi.fn();
    render(
      <ChatForwardToolbar
        isForwardSelecting
        forwardSelectedIds={new Set(['message-1'])}
        handleOpenForwardModal={vi.fn()}
        handleCancelForward={handleCancelForward}
      />,
    );
    fireEvent.click(screen.getByTestId('chat-forward-cancel'));
    expect(handleCancelForward).toHaveBeenCalledOnce();
  });
});
