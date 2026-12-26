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

  it('uses the shared Obsidian-Crimson accent for all attachment action icons', () => {
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={createRef<HTMLDivElement>()}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
      />,
    );

    const menu = screen.getByTestId('chat-attachment-menu');
    const iconTiles = Array.from(menu.querySelectorAll('button > div'));
    expect(iconTiles).toHaveLength(6);
    expect(iconTiles.every((tile) =>
      tile.className.includes('bg-[var(--nova-accent-color)]/12') &&
      tile.className.includes('border-[var(--nova-accent-color)]/20')
    )).toBe(true);

    const actionIcons = iconTiles.map((tile) => tile.querySelector('svg'));
    expect(actionIcons.every((icon) =>
      icon?.getAttribute('class')?.includes('text-[var(--nova-accent-color)]')
    )).toBe(true);
  });

  it('exposes a stable labelled attachment group while open', () => {
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={createRef<HTMLDivElement>()}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
      />,
    );

    const menu = screen.getByTestId('chat-attachment-menu');
    expect(menu).toHaveAttribute('id', 'chat-attachment-menu');
    expect(menu).toHaveAttribute('role', 'group');
    expect(menu).toHaveAttribute('data-state', 'open');
  });
});
