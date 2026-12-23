/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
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
  beforeEach(() => { motionPreference.reduced = true; });

  it('removes entrance effects and heavy blur when reduced motion is preferred', () => {
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const bar = screen.getByTestId('emoji-bar');
    expect(bar.className).toContain('backdrop-blur-sm');
    expect(bar.className).not.toContain('animate-in');
  });

  it('keeps the normal quick-bar entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const bar = screen.getByTestId('emoji-bar');
    expect(bar.className).toContain('backdrop-blur-xl');
    expect(bar.className).toContain('animate-in slide-in-from-bottom-2');
  });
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

    fireEvent.click(screen.getByRole('button', { name: 'stickers.tapToInsert ❤️' }));
    expect(onSelect).toHaveBeenCalledWith('❤️');

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
