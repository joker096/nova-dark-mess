/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import type { TFunction } from 'i18next';
import { fireEvent, render, screen, within } from '@testing-library/react';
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
      ['Document', 'document'],
      ['Poll', 'poll'],
      ['Stickers', 'stickers'],
      ['Voice Memo', 'voice'],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(onAttach).toHaveBeenLastCalledWith(kind);
    }

    expect(screen.queryByRole('button', { name: 'Location' })).not.toBeInTheDocument();

    for (const label of ['Photo', 'Document', 'Poll', 'Stickers', 'Voice Memo']) {
      const action = screen.getByRole('button', { name: label });
      expect(action.className).toContain('min-h-[76px]');
      expect(action.className).toContain('focus-visible:ring-2');
    }

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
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
  it('includes recent video previews and exposes their media type accessibly', () => {
    const onAttach = vi.fn();
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={createRef<HTMLDivElement>()}
        onAttach={onAttach}
        onClose={vi.fn()}
        recentMedia={[{ id: 'recent-video', url: '/recent.mp4', type: 'video', date: 987654 }]}
        t={translate}
      />,
    );

    const list = screen.getByRole('list', { name: 'Recent media' });
    const item = within(list).getByRole('listitem');
    const preview = within(item).getByRole('button', { name: /video/i });
    expect(item.querySelector('svg')).toBeInTheDocument();
    fireEvent.click(preview);
    expect(onAttach).toHaveBeenCalledWith('photo');
  });

  it('keeps recent media previews as buttons inside semantic list items', () => {
    const onAttach = vi.fn();
    const onOpenGallery = vi.fn();
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={createRef<HTMLDivElement>()}
        onAttach={onAttach}
        onClose={vi.fn()}
        onOpenGallery={onOpenGallery}
        recentMedia={[{ id: 'recent-1', url: '/recent.png', type: 'image', date: 123456 }]}
        t={translate}
      />,
    );

    const list = screen.getByRole('list', { name: 'Recent media' });
    const item = within(list).getByRole('listitem');
    const preview = within(item).getByRole('button', { name: /recent/ });
    expect(preview.className).toContain('focus-visible:ring-2');
    fireEvent.click(preview);
    expect(onAttach).toHaveBeenCalledWith('photo');

    const allMedia = screen.getByRole('button', { name: /All/ });
    expect(allMedia.className).toContain('min-h-11');
    expect(allMedia.className).toContain('focus-visible:ring-2');
    fireEvent.click(allMedia);
    expect(onOpenGallery).toHaveBeenCalledOnce();
  });

});
