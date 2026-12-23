import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { X, MessageSquare, ChevronLeft, ChevronRight, Maximize2, Plus, Minus, Share2, Download } from 'lucide-react';
import type { SharedMediaItem } from '../types/messenger';
import { LazyMedia } from './LazyMedia';
import { downloadMedia } from '../lib/media/downloadMedia';
import { useMediaZoom } from '../lib/media/useMediaZoom';

interface MediaLightboxProps {
  item: SharedMediaItem;
  index: number;
  count: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onCloseGallery: () => void;
  onJumpToMessage?: (messageId: string) => void;
  showToast: (message: string) => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({
  item: activeLightboxItem, index: lightboxIndex, count, onClose,
  onPrevious: handlePrev, onNext: handleNext, onCloseGallery, onJumpToMessage, showToast,
}) => {
  const reduceMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const {
    zoom, dragging, imgRef, containerRef, setZoomScale, handleZoomWheel,
    handleZoomDoubleClick, handleZoomPointerDown, handleZoomPointerMove, handleZoomPointerUp,
  } = useMediaZoom({ enabled: activeLightboxItem.type === 'image', resetKey: activeLightboxItem.id });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      const target = event.target;
      if (target instanceof HTMLElement && (
        target.isContentEditable ||
        target.matches('input, textarea, select, video, audio')
      )) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, onClose]);

  useEffect(() => {
    const controller = new AbortController();
    downloadAbortRef.current = controller;
    const video = videoRef.current;
    return () => {
      controller.abort();
      if (downloadAbortRef.current === controller) downloadAbortRef.current = null;
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [activeLightboxItem.id]);

  const handleCopyLink = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(activeLightboxItem.url);
      showToast('Media link copied to clipboard');
    } catch {
      showToast('Unable to copy media link');
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        data-testid="media-lightbox"
        className={`fixed inset-0 z-50 bg-black/95 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} flex flex-col justify-between ${reduceMotion ? '' : 'animate-in fade-in duration-200'} select-none`}
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className={`p-4 flex items-center justify-between border-b border-[var(--nova-border-color)] bg-[var(--nova-canvas)]/60 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} relative z-10`}
        >
          <div className="flex items-center gap-2.5">
            <div className="text-xs text-[var(--nova-text-primary)]/70 font-mono">
              {lightboxIndex + 1} / {count}
            </div>
            <span className="text-[var(--nova-text-primary)]/30" aria-hidden="true">·</span>
            <span className="text-xs font-semibold text-[var(--nova-text-primary)]">
              {activeLightboxItem.type === 'video' ? 'Video' : 'Photo'}
            </span>
            <span className="text-[10px] text-[var(--nova-text-primary)]/50">({activeLightboxItem.date})</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async (event) => {
                event.stopPropagation();
                try {
                  const result = await downloadMedia(activeLightboxItem.url, undefined, downloadAbortRef.current?.signal);
                  showToast(result === 'downloaded' ? 'Download started' : 'Opening media link');
                } catch (error) {
                  if (!(error instanceof DOMException && error.name === 'AbortError')) {
                    showToast('Unable to download this media');
                  }
                }
              }}
              className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition motion-reduce:transition-none cursor-pointer"
              title="Download media"
              aria-label="Download media"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition motion-reduce:transition-none cursor-pointer"
              title="Copy media URL"
              aria-label="Copy media URL"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onClose();
              }}
              className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition motion-reduce:transition-none cursor-pointer"
              title="Close lightbox"
              aria-label="Close lightbox"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          onClick={(event) => event.stopPropagation()}
          className="flex-1 relative flex items-center justify-center p-4 overflow-hidden"
        >
          <button
            type="button"
            onClick={handlePrev}
            disabled={count <= 1}
            className="absolute left-4 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] flex items-center justify-center backdrop-blur-md border border-[var(--fixed-white-10)] transition motion-reduce:transition-none active:scale-95 motion-reduce:active:scale-100 cursor-pointer shadow-xl disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-black/60"
            title="Previous media (Left Arrow)"
            aria-label="Previous media"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div
            ref={containerRef}
            onWheel={handleZoomWheel}
            onDoubleClick={handleZoomDoubleClick}
            onPointerDown={handleZoomPointerDown}
            onPointerMove={handleZoomPointerMove}
            onPointerUp={handleZoomPointerUp}
            onPointerCancel={handleZoomPointerUp}
            onPointerLeave={handleZoomPointerUp}
            className="max-w-4xl max-h-[75vh] w-full h-full flex items-center justify-center"
            style={{ touchAction: zoom.scale > 1 ? 'none' : 'pan-y' }}
          >
            {activeLightboxItem.type === 'video' ? (
              <div className="relative w-full max-h-[70vh] rounded-2xl overflow-hidden shadow-2xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]">
                <video
                  ref={videoRef}
                  src={activeLightboxItem.url}
                  poster={activeLightboxItem.thumbnail}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[70vh] object-contain rounded-2xl"
                />
              </div>
            ) : (
              <LazyMedia
                src={activeLightboxItem.url}
                alt={activeLightboxItem.caption || 'Shared photo'}
                imgRef={imgRef}
                eager
                draggable={false}
                className={`max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl ${reduceMotion ? '' : 'animate-in zoom-in-95 duration-200'}`}
                style={{
                  transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
                  transformOrigin: 'center center',
                  transition: dragging || reduceMotion ? 'none' : 'transform 0.2s ease',
                  cursor: zoom.scale > 1 ? 'grab' : 'zoom-in',
                }}
              />
            )}
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={count <= 1}
            className="absolute right-4 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] flex items-center justify-center backdrop-blur-md border border-[var(--fixed-white-10)] transition motion-reduce:transition-none active:scale-95 motion-reduce:active:scale-100 cursor-pointer shadow-xl disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-black/60"
            title="Next media (Right Arrow)"
            aria-label="Next media"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        <div
          onClick={(event) => event.stopPropagation()}
          className={`p-4 border-t border-[var(--nova-border-color)] bg-[var(--nova-canvas)]/80 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} relative z-10 space-y-2.5`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {activeLightboxItem.type === 'image' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomScale(zoom.scale - 0.25)}
                  disabled={zoom.scale <= 1}
                  className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition motion-reduce:transition-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Уменьшить"
                  aria-label="Уменьшить"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(zoom.scale + 0.25)}
                  disabled={zoom.scale >= 4}
                  className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition motion-reduce:transition-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Увеличить"
                  aria-label="Увеличить"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition motion-reduce:transition-none cursor-pointer"
                  title="По размеру"
                  aria-label="Сбросить масштаб"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
                <span className="text-[10px] text-[var(--nova-text-primary)]/50">{Math.round(zoom.scale * 100)}%</span>
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--nova-text-primary)]">
                {activeLightboxItem.caption || 'Media file'}
              </p>
              {activeLightboxItem.chatMessageSnippet && (
                <p className="text-xs text-[var(--nova-text-primary)]/60 italic mt-0.5">
                  "{activeLightboxItem.chatMessageSnippet}"
                </p>
              )}
            </div>
            {activeLightboxItem.messageId && onJumpToMessage && (
              <button
                type="button"
                onClick={() => {
                  const id = activeLightboxItem.messageId!;
                  onClose();
                  onCloseGallery();
                  onJumpToMessage(id);
                }}
                className="px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] text-xs font-semibold flex items-center gap-2 shadow-lg shadow-[var(--nova-accent-color)]/30 transition motion-reduce:transition-none active:scale-95 motion-reduce:active:scale-100 cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>View in Chat</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
