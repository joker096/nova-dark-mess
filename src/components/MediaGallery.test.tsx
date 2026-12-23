/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { SharedMediaItem } from '../types/messenger';
import { MediaGallery } from './MediaGallery';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
const zoomMocks = vi.hoisted(() => ({
  setZoomScale: vi.fn(),
  handleZoomWheel: vi.fn(),
  handleZoomDoubleClick: vi.fn(),
  handleZoomPointerDown: vi.fn(),
  handleZoomPointerMove: vi.fn(),
  handleZoomPointerUp: vi.fn(),
}));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({
    src,
    alt,
    className,
    style,
  }: {
    src: string;
    alt: string;
    className?: string;
    style?: React.CSSProperties;
  }) => <img src={src} alt={alt} className={className} style={style} data-testid="gallery-media" />,
}));

vi.mock('../lib/media/useMediaZoom', () => ({
  useMediaZoom: () => ({
    zoom: { scale: 1, x: 0, y: 0 },
    dragging: false,
    imgRef: { current: null },
    containerRef: { current: null },
    ...zoomMocks,
  }),
}));

vi.mock('../lib/media/downloadMedia', () => ({
  downloadMedia: vi.fn().mockResolvedValue('downloaded'),
}));

vi.mock('../lib/ui/appearance', () => ({
  triggerHaptic: vi.fn(),
}));

const createItem = (id: string, caption: string): SharedMediaItem => ({
  id,
  type: 'image',
  url: `https://example.com/${id}.jpg`,
  thumbnail: `https://example.com/${id}-thumb.jpg`,
  date: 'Today',
  caption,
  messageId: `message-${id}`,
} as unknown as SharedMediaItem);

describe('MediaGallery', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    vi.clearAllMocks();
  });

  it('renders the active media and standard gallery controls', () => {
    render(
      <MediaGallery
        items={[createItem('one', 'First image')]}
        initialIndex={0}
        onClose={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    expect(screen.getByTestId('media-gallery')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous media' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next media' })).toBeDisabled();
    expect(screen.getByAltText('First image')).toBeInTheDocument();
    expect(screen.getByText('1 / 1')).toBeInTheDocument();
  });

  it('removes entrance, zoom and drag-return effects when reduced motion is preferred', () => {
    render(
      <MediaGallery
        items={[createItem('one', 'First image')]}
        initialIndex={0}
        onClose={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    const gallery = screen.getByTestId('media-gallery');
    const content = screen.getByTestId('media-gallery-content');
    const media = screen.getByTestId('gallery-media');
    const header = screen.getByTestId('media-gallery-header');
    const footer = screen.getByTestId('media-gallery-footer');

    expect(gallery.className).toContain('backdrop-blur-sm');
    expect(gallery.className).not.toContain('animate-in');
    expect(media.className).not.toContain('animate-in');
    expect(media.style.transition).toBe('none');
    expect(content.style.transition).toBe('none');
    expect(content.style.opacity).toBe('1');
    expect(header.className).toContain('backdrop-blur-sm');
    expect(header.className).not.toContain('animate-in');
    expect(footer.className).toContain('backdrop-blur-sm');
    expect(footer.className).not.toContain('animate-in');
    expect(screen.getByRole('button', { name: 'Next media' }).className).not.toContain('active:scale-95');
  });

  it('keeps the normal gallery entrances and transitions when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <MediaGallery
        items={[createItem('one', 'First image')]}
        initialIndex={0}
        onClose={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    const gallery = screen.getByTestId('media-gallery');
    const content = screen.getByTestId('media-gallery-content');
    const media = screen.getByTestId('gallery-media');
    const header = screen.getByTestId('media-gallery-header');
    const footer = screen.getByTestId('media-gallery-footer');

    expect(gallery.className).toContain('backdrop-blur-xl');
    expect(gallery.className).toContain('animate-in fade-in duration-200');
    expect(media.className).toContain('animate-in zoom-in-95 duration-200');
    expect(media.style.transition).toBe('transform 0.2s ease');
    expect(content.style.transition).toContain('transform 0.3s');
    expect(header.className).toContain('animate-in slide-in-from-top-2');
    expect(footer.className).toContain('animate-in slide-in-from-bottom-2');
    expect(screen.getByRole('button', { name: 'Next media' }).className).toContain('active:scale-95');
  });

  it('preserves arrow navigation and Escape dismissal', () => {
    const onClose = vi.fn();
    render(
      <MediaGallery
        items={[createItem('one', 'First image'), createItem('two', 'Second image')]}
        initialIndex={0}
        onClose={onClose}
        showToast={vi.fn()}
      />,
    );

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByAltText('Second image')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
