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

    expect(screen.getByTestId('text-selection-menu')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('group', { name: 'chat.chatActions' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'common.copy' }));
    fireEvent.click(screen.getByRole('button', { name: 'chat.translate' }));
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onTranslate).toHaveBeenCalledTimes(1);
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

    fireEvent.click(screen.getByRole('group', { name: 'chat.chatActions' }).parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
