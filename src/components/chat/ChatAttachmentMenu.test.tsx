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
});


describe('ChatAttachmentMenu recent media', () => {
  it('shows recent images and videos in the same recent-media strip', () => {
    const onAttach = vi.fn();
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={onAttach}
        onClose={vi.fn()}
        t={translate}
        recentMedia={[
          { id: 'image-1', url: 'https://example.test/photo.jpg', type: 'image', date: 10 },
          { id: 'video-1', url: 'https://example.test/clip.mp4', thumbnail: 'https://example.test/clip.jpg', type: 'video', date: 20 },
        ]}
      />,
    );

    expect(screen.getByRole('button', { name: 'Recent image 10' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recent video 20' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Recent video 20' }));
    expect(onAttach).toHaveBeenCalledWith('photo');
  });

  it('uses the active accent token for all attachment action icons', () => {
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={{ current: null }}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
      />,
    );
    const menu = screen.getByTestId('chat-attachment-menu');
    expect(menu.querySelectorAll('[class*="bg-[var(--nova-accent-color)]/15"]')).toHaveLength(6);
    expect(menu.innerHTML).not.toMatch(/(?:emerald|blue|purple|pink|amber)-500/);
  });
});
