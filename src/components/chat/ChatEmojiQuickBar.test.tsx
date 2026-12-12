/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatEmojiQuickBar } from './ChatEmojiQuickBar';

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

  it('selects an emoji and closes on request', () => {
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

    fireEvent.click(screen.getByRole('button', { name: 'Insert ❤️' }));
    expect(onSelect).toHaveBeenCalledWith('❤️');

    fireEvent.click(screen.getByRole('button', { name: 'Close emoji picker' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
