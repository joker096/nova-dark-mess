/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import type { TFunction } from 'i18next';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
import { ChatAttachmentMenu, type ChatAttachmentKind } from './ChatAttachmentMenu';

const translate = ((key: string, fallback?: string) => fallback ?? key) as TFunction<'translation', undefined>;

describe('ChatAttachmentMenu', () => {
  beforeEach(() => { motionPreference.reduced = true; });

  it('removes entrance effects and heavy blur when reduced motion is preferred', () => {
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
    expect(menu.className).toContain('backdrop-blur-sm');
    expect(menu.className).not.toContain('animate-in');
  });

  it('keeps the normal attachment-menu entrance when motion is allowed', () => {
    motionPreference.reduced = false;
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
    expect(menu.className).toContain('backdrop-blur-xl');
    expect(menu.className).toContain('animate-in slide-in-from-bottom-2');
  });
  it('disables attachment tile and action feedback for reduced-motion users', () => {
    const recentMedia = [{
      id: 'recent-image',
      type: 'image' as const,
      url: 'https://example.test/recent.jpg',
      date: 1_766_505_600_000,
    }];
    render(
      <ChatAttachmentMenu
        isOpen
        menuRef={createRef<HTMLDivElement>()}
        recentMedia={recentMedia}
        onAttach={vi.fn()}
        onClose={vi.fn()}
        t={translate}
      />,
    );

    const action = screen.getByRole('button', { name: 'Photo' });
    const recent = screen.getByRole('button', { name: /recent/i });
    const close = screen.getByRole('button', { name: 'Close' });
    for (const button of [action, recent, close]) {
      expect(button.className).toContain('motion-reduce:transition-none');
    }
    expect(action.className).toContain('motion-reduce:active:scale-100');
    expect(recent.className).toContain('motion-reduce:active:scale-100');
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
