import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TextSelectionMenu } from './TextSelectionMenu';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

describe('TextSelectionMenu', () => {
  it('exposes localized copy and translate actions without closing when the menu surface is clicked', () => {
    const onClose = vi.fn();
    const onCopy = vi.fn();
    const onTranslate = vi.fn();
    render(
      <TextSelectionMenu
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={onCopy}
        onTranslate={onTranslate}
      />,
    );

    fireEvent.click(screen.getByRole('dialog', { name: 'chat.chatActions' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'common.copy' }));
    fireEvent.click(screen.getByRole('button', { name: 'chat.translate' }));
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onTranslate).toHaveBeenCalledTimes(1);
  });

  it('traps keyboard focus, closes on Escape, and restores focus to the opener', () => {
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Selected message');
    document.body.appendChild(trigger);
    trigger.focus();
    const onClose = vi.fn();
    const view = render(
      <TextSelectionMenu
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'chat.chatActions' });
    const copy = screen.getByRole('button', { name: 'common.copy' });
    const translate = screen.getByRole('button', { name: 'chat.translate' });
    expect(copy).toHaveFocus();
    for (const action of [copy, translate]) {
      expect(action.className).toContain('min-h-11');
      expect(action.className).toContain('focus-visible:ring-2');
    }

    fireEvent.keyDown(copy, { key: 'Tab', shiftKey: true });
    expect(translate).toHaveFocus();
    fireEvent.keyDown(translate, { key: 'Tab' });
    expect(copy).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    view.unmount();
    expect(trigger).toHaveFocus();
    trigger.remove();
    expect(dialog).not.toBeInTheDocument();
  });

  it('clamps the action dialog within a narrow viewport', () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 });

    const view = render(
      <TextSelectionMenu
        position={{ x: 4, y: 5 }}
        onClose={vi.fn()}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'chat.chatActions' });
    expect(dialog.style.left).toBe('100px');
    expect(dialog.style.top).toBe('12px');
    expect(dialog.style.maxHeight).toBe('calc(100dvh - 24px)');

    view.unmount();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight });
  });

  it('closes when the user clicks outside the menu', () => {
    const onClose = vi.fn();
    render(
      <TextSelectionMenu
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('dialog', { name: 'chat.chatActions' }).parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
