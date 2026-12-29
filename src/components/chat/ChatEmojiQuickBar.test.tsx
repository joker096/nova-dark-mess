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

    const bar = screen.getByTestId('emoji-bar');
    expect(bar.className).toContain('backdrop-blur-[2px]');
    expect(bar.className).toContain('rounded-[14px]');
    const emojiButton = screen.getByRole('button', { name: 'stickers.tapToInsert ❤️' });
    expect(emojiButton.className).toContain('h-11 w-11');
    expect(emojiButton.className).toContain('rounded-[8px]');
    expect(emojiButton.className).toContain('focus-visible:ring-2');
    expect(emojiButton.className).toContain('motion-reduce:active:scale-100');

    fireEvent.click(emojiButton);
    expect(onSelect).toHaveBeenCalledWith('❤️');

    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton.className).toContain('h-11 w-11');
    expect(closeButton.className).toContain('focus-visible:ring-2');
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
