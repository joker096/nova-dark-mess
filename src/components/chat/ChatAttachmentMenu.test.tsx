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

  it('keeps action tiles, recent media, gallery and close keyboard-focusable', () => {
    const onOpenGallery = vi.fn();
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={createRef<HTMLDivElement>()}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        onOpenGallery={onOpenGallery}
        recentMedia={[{ id: 'recent-1', url: '/recent.jpg', type: 'image', date: 1700000000 }]}
        t={translate}
      />,
    );

    const actions = ['Photo', 'Location', 'Document', 'Poll', 'Stickers', 'Voice Memo']
      .map((name) => screen.getByRole('button', { name }));
    for (const button of actions) {
      expect(button).toHaveClass('min-h-[76px]', 'min-w-[56px]', 'focus-visible:ring-2');
      button.focus();
      expect(button).toHaveFocus();
    }

    const recent = screen.getByTestId('attachment-recent-media-recent-1');
    expect(recent.tagName).toBe('BUTTON');
    expect(recent).toHaveClass('h-14', 'w-14', 'min-h-14', 'min-w-14', 'focus-visible:ring-2');
    recent.focus();
    expect(recent).toHaveFocus();

    const all = screen.getByRole('button', { name: 'All →' });
    expect(all).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    all.focus();
    expect(all).toHaveFocus();

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    close.focus();
    expect(close).toHaveFocus();
    fireEvent.click(all);
    expect(onOpenGallery).toHaveBeenCalledOnce();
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
