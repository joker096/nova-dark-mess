/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import type { TFunction } from 'i18next';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));
import { ChatAttachmentMenu, type ChatAttachmentKind } from './ChatAttachmentMenu';

const translate = ((key: string, fallback?: string) => fallback ?? key) as TFunction<'translation', undefined>;

describe('ChatAttachmentMenu', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('removes entrance and press feedback while preserving recent media when reduced motion is preferred', () => {
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
        recentMedia={[{ id: 'recent-1', url: 'https://example.test/photo.jpg', type: 'image', date: 123 }]}
        onOpenGallery={vi.fn()}
      />,
    );

    const menu = screen.getByTestId('chat-attachment-menu');
    const photo = screen.getByRole('button', { name: 'Photo' });
    const recent = screen.getByRole('listitem', { name: 'chat.attachMenu.recent 123' });

    expect(menu.className).not.toContain('animate-in');
    expect(menu.className).toContain('backdrop-blur-sm');
    expect(photo.className).not.toContain('transition');
    expect(photo.className).not.toContain('active:scale');
    expect(recent.className).not.toContain('transition-transform');
    expect(recent.className).not.toContain('active:scale');
  });

  it('keeps the standard entrance and action feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
        recentMedia={[{ id: 'recent-1', url: 'https://example.test/photo.jpg', type: 'image', date: 123 }]}
        onOpenGallery={vi.fn()}
      />,
    );

    const menu = screen.getByTestId('chat-attachment-menu');
    const photo = screen.getByRole('button', { name: 'Photo' });
    const recent = screen.getByRole('listitem', { name: 'chat.attachMenu.recent 123' });

    expect(menu.className).toContain('animate-in slide-in-from-bottom-2 duration-150');
    expect(menu.className).toContain('backdrop-blur-xl');
    expect(photo.className).toContain('transition');
    expect(photo.className).toContain('active:scale-95');
    expect(recent.className).toContain('transition-transform');
    expect(recent.className).toContain('active:scale-[0.96]');
  });

  it('keeps recent media gallery and attachment actions available', () => {
    const onAttach = vi.fn();
    const onOpenGallery = vi.fn();
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={onAttach}
        onClose={vi.fn()}
        t={translate}
        recentMedia={[{ id: 'recent-1', url: 'https://example.test/photo.jpg', type: 'image', date: 123 }]}
        onOpenGallery={onOpenGallery}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /All/ }));
    expect(onOpenGallery).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Photo' }));
    expect(onAttach).toHaveBeenCalledWith('photo');
  });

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
});
