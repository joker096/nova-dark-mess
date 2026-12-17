import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { LanguageProvider } from '../../context/LanguageContext';
import { describe, expect, it, vi } from 'vitest';
import { TextSelectionMenu } from './TextSelectionMenu';

const renderWithLanguage = (ui: ReactNode) => render(<LanguageProvider>{ui}</LanguageProvider>);

describe('TextSelectionMenu', () => {
  it('exposes copy and translate actions without closing when the menu surface is clicked', () => {
    const onClose = vi.fn();
    const onCopy = vi.fn();
    const onTranslate = vi.fn();
    renderWithLanguage(
      <TextSelectionMenu
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={onCopy}
        onTranslate={onTranslate}
      />,
    );

    fireEvent.click(screen.getByRole('group', { name: 'Text selection actions' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    fireEvent.click(screen.getByRole('button', { name: 'Translate' }));
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onTranslate).toHaveBeenCalledTimes(1);
  });

  it('closes when the user clicks outside the menu', () => {
    const onClose = vi.fn();
    renderWithLanguage(
      <TextSelectionMenu
        position={{ x: 120, y: 180 }}
        onClose={onClose}
        onCopy={vi.fn()}
        onTranslate={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('group').parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
