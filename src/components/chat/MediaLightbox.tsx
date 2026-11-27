import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconZoomOut as ZoomOut, IconZoomIn as ZoomIn, IconDownload as Download, IconX as X } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { isVideoMediaUrl } from '../../components/ChatScreen';
import { TFunction } from 'i18next';

interface MediaLightboxProps {
  mediaLightbox: { urls: string[]; index: number } | null;
  mediaScale: number;
  mediaPosition: { x: number; y: number };
  mediaLightboxRef: React.RefObject<HTMLDivElement>;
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
    if (!mediaLightbox) return null;

    return (
      <div
        ref={mediaLightboxRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('a11y.mediaViewer')}
        data-theme-preserve="dark"
        tabIndex={-1}
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4 text-[var(--nova-text-primary)] backdrop-blur-md"
      >
        <button
          type="button"
          aria-label={t('a11y.closeMediaViewer')}
          onClick={onClose}
          className="absolute right-4 top-4 z-20 rounded-full bg-[var(--nova-overlay-medium)] p-2 text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-strong)] cursor-pointer"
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
              className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {isVideoMediaUrl(mediaLightbox.urls[mediaLightbox.index]) ? (
            <video
              src={mediaLightbox.urls[mediaLightbox.index]}
              controls
              autoPlay
              playsInline
              className="max-h-[80vh] max-w-[90vw] rounded-lg"
            />
          ) : (
            <img
              src={mediaLightbox.urls[mediaLightbox.index]}
              alt={`Media ${mediaLightbox.index + 1}`}
              className="max-h-[80vh] max-w-[90vw] rounded-lg"
              style={{ transform: `scale(${mediaScale}) translate(${mediaPosition.x}px, ${mediaPosition.y}px)` }}
            />
          )}
          {mediaLightbox.urls.length > 1 && (
            <button
              type="button"
              aria-label={t('a11y.nextMedia')}
              onClick={onNext}
              className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
          {mediaLightbox.urls.length > 1 && (
            <span className="absolute bottom-5 z-20 text-xs text-[var(--nova-text-secondary)]">
              {mediaLightbox.index + 1} / {mediaLightbox.urls.length}
            </span>
          )}
          {!isVideoMediaUrl(mediaLightbox.urls[mediaLightbox.index]) && mediaScale > 1 && (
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
          <button
            type="button"
            aria-label={t('a11y.downloadMedia')}
            onClick={onDownload}
            className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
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