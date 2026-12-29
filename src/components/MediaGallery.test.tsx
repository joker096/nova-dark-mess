import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaGallery } from './MediaGallery';

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <img src={src} alt={alt} className={className} />,
}));
vi.mock('../lib/media/downloadMedia', () => ({ downloadMedia: vi.fn().mockResolvedValue('downloaded') }));
vi.mock('../lib/ui/appearance', () => ({ triggerHaptic: vi.fn() }));
vi.mock('../lib/media/useMediaZoom', () => ({
  useMediaZoom: () => ({
    zoom: { scale: 1, x: 0, y: 0 }, dragging: false,
    imgRef: { current: null }, containerRef: { current: null },
    setZoomScale: vi.fn(), handleZoomWheel: vi.fn(), handleZoomDoubleClick: vi.fn(),
    handleZoomPointerDown: vi.fn(), handleZoomPointerMove: vi.fn(), handleZoomPointerUp: vi.fn(),
  }),
}));

const items = [{
  id: 'gallery-1', type: 'image', url: 'https://example.com/gallery.jpg',
  date: 'Today', caption: 'Gallery photo', messageId: 'message-1',
}] as any;

describe('MediaGallery compact controls', () => {
  it('uses a low-blur media surface, 14px media corners and 44px controls', () => {
    render(<MediaGallery items={items} initialIndex={0} onClose={vi.fn()} onJumpToMessage={vi.fn()} showToast={vi.fn()} />);
    const gallery = screen.getByTestId('media-gallery');
    expect(gallery.className).toContain('backdrop-blur-[2px]');
    expect(gallery.className).not.toContain('backdrop-blur-xl');
    expect(screen.getByRole('img', { name: 'Gallery photo' }).className).toContain('rounded-[14px]');

    const controlNames = ['Previous media', 'Next media', 'Download media', 'Close gallery', 'Zoom out', 'Zoom in', 'Reset zoom'];
    for (const name of controlNames) {
      const control = screen.getByRole('button', { name });
      expect(control.className).toContain('w-11');
      expect(control.className).toContain('h-11');
    }
    expect(screen.getByRole('button', { name: 'Previous media' }).className).toContain('rounded-[10px]');
    expect(screen.getByRole('button', { name: 'Zoom out' }).className).toContain('rounded-[8px]');
    expect(screen.getByRole('button', { name: 'View in Chat' }).className).toContain('rounded-[10px]');
  });

  it('closes the viewer and opens the associated chat message', () => {
    const onClose = vi.fn(), onJumpToMessage = vi.fn();
    render(<MediaGallery items={items} initialIndex={0} onClose={onClose} onJumpToMessage={onJumpToMessage} showToast={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'View in Chat' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onJumpToMessage).toHaveBeenCalledWith('message-1');
  });
});
