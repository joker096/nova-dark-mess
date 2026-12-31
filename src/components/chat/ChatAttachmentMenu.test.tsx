/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import type { TFunction } from 'i18next';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatAttachmentMenu, type ChatAttachmentKind } from './ChatAttachmentMenu';

const translate = ((key: string, fallback?: string) => fallback ?? key) as TFunction<'translation', undefined>;

describe('ChatAttachmentMenu', () => {
  it('does not render while closed', () => {
    render(
      <ChatAttachmentMenu
        isOpen={false}
        menuRef={createRef<HTMLDivElement>()}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
      />,
    );
    expect(screen.queryByTestId('chat-attachment-menu')).not.toBeInTheDocument();
  });

  it('uses the selected theme accent for the sticker shortcut instead of a hardcoded pink', () => {
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
      />,
    );

    const stickerButton = screen.getByRole('button', { name: 'Stickers' });
    const icon = stickerButton.querySelector('svg');
    expect(icon).not.toBeNull();
    expect(icon).toHaveClass('text-[var(--nova-accent-text,var(--nova-accent-color))]');
    expect(icon?.parentElement).toHaveClass('bg-[var(--nova-accent-color)]/15');
    expect(icon).not.toHaveClass('text-pink-400');
  });

  it('dispatches each attachment action and closes on request', () => {
    const onAttach = vi.fn<(kind: ChatAttachmentKind) => void>();
    const onClose = vi.fn();
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={onAttach}
        onClose={onClose}
        t={translate}
      />,
    );

    for (const [label, kind] of [
      ['Photo', 'photo'],
      ['Location', 'location'],
      ['Document', 'document'],
      ['Poll', 'poll'],
      ['Stickers', 'stickers'],
      ['Voice Memo', 'voice'],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(onAttach).toHaveBeenLastCalledWith(kind);
    }

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
