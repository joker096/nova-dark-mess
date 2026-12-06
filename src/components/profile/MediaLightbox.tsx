import React, { useRef } from 'react';
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconX as X, IconShare2 as Share2, IconDownload as Download, IconPlayerPlay as Play, IconPlayerPause as Pause, IconVolume2 as Volume2, IconVolumeOff as VolumeX, IconSparkles as Sparkles, IconMessageCircle as MessageCircle } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { Typography, COMPOSER_BUTTON, TOUCH_TARGET } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { SharedMediaItem } from '../../types/messenger';

interface MediaLightboxProps {
  activeMediaItem: SharedMediaItem | null;
  filteredMedia: SharedMediaItem[];
  selectedMediaIndex: number | null;
  setSelectedMediaIndex: (index: number | null) => void;
  mediaScale: number;
  setMediaScale: (scale: number) => void;
  mediaPosition: { x: number; y: number };
  setMediaPosition: (position: { x: number; y: number }) => void;
  mediaTouchStartRef: React.RefObject<{ x: number; y: number; distance: number; scale: number } | null>;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onDownload: () => void;
  onShare: () => void;
  onOpenChat: () => void;
  isVideoPlaying: boolean;
  setIsVideoPlaying: (value: boolean) => void;
  isMuted: boolean;
  setIsMuted: (value: boolean) => void;
  toggleVideoPlayback: () => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  t: TFunction<'translation', undefined>;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({
  activeMediaItem,
  filteredMedia,
  selectedMediaIndex,
  setSelectedMediaIndex,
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
  onOpenChat,
  isVideoPlaying,
  setIsVideoPlaying,
  isMuted,
  setIsMuted,
  toggleVideoPlayback,
  videoRef,
  t,
}) => {
  if (!activeMediaItem) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isVideoMediaUrl = (url: string) => {
    return /\.(mp4|webm|mov|mkv|avi|flv|m4v)$/i.test(url);
  };

  return (
    <div
      data-testid="media-lightbox"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 text-[var(--nova-on-accent)] backdrop-blur-md"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
        {filteredMedia.length > 1 && (
          <button
            type="button"
            aria-label={t('a11y.previousMedia')}
            onClick={onPrevious}
            className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {isVideoMediaUrl(activeMediaItem.url) ? (
          <video
            ref={videoRef}
            src={activeMediaItem.url}
            poster={activeMediaItem.thumbnail}
            controls
            playsInline
            aria-label={`Media ${selectedMediaIndex !== null ? selectedMediaIndex + 1 : 1}`}
            className="max-h-[85vh] max-w-[85vw] rounded-xl bg-black"
          />
        ) : (
          <div
            className="relative"
            onWheel={(e) => {
              e.preventDefault();
              if (e.ctrlKey || e.metaKey) {
                setMediaScale(Math.max(0.5, Math.min(4, mediaScale - e.deltaY * 0.005)));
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
                setMediaPosition({ x: mediaPosition.x + dx, y: mediaPosition.y + dy });
                mediaTouchStartRef.current = { ...mediaTouchStartRef.current, x: touch.clientX, y: touch.clientY };
              }
            }}
            onTouchEnd={() => {
              mediaTouchStartRef.current = null;
            }}
          >
            <LazyMedia
              src={activeMediaItem.url}
              alt={`Media ${selectedMediaIndex !== null ? selectedMediaIndex + 1 : 1}`}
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
        {filteredMedia.length > 1 && (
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
      {filteredMedia.length > 1 && (
        <span className="absolute bottom-5 z-20 text-xs text-[var(--nova-text-secondary)]">
          {selectedMediaIndex !== null ? selectedMediaIndex + 1 : 1} / {filteredMedia.length}
        </span>
      )}

      {!isVideoMediaUrl(activeMediaItem.url) && mediaScale > 1 && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
          <button type="button" aria-label={t('a11y.zoomOut')} onClick={onZoomOut} className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
          </button>
          <button type="button" aria-label={t('a11y.resetZoom')} onClick={onResetZoom} className="px-2 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] rounded-full hover:bg-[var(--nova-overlay-strong)] cursor-pointer">100%</button>
          <button type="button" aria-label={t('a11y.zoomIn')} onClick={onZoomIn} className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
          </button>
        </div>
      )}

      <div className="absolute bottom-16 right-4 z-20 flex items-center gap-2">
        <button type="button" aria-label={t('common.share')} onClick={onShare} className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer">
          <Share2 className="h-5 w-5" />
        </button>
        <button type="button" aria-label="Save" onClick={onDownload} className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer">
          <Download className="h-5 w-5" />
        </button>
      </div>

      <button type="button" onClick={onClose} className="absolute right-4 top-4 z-20 rounded-full bg-black/50 p-2 text-[var(--nova-on-accent)] hover:bg-black/75 cursor-pointer" aria-label={t('common.close')}>
        <X className="h-5 w-5" />
      </button>
    </div>
  );
};