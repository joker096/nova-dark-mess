/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});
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

  it('keeps the supplied ref on the animated toolbar', () => {
    const emojiBarRef = createRef<HTMLDivElement>();
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={emojiBarRef}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(emojiBarRef.current).toBe(screen.getByTestId('emoji-bar'));
  });

  it('removes button scale transitions when reduced motion is preferred', () => {
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const emojiButton = screen.getByRole('button', { name: 'stickers.tapToInsert ❤️' });
    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(emojiButton.className).not.toContain('hover:scale-125');
    expect(emojiButton.className).not.toContain('active:scale-90');
    expect(emojiButton.className).not.toContain('transition');
    expect(closeButton.className).not.toContain('transition');
  });

  it('keeps the spring toolbar feedback and button scale for normal motion', () => {
    motionPreference.reduced = false;
    render(
      <ChatEmojiQuickBar
        isOpen
        emojiBarRef={createRef<HTMLDivElement>()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const emojiButton = screen.getByRole('button', { name: 'stickers.tapToInsert ❤️' });
    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(emojiButton.className).toContain('hover:scale-125');
    expect(emojiButton.className).toContain('active:scale-90');
    expect(closeButton.className).toContain('transition');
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
