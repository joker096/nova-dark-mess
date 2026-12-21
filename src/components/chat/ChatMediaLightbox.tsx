import React from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LazyMedia } from '../LazyMedia';
import { isVideoMediaUrl } from './constants';

interface ChatMediaLightboxProps {
  mediaLightbox: { urls: string[]; index: number } | null;
  setMediaLightbox: React.Dispatch<
    React.SetStateAction<{ urls: string[]; index: number } | null>
  >;
  mediaLightboxRef: React.RefObject<HTMLDivElement | null>;
  mediaScale: number;
  setMediaScale: React.Dispatch<React.SetStateAction<number>>;
  mediaPosition: { x: number; y: number };
  setMediaPosition: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  mediaTouchStartRef: React.RefObject<{
    x: number;
    y: number;
    distance: number;
    scale: number;
  } | null>;
  triggerPinnedToast: (text: string) => void;
}

export const ChatMediaLightbox: React.FC<ChatMediaLightboxProps> = ({
  mediaLightbox,
  setMediaLightbox,
  mediaLightboxRef,
  mediaScale,
  setMediaScale,
  mediaPosition,
  setMediaPosition,
  mediaTouchStartRef,
  triggerPinnedToast,
}) => {
  return (
    <>
      {mediaLightbox &&
        createPortal(
          <div
            ref={mediaLightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label="Media viewer"
            data-theme-preserve="dark"
            tabIndex={-1}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4 text-[var(--nova-text-primary)] backdrop-blur-md"
          >
            <button
              type="button"
              aria-label="Close media viewer"
              onClick={() => { setMediaLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
              className="absolute right-4 top-4 z-20 rounded-full bg-[var(--nova-overlay-medium)] p-2 text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-strong)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="absolute inset-0" onClick={() => { setMediaLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }} />
            <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
              {mediaLightbox.urls.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous media"
                  onClick={() => {
                    setMediaLightbox((current) =>
                      current
                        ? { ...current, index: (current.index - 1 + current.urls.length) % current.urls.length }
                        : current,
                    );
                    setMediaScale(1);
                    setMediaPosition({ x: 0, y: 0 });
                  }}
                  className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {isVideoMediaUrl(mediaLightbox.urls[mediaLightbox.index]) ? (
                <video
                  src={mediaLightbox.urls[mediaLightbox.index]}
                  controls
                  playsInline
                  aria-label={`Media ${mediaLightbox.index + 1}`}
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
                    if (e.touches.length === 2) {
                      const touch1 = e.touches[0];
                      const touch2 = e.touches[1];
                      const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                      mediaTouchStartRef.current = { x: (touch1.clientX + touch2.clientX) / 2, y: (touch1.clientY + touch2.clientY) / 2, distance, scale: mediaScale };
                    } else if (e.touches.length === 1 && mediaScale > 1) {
                      mediaTouchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, distance: 0, scale: mediaScale };
                    }
                  }}
                  onTouchMove={(e) => {
                    if (!mediaTouchStartRef.current) return;
                    if (e.touches.length === 2) {
                      const touch1 = e.touches[0];
                      const touch2 = e.touches[1];
                      const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                      const newScale = Math.max(0.5, Math.min(4, mediaTouchStartRef.current.scale * (distance / mediaTouchStartRef.current.distance)));
                      setMediaScale(newScale);
                    } else if (e.touches.length === 1 && mediaScale > 1) {
                      const dx = e.touches[0].clientX - mediaTouchStartRef.current.x;
                      const dy = e.touches[0].clientY - mediaTouchStartRef.current.y;
                      setMediaPosition((p) => ({ x: p.x + dx, y: p.y + dy }));
                      mediaTouchStartRef.current = { ...mediaTouchStartRef.current, x: e.touches[0].clientX, y: e.touches[0].clientY };
                    }
                  }}
                  onTouchEnd={() => {
                    mediaTouchStartRef.current = null;
                  }}
                >
                  <LazyMedia
                    src={mediaLightbox.urls[mediaLightbox.index]}
                    alt={`Media ${mediaLightbox.index + 1}`}
                    eager
                    className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain shadow-2xl"
                    style={{
                      transform: `translate(${mediaPosition.x}px, ${mediaPosition.y}px) scale(${mediaScale})`,
                      transformOrigin: 'center center',
                      transition: mediaScale > 1 ? 'none' : 'transform 0.2s ease-out',
                    }}
                  />
                </div>
              )}
              {mediaLightbox.urls.length > 1 && (
                <button
                  type="button"
                  aria-label="Next media"
                  onClick={() => {
                    setMediaLightbox((current) =>
                      current
                        ? { ...current, index: (current.index + 1) % current.urls.length }
                        : current,
                    );
                    setMediaScale(1);
                    setMediaPosition({ x: 0, y: 0 });
                  }}
                  className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>
            {mediaLightbox.urls.length > 1 && (
              <span className="absolute bottom-5 z-20 text-xs text-[var(--nova-text-secondary)]">
                {mediaLightbox.index + 1} / {mediaLightbox.urls.length}
              </span>
            )}

            {/* Zoom controls & actions */}
            {!isVideoMediaUrl(mediaLightbox.urls[mediaLightbox.index]) && mediaScale > 1 && (
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setMediaScale((s) => Math.max(1, s - 0.5))}
                  className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
                >
                  <ZoomOut className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Reset zoom"
                  onClick={() => { setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
                  className="px-2 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] rounded-full hover:bg-[var(--nova-overlay-strong)] cursor-pointer"
                >
                  100%
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setMediaScale((s) => Math.min(4, s + 0.5))}
                  className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
                >
                  <ZoomIn className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* Share & Save actions */}
            <div className="absolute bottom-16 right-4 z-20 flex items-center gap-2">
              <button
                type="button"
                aria-label="Share"
                onClick={async () => {
                  const url = mediaLightbox.urls[mediaLightbox.index];
                  if (navigator.share) {
                    await navigator.share({ title: 'Media', url });
                  } else {
                    await navigator.clipboard.writeText(url);
                    triggerPinnedToast('Link copied');
                  }
                }}
                className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
              >
                <Share2 className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Download"
                onClick={() => {
                  const url = mediaLightbox.urls[mediaLightbox.index];
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `media-${Date.now()}`;
                  a.rel = 'noopener';
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  triggerPinnedToast('Download started');
                }}
                className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
              >
                <Download className="h-5 w-5" />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
