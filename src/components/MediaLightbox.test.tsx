import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaLightbox } from './MediaLightbox';
vi.mock('./LazyMedia', () => ({ LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <img src={src} alt={alt} className={className} /> }));
vi.mock('../lib/media/downloadMedia', () => ({ downloadMedia: vi.fn().mockResolvedValue('downloaded') }));
vi.mock('../lib/media/useMediaZoom', () => ({ useMediaZoom: () => ({
 zoom:{scale:1,x:0,y:0}, dragging:false, imgRef:{current:null}, containerRef:{current:null},
 setZoomScale:vi.fn(), handleZoomWheel:vi.fn(), handleZoomDoubleClick:vi.fn(),
 handleZoomPointerDown:vi.fn(), handleZoomPointerMove:vi.fn(), handleZoomPointerUp:vi.fn(),
}) }));
const item = { id:'media-1', type:'image', url:'https://example.com/photo.jpg', date:'Today', caption:'Test photo' } as any;
describe('MediaLightbox', () => {
 it('renders media and closes from the close control', () => {
  const onClose=vi.fn();
  render(<MediaLightbox item={item} index={0} count={3} onClose={onClose} onPrevious={vi.fn()} onNext={vi.fn()} onCloseGallery={vi.fn()} showToast={vi.fn()} />);
  expect(screen.getByText('1 / 3')).toBeTruthy();
  const backdrop = screen.getByText('1 / 3').closest('.fixed') as HTMLElement;
  expect(backdrop.className).toContain('backdrop-blur-[2px]');
  const photo = screen.getByAltText('Test photo');
  expect(photo.className).toContain('rounded-[14px]');
  const actionNames = ['Download media', 'Copy media URL', 'Close lightbox', 'Previous media', 'Next media', 'Уменьшить', 'Увеличить', 'Сбросить масштаб'];
  for (const name of actionNames) {
    expect(screen.getByRole('button', { name }).className).toContain('h-11 w-11');
  }
  expect(screen.getByRole('button', { name: 'Close lightbox' }).className).toContain('rounded-[10px]');
  fireEvent.click(screen.getByTitle('Close lightbox'));
  expect(onClose).toHaveBeenCalledOnce();
 });
 it('supports keyboard navigation without hijacking text-field arrows and always closes on Escape', () => {
  const onClose=vi.fn(), onPrevious=vi.fn(), onNext=vi.fn();
  render(<><input aria-label="Search" /><MediaLightbox item={item} index={1} count={3} onClose={onClose} onPrevious={onPrevious} onNext={onNext} onCloseGallery={vi.fn()} showToast={vi.fn()} /></>);
  const search=screen.getByRole('textbox', { name: 'Search' });
  fireEvent.keyDown(search,{key:'ArrowLeft'});
  expect(onPrevious).not.toHaveBeenCalled();
  fireEvent.keyDown(window,{key:'ArrowLeft'});
  fireEvent.keyDown(window,{key:'ArrowRight'});
  expect(onPrevious).toHaveBeenCalledOnce(); expect(onNext).toHaveBeenCalledOnce();
  fireEvent.keyDown(search,{key:'Escape'});
  expect(onClose).toHaveBeenCalledOnce();
 });

 it('copies the active media URL and reports clipboard failures', async () => {
  const originalClipboard = navigator.clipboard;
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const showToast = vi.fn();
  render(<MediaLightbox item={item} index={0} count={1} onClose={vi.fn()} onPrevious={vi.fn()} onNext={vi.fn()} onCloseGallery={vi.fn()} showToast={showToast} />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy media URL' }));
  await Promise.resolve();
  expect(writeText).toHaveBeenCalledWith(item.url);
  expect(showToast).toHaveBeenCalledWith('Media link copied to clipboard');

  writeText.mockRejectedValueOnce(new Error('clipboard denied'));
  fireEvent.click(screen.getByRole('button', { name: 'Copy media URL' }));
  await Promise.resolve();
  expect(showToast).toHaveBeenCalledWith('Unable to copy media link');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: originalClipboard });
 });

 it('disables previous and next controls when only one media item exists', () => {
  render(<MediaLightbox item={item} index={0} count={1} onClose={vi.fn()} onPrevious={vi.fn()} onNext={vi.fn()} onCloseGallery={vi.fn()} showToast={vi.fn()} />);
  expect(screen.getByRole('button', { name: 'Previous media' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Next media' })).toBeDisabled();
 });
});
