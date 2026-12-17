/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef, type ReactNode } from 'react';
import { LanguageProvider } from '../../context/LanguageContext';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatEmojiQuickBar } from './ChatEmojiQuickBar';

const renderWithLanguage = (ui: ReactNode) => render(<LanguageProvider>{ui}</LanguageProvider>);

describe('ChatEmojiQuickBar', () => {
  it('stays hidden while closed', () => {
    renderWithLanguage(
      <ChatEmojiQuickBar
        isOpen={false}
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('emoji-bar')).not.toBeInTheDocument();
  });

  it('selects an emoji and closes on request', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    renderWithLanguage(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByTitle('Insert ❤️'));
    expect(onSelect).toHaveBeenCalledWith('❤️');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
