import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconZoomOut as ZoomOut, IconZoomIn as ZoomIn, IconDownload as Download, IconX as X } from '@tabler/icons-react';

import { isVideoMediaUrl } from '../../components/ChatScreen';
import { TFunction } from 'i18next';

interface MediaLightboxProps {
  mediaLightbox: { urls: string[]; index: number } | null;
  mediaScale: number;
  mediaPosition: { x: number; y: number };
  mediaLightboxRef: React.RefObject<HTMLDivElement | null>;
  t: TFunction;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onZoomIn: () => void;
  onDownload: () => void;
}

export function MediaLightbox({
  mediaLightbox,
  mediaScale,
  mediaPosition,
  mediaLightboxRef,
  t,
  onClose,
  onPrevious,
  onNext,
  onZoomOut,
  onResetZoom,
  onZoomIn,
  onDownload,
}: MediaLightboxProps) {
  const content = useMemo(() => {
    if (!mediaLightbox || mediaLightbox.urls.length === 0) return null;

    const currentImage = mediaLightbox.urls[mediaLightbox.index]!;

    return (
        <div
          ref={mediaLightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('a11y.mediaViewer')}
          data-theme-preserve="dark"
          tabIndex={-1}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/98 p-4 text-[var(--nova-text-primary)] backdrop-blur-[10px]"
        >
          <button
            type="button"
            aria-label={t('a11y.closeMediaViewer')}
            onClick={onClose}
            className="absolute right-4 top-4 z-30 rounded-full bg-black/60 backdrop-blur-sm p-2 text-[var(--nova-text-primary)] hover:bg-black/80 hover:text-[var(--nova-accent-color)] cursor-pointer transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute inset-0" onClick={onClose} />
          <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
            {mediaLightbox.urls.length > 1 && (
              <button
                type="button"
                aria-label={t('a11y.previousMedia')}
                onClick={onPrevious}
                className="absolute left-2 top-1/2 z-30 -translate-y-1/2 rounded-full bg-black/60 p-2 hover:bg-black/80 cursor-pointer sm:static sm:translate-y-0 transition-colors"
              >
                <ChevronLeft className="h-5 w-5 text-[var(--nova-text-primary)]" />
              </button>
            )}
            {isVideoMediaUrl(currentImage) ? (
              <div className="relative max-h-[80vh] max-w-[90vw] rounded-xl overflow-hidden bg-black border border-white/10 shadow-2xl shadow-black/60">
                <video
                  src={currentImage}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <img
                src={currentImage}
                alt={`Media ${mediaLightbox.index + 1}`}
                className="max-h-[80vh] max-w-[90vw] rounded-xl object-contain"
                style={{ transform: `scale(${mediaScale}) translate(${mediaPosition.x}px, ${mediaPosition.y}px)` }}
              />
            )}
            {mediaLightbox.urls.length > 1 && (
              <button
                type="button"
                aria-label={t('a11y.nextMedia')}
                onClick={onNext}
                className="absolute right-2 top-1/2 z-30 -translate-y-1/2 rounded-full bg-black/60 p-2 hover:bg-black/80 cursor-pointer sm:static sm:translate-y-0 transition-colors"
              >
                <ChevronRight className="h-5 w-5 text-[var(--nova-text-primary)]" />
              </button>
            )}
            {mediaLightbox.urls.length > 1 && (
              <span className="absolute bottom-6 z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-black/70 backdrop-blur-sm border border-white/10 nova-caption font-medium text-[var(--nova-text-secondary)]">
                <span>{mediaLightbox.index + 1}</span>
                <span className="mx-0.5 w-[1px] h-3 bg-white/30" />
                <span>{mediaLightbox.urls.length}</span>
              </span>
            )}
            {!isVideoMediaUrl(currentImage) && mediaScale > 1 && (
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-black/80 backdrop-blur-md rounded-full px-2.5 py-1.5 border border-white/10">
                <button
                  type="button"
                  aria-label={t('a11y.zoomOut')}
                  onClick={onZoomOut}
                  className="p-1 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] hover:bg-white/10 rounded-full cursor-pointer transition-colors"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={t('a11y.resetZoom')}
                  onClick={onResetZoom}
                  className="px-2 py-1 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] rounded-full hover:bg-[var(--nova-overlay-strong)] cursor-pointer transition-colors"
                >
                  100%
                </button>
                <button
                  type="button"
                  aria-label={t('a11y.zoomIn')}
                  onClick={onZoomIn}
                  className="p-1 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] hover:bg-white/10 rounded-full cursor-pointer transition-colors"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              aria-label={t('a11y.downloadMedia')}
              onClick={onDownload}
              className="absolute right-4 bottom-6 z-30 p-2 bg-black/70 backdrop-blur-sm rounded-full border border-white/10 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer transition-colors"
            >
              <Download className="h-5 w-5" />
            </button>
          </div>
        </div>
    );
  }, [mediaLightbox, mediaScale, mediaPosition]);

  if (!mediaLightbox) return null;

  return createPortal(content, document.body);
}

export default MediaLightbox;