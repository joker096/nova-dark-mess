/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatEmojiQuickBar } from './ChatEmojiQuickBar';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

describe('ChatEmojiQuickBar', () => {
  it('stays hidden while closed', () => {
    render(
      <ChatEmojiQuickBar
        isOpen={false}
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('emoji-bar')).not.toBeInTheDocument();
  });

  it('reveals the quick emoji row with a restrained stagger while preserving order', () => {
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const bar = screen.getByTestId('emoji-bar');
    expect(['spring', 'reduced']).toContain(bar.getAttribute('data-motion'));
    const entries = screen.getAllByTestId('emoji-quick-bar-entry');
    expect(entries).toHaveLength(12);
    expect(entries.map((entry) => entry.textContent)).toEqual([
      '😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏',
    ]);
    expect(entries.map((entry) => entry.getAttribute('data-index'))).toEqual(
      Array.from({ length: 12 }, (_, index) => String(index)),
    );
    expect(entries.every((entry) => entry.className.includes('motion-reduce:transition-none'))).toBe(true);
  });

  it('selects an emoji and closes with localized accessible labels', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'stickers.tapToInsert ❤️' }));
    expect(onSelect).toHaveBeenCalledWith('❤️');

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
