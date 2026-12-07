import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TextSelectionMenu } from './TextSelectionMenu';

describe('TextSelectionMenu', () => {
  it('exposes copy and translate actions without closing when the menu surface is clicked', () => {
    const onClose = vi.fn();
    const onCopy = vi.fn();
    const onTranslate = vi.fn();
    render(
      <TextSelectionMenu
        text="selected fragment"
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={onCopy}
        onTranslate={onTranslate}
      />,
    );

    fireEvent.click(screen.getByRole('menu', { name: 'Text selection actions' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Translate' }));
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onTranslate).toHaveBeenCalledTimes(1);
  });

  it('closes when the user clicks outside the menu', () => {
    const onClose = vi.fn();
    render(
      <TextSelectionMenu
        text="selected fragment"
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('menu').parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
