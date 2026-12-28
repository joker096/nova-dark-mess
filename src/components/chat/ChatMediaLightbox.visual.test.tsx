/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { createRef, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatMediaLightbox } from './ChatMediaLightbox';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

vi.mock('../LazyMedia', () => ({
  LazyMedia: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} data-testid="lightbox-media" />
  ),
}));

type LightboxProps = ComponentProps<typeof ChatMediaLightbox>;

function renderLightbox(overrides: Partial<LightboxProps> = {}) {
  const setMediaLightbox = vi.fn();
  const setMediaScale = vi.fn();
  const setMediaPosition = vi.fn();
  const triggerPinnedToast = vi.fn();
  const props = {
    mediaLightbox: {
      urls: ['https://cdn.example.test/first.jpg', 'https://cdn.example.test/second.jpg'],
      index: 0,
    },
    setMediaLightbox,
    mediaLightboxRef: createRef<HTMLDivElement>(),
    mediaScale: 1,
    setMediaScale,
    mediaPosition: { x: 0, y: 0 },
    setMediaPosition,
    mediaTouchStartRef: createRef<{ x: number; y: number; distance: number; scale: number } | null>(),
    triggerPinnedToast,
    ...overrides,
  } as LightboxProps;

  return {
    ...render(<ChatMediaLightbox {...props} />),
    setMediaLightbox,
    setMediaScale,
    setMediaPosition,
    triggerPinnedToast,
  };
}

describe('ChatMediaLightbox visual and accessibility', () => {
  it('does not mount a dialog without a selected media item', () => {
    renderLightbox({ mediaLightbox: null });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('uses a lighter overlay and accessible 44px actions', () => {
    renderLightbox();

    const dialog = screen.getByRole('dialog', { name: 'chat.mediaViewer' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.className).toContain('backdrop-blur-[2px]');
    expect(dialog.className).toContain('motion-reduce:backdrop-blur-none');

    const actions = [
      screen.getByRole('button', { name: 'chat.closeMediaViewer' }),
      screen.getByRole('button', { name: 'chat.previousMedia' }),
      screen.getByRole('button', { name: 'chat.nextMedia' }),
      screen.getByRole('button', { name: 'common.share' }),
      screen.getByRole('button', { name: 'chat.downloadMedia' }),
    ];
    actions.forEach((button) => {
      expect(button.className).toContain('h-11');
      expect(button.className).toContain('w-11');
      expect(button.className).toContain('focus-visible:ring-2');
      expect(button.className).toContain('motion-reduce:transition-none');
    });
    expect(screen.getByTestId('lightbox-media').className).toContain('rounded-[10px]');
  });

  it('resets zoom and position when closing the viewer', () => {
    const { setMediaLightbox, setMediaScale, setMediaPosition } = renderLightbox();

    fireEvent.click(screen.getByRole('button', { name: 'chat.closeMediaViewer' }));
    expect(setMediaLightbox).toHaveBeenCalledWith(null);
    expect(setMediaScale).toHaveBeenCalledWith(1);
    expect(setMediaPosition).toHaveBeenCalledWith({ x: 0, y: 0 });
  });

  it('wraps previous and next media navigation and resets zoom', () => {
    const { setMediaLightbox, setMediaScale, setMediaPosition } = renderLightbox({
      mediaScale: 2,
      mediaPosition: { x: 18, y: -12 },
    });
    const urls = ['https://cdn.example.test/first.jpg', 'https://cdn.example.test/second.jpg'];

    fireEvent.click(screen.getByRole('button', { name: 'chat.nextMedia' }));
    const nextUpdate = setMediaLightbox.mock.calls[0][0] as (value: { urls: string[]; index: number }) => unknown;
    expect(nextUpdate({ urls, index: 0 })).toEqual({ urls, index: 1 });
    expect(setMediaScale).toHaveBeenCalledWith(1);
    expect(setMediaPosition).toHaveBeenCalledWith({ x: 0, y: 0 });

    fireEvent.click(screen.getByRole('button', { name: 'chat.previousMedia' }));
    const previousUpdate = setMediaLightbox.mock.calls[1][0] as (value: { urls: string[]; index: number }) => unknown;
    expect(previousUpdate({ urls, index: 0 })).toEqual({ urls, index: 1 });
  });

  it('keeps zoom controls accessible while an image is enlarged', () => {
    renderLightbox({ mediaScale: 2 });

    const zoomOut = screen.getByRole('button', { name: 'chat.zoomOut' });
    const reset = screen.getByRole('button', { name: 'chat.resetZoom' });
    const zoomIn = screen.getByRole('button', { name: 'chat.zoomIn' });
    [zoomOut, reset, zoomIn].forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('focus-visible:ring-2');
    });
    expect(zoomOut.className).toContain('min-w-11');
    expect(zoomIn.className).toContain('min-w-11');
  });
});
