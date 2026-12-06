import React from 'react';
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconX as X, IconZoomIn as ZoomIn, IconZoomOut as ZoomOut, IconShare2 as Share2, IconDownload as Download } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { isVideoMediaUrl } from '../../lib/ui/mediaUtils';
import type { TFunction } from 'i18next';

interface ChannelLightboxProps {
  lightbox: { images: string[]; index: number } | null;
  mediaScale: number;
  setMediaScale: React.Dispatch<React.SetStateAction<number>>;
  mediaPosition: { x: number; y: number };
  setMediaPosition: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  mediaTouchStartRef: React.RefObject<{ x: number; y: number; distance: number; scale: number } | null>;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onDownload: () => void;
  onShare: () => void;
  t: TFunction<'translation', undefined>;
}

export const ChannelLightbox: React.FC<ChannelLightboxProps> = ({
  lightbox,
  mediaScale,
  setMediaScale,
  mediaPosition,
  setMediaPosition,
  mediaTouchStartRef,
  onClose,
  onPrevious,
  onNext,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onDownload,
  onShare,
  t,
}) => {
  if (!lightbox) return null;

  const currentImage = lightbox.images[lightbox.index ?? 0];

  return (
    <div
      data-testid="media-lightbox"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 text-[var(--nova-on-accent)] backdrop-blur-md"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
        {lightbox.images.length > 1 && (
          <button
            type="button"
            aria-label={t('a11y.previousMedia')}
            onClick={onPrevious}
            className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {isVideoMediaUrl(currentImage!) ? (
          <video
            src={currentImage!}
            controls
            playsInline
            aria-label={`Media ${lightbox.index + 1}`}
            className="max-h-[85vh] max-w-[85vw] rounded-xl bg-black"
          />
        ) : (
          <div
            className="relative"
            onWheel={(e) => {
              e.preventDefault();
              if (e.ctrlKey || e.metaKey) {
                setMediaScale((s) => Math.max(0.5, Math.min(4, s - e.deltaY * 0.005)));
              }
            }}
            onTouchStart={(e) => {
              const touches = e.touches;
              if (touches.length === 2) {
                const touch1 = touches[0];
                const touch2 = touches[1];
                if (!touch1 || !touch2) return;
                const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                mediaTouchStartRef.current = { x: (touch1.clientX + touch2.clientX) / 2, y: (touch1.clientY + touch2.clientY) / 2, distance, scale: mediaScale };
              } else if (touches.length === 1 && mediaScale > 1) {
                const touch = touches[0];
                if (!touch) return;
                mediaTouchStartRef.current = { x: touch.clientX, y: touch.clientY, distance: 0, scale: mediaScale };
              }
            }}
            onTouchMove={(e) => {
              if (!mediaTouchStartRef.current) return;
              const touches = e.touches;
              if (touches.length === 2) {
                const touch1 = touches[0];
                const touch2 = touches[1];
                if (!touch1 || !touch2) return;
                const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                const newScale = Math.max(0.5, Math.min(4, mediaTouchStartRef.current.scale * (distance / mediaTouchStartRef.current.distance)));
                setMediaScale(newScale);
              } else if (touches.length === 1 && mediaScale > 1) {
                const touch = touches[0];
                if (!touch) return;
                const dx = touch.clientX - mediaTouchStartRef.current.x;
                const dy = touch.clientY - mediaTouchStartRef.current.y;
                setMediaPosition((p) => ({ x: p.x + dx, y: p.y + dy }));
                mediaTouchStartRef.current = { ...mediaTouchStartRef.current, x: touch.clientX, y: touch.clientY };
              }
            }}
            onTouchEnd={() => {
              mediaTouchStartRef.current = null;
            }}
          >
            <LazyMedia
              src={currentImage!}
              alt={`Media ${lightbox.index + 1}`}
              eager
              className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain shadow-lg"
              style={{
                transform: `translate(${mediaPosition.x}px, ${mediaPosition.y}px) scale(${mediaScale})`,
                transformOrigin: 'center center',
                transition: mediaScale > 1 ? 'none' : 'transform 0.2s ease-out',
              }}
            />
          </div>
        )}
        {lightbox.images.length > 1 && (
          <button
            type="button"
            aria-label={t('a11y.nextMedia')}
            onClick={onNext}
            className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
      {lightbox.images.length > 1 && (
        <span className="absolute bottom-5 z-20 text-xs text-[var(--nova-text-secondary)]">
          {lightbox.index + 1} / {lightbox.images.length}
        </span>
      )}

      {!isVideoMediaUrl(currentImage!) && mediaScale > 1 && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
          <button
            type="button"
            aria-label={t('a11y.zoomOut')}
            onClick={onZoomOut}
            className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label={t('a11y.resetZoom')}
            onClick={onResetZoom}
            className="px-2 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] rounded-full hover:bg-[var(--nova-overlay-strong)] cursor-pointer"
          >
            100%
          </button>
          <button
            type="button"
            aria-label={t('a11y.zoomIn')}
            onClick={onZoomIn}
            className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="absolute bottom-16 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          aria-label={t('common.share')}
          onClick={onShare}
          className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer"
        >
          <Share2 className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Save"
          onClick={onDownload}
          className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer"
        >
          <Download className="h-5 w-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-20 rounded-full bg-black/50 p-2 text-[var(--nova-on-accent)] hover:bg-black/75 cursor-pointer"
        aria-label={t('common.close')}
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
};