import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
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
  const { t } = useLanguage();

  return (
    <>
      {mediaLightbox &&
        createPortal(
          <div
            ref={mediaLightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('chat.mediaViewer')}
            data-theme-preserve="dark"
            tabIndex={-1}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-[var(--nova-text-primary)] backdrop-blur-[2px] motion-reduce:backdrop-blur-none"
          >
            <button
              type="button"
              aria-label={t('chat.closeMediaViewer')}
              onClick={() => { setMediaLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
              className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/10 bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] transition-colors motion-reduce:transition-none hover:bg-[var(--nova-overlay-strong)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="absolute inset-0" onClick={() => { setMediaLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }} />
            <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
              {mediaLightbox.urls.length > 1 && (
                <button
                  type="button"
                  aria-label={t('chat.previousMedia')}
                  onClick={() => {
                    setMediaLightbox((current) =>
                      current
                        ? { ...current, index: (current.index - 1 + current.urls.length) % current.urls.length }
                        : current,
                    );
                    setMediaScale(1);
                    setMediaPosition({ x: 0, y: 0 });
                  }}
                  className="absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[10px] border border-white/10 bg-black/60 text-white transition-colors motion-reduce:transition-none hover:bg-black/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:static sm:translate-y-0"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {isVideoMediaUrl(mediaLightbox.urls[mediaLightbox.index]) ? (
                <video
                  src={mediaLightbox.urls[mediaLightbox.index]}
                  controls
                  playsInline
                  aria-label={t('chat.mediaNumber', { count: mediaLightbox.index + 1 })}
                  className="max-h-[85vh] max-w-[85vw] rounded-[10px] bg-black"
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
                      const startDistance = mediaTouchStartRef.current.distance;
                      if (startDistance <= 0 || !Number.isFinite(distance)) return;
                      const newScale = Math.max(0.5, Math.min(4, mediaTouchStartRef.current.scale * (distance / startDistance)));
                      if (Number.isFinite(newScale)) setMediaScale(newScale);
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
                    alt={t('chat.mediaNumber', { count: mediaLightbox.index + 1 })}
                    eager
                    className="max-h-[85vh] max-w-[85vw] rounded-[10px] object-contain shadow-2xl transition-transform duration-200 motion-reduce:transition-none"
                    style={{
                      transform: `translate(${mediaPosition.x}px, ${mediaPosition.y}px) scale(${mediaScale})`,
                      transformOrigin: 'center center',
                      transition: mediaScale > 1 ? 'none' : undefined,
                    }}
                  />
                </div>
              )}
              {mediaLightbox.urls.length > 1 && (
                <button
                  type="button"
                  aria-label={t('chat.nextMedia')}
                  onClick={() => {
                    setMediaLightbox((current) =>
                      current
                        ? { ...current, index: (current.index + 1) % current.urls.length }
                        : current,
                    );
                    setMediaScale(1);
                    setMediaPosition({ x: 0, y: 0 });
                  }}
                  className="absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[10px] border border-white/10 bg-black/60 text-white transition-colors motion-reduce:transition-none hover:bg-black/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:static sm:translate-y-0"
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
              <div className="absolute bottom-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-[10px] border border-white/10 bg-black/80 px-2 py-1 backdrop-blur-[2px] motion-reduce:backdrop-blur-none">
                <button
                  type="button"
                  aria-label={t('chat.zoomOut')}
                  onClick={() => setMediaScale((s) => Math.max(1, s - 0.5))}
                  className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[var(--nova-text-primary)] transition-colors motion-reduce:transition-none hover:bg-white/10 hover:text-[var(--nova-accent-color)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
                >
                  <ZoomOut className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label={t('chat.resetZoom')}
                  onClick={() => { setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
                  className="min-h-11 rounded-[8px] px-3 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
                >
                  100%
                </button>
                <button
                  type="button"
                  aria-label={t('chat.zoomIn')}
                  onClick={() => setMediaScale((s) => Math.min(4, s + 0.5))}
                  className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[var(--nova-text-primary)] transition-colors motion-reduce:transition-none hover:bg-white/10 hover:text-[var(--nova-accent-color)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
                >
                  <ZoomIn className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* Share & Save actions */}
            <div className="absolute bottom-16 right-4 z-20 flex items-center gap-2">
              <button
                type="button"
                aria-label={t('common.share')}
                onClick={async () => {
                  const url = mediaLightbox.urls[mediaLightbox.index];
                  if (navigator.share) {
                    await navigator.share({ title: t('common.media'), url });
                  } else {
                    await navigator.clipboard.writeText(url);
                    triggerPinnedToast(t('common.copied'));
                  }
                }}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/10 bg-black/80 text-[var(--nova-text-primary)] backdrop-blur-[2px] motion-reduce:backdrop-blur-none transition-colors motion-reduce:transition-none hover:bg-black hover:text-[var(--nova-accent-color)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <Share2 className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={t('chat.downloadMedia')}
                onClick={() => {
                  const url = mediaLightbox.urls[mediaLightbox.index];
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `media-${Date.now()}`;
                  a.rel = 'noopener';
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  triggerPinnedToast(t('chat.downloadStarted'));
                }}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-white/10 bg-black/80 text-[var(--nova-text-primary)] backdrop-blur-[2px] motion-reduce:backdrop-blur-none transition-colors motion-reduce:transition-none hover:bg-black hover:text-[var(--nova-accent-color)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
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
