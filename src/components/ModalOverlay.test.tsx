import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ImageLightbox, ModalOverlay } from './ModalOverlay';

vi.mock('../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));
vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    <img src={src} alt={alt} className={className} />
  ),
}));

describe('ModalOverlay compact surface', () => {
  it('uses a low-blur backdrop and a 44px square close control', () => {
    const onClose = vi.fn();
    render(<ModalOverlay isOpen onClose={onClose}>Modal content</ModalOverlay>);
    const dialog = screen.getByRole('dialog', { name: 'Modal' });
    expect(dialog.className).toContain('backdrop-blur-[2px]');
    expect(dialog.className).toContain('motion-reduce:animate-none');
    const close = screen.getByRole('button', { name: 'Close modal' });
    expect(close.className).toContain('w-11 h-11');
    expect(close.className).toContain('rounded-[10px]');
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps lightbox navigation, zoom and toolbar actions compact', () => {
    render(
      <ImageLightbox
        isOpen
        onClose={vi.fn()}
        src="https://example.com/photo.jpg"
        alt="Shared photo"
        onDownload={vi.fn()}
        onZoomIn={vi.fn()}
        onZoomOut={vi.fn()}
        currentIndex={0}
        totalCount={3}
        onPrev={vi.fn()}
        onNext={vi.fn()}
      />,
    );
    const toolbar = Array.from(document.querySelectorAll('div')).find((node) =>
      node.className.includes('rounded-[14px]') && node.className.includes('backdrop-blur-[2px]'),
    ) as HTMLElement;
    expect(toolbar).toBeTruthy();
    for (const name of ['Previous', 'Download', 'Zoom out', 'Zoom in', 'Next']) {
      const button = screen.getByRole('button', { name });
      expect(button.className).toContain('w-11 h-11');
      expect(button.className).toContain('rounded-[8px]');
    }
    expect(screen.getByText('1 / 3').className).toContain('rounded-[10px]');
  });
});
