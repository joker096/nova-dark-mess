import React, { useRef, useCallback, useEffect, useState } from 'react';
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconX as X, IconZoomIn as ZoomIn, IconZoomOut as ZoomOut, IconMaximize as Maximize, IconShare2 as Share2, IconDownload as Download, IconMessageShare as MessageSquare, IconCheck as Check, IconPlayerPlay as Play } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';
import type { SharedMediaItem } from '../../types/messenger';

interface MediaLightboxProps {
  activeLightboxItem: SharedMediaItem | null;
  filteredMedia: SharedMediaItem[];
  lightboxIndex: number | null;
  setLightboxIndex: (index: number | null) => void;
  zoom: { scale: number; x: number; y: number; velocityX: number; velocityY: number };
  setZoom: React.Dispatch<React.SetStateAction<{ scale: number; x: number; y: number; velocityX: number; velocityY: number }>>;
  dragging: boolean;
  setDragging: (value: boolean) => void;
  dragStart: React.RefObject<{ x: number; y: number }>;
  dragPos: React.RefObject<{ x: number; y: number }>;
  animationFrameRef: React.RefObject<number | undefined>;
  lastTouchDistance: React.RefObject<number>;
  lastTouchCenter: React.RefObject<{ x: number; y: number }>;
  isPinching: React.RefObject<{ scale: number; distance: number } | false>;
  videoPlayerRef: React.RefObject<any>;
  applyMomentum: () => void;
  clampScale: (value: number) => number;
  clampPosition: (scale: number, x: number, y: number) => { x: number; y: number };
  setZoomScale: (value: number) => void;
  handleZoomWheel: (e: WheelEvent) => void;
  handleZoomDblClick: () => void;
  handleZoomPointerDown: (e: React.PointerEvent) => void;
  handleZoomPointerMove: (e: React.PointerEvent) => void;
  handleZoomPointerUp: () => void;
  handleTouchStartInternal: (e: TouchEvent) => void;
  handleTouchMoveInternal: (e: TouchEvent) => void;
  handleTouchEndInternal: (e: TouchEvent) => void;
  handlePrev: () => void;
  handleNext: () => void;
  onClose: () => void;
  onSavePhoto: () => void;
  onShare: () => void;
  onJumpToChat: (messageId: string) => void;
  onToggleSelection: (id: string) => void;
  selectionMode: boolean;
  setSelectionMode: (value: boolean) => void;
  t: (key: string) => string;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({
  activeLightboxItem,
  filteredMedia,
  lightboxIndex,
  setLightboxIndex,
  zoom,
  setZoom,
  dragging,
  setDragging,
  dragStart,
  dragPos,
  animationFrameRef,
  lastTouchDistance,
  lastTouchCenter,
  isPinching,
  videoPlayerRef,
  applyMomentum,
  clampScale,
  clampPosition,
  setZoomScale,
  handleZoomWheel,
  handleZoomDblClick,
  handleZoomPointerDown,
  handleZoomPointerMove,
  handleZoomPointerUp,
  handleTouchStartInternal,
  handleTouchMoveInternal,
  handleTouchEndInternal,
  handlePrev,
  handleNext,
  onClose,
  onSavePhoto,
  onShare,
  onJumpToChat,
  onToggleSelection,
  selectionMode,
  setSelectionMode,
  t,
}) => {
  if (!activeLightboxItem) return null;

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
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between animate-in fade-in duration-200 select-none"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
        {filteredMedia.length > 1 && (
          <button
            type="button"
            aria-label="Previous media"
            onClick={handlePrev}
            className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {isVideoMediaUrl(activeLightboxItem.url) ? (
          <video
            src={activeLightboxItem.url}
            poster={activeLightboxItem.thumbnail}
            controls
            playsInline
            aria-label={`Media ${lightboxIndex !== null ? lightboxIndex + 1 : 1}`}
            className="max-h-[85vh] max-w-[85vw] rounded-xl bg-black"
          />
        ) : (
          <div
            className="relative"
            onWheel={(e) => {
              e.preventDefault();
              if (e.ctrlKey || e.metaKey) {
                setZoom((s) => ({ ...s, scale: Math.max(0.5, Math.min(4, s.scale - e.deltaY * 0.005)) }));
              }
            }}
            onTouchStart={(e) => {
              const touches = e.touches;
              if (touches.length === 2) {
                const touch1 = touches[0];
                const touch2 = touches[1];
                if (!touch1 || !touch2) return;
                const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                lastTouchDistance.current = distance;
                lastTouchCenter.current = { x: (touch1.clientX + touch2.clientX) / 2, y: (touch1.clientY + touch2.clientY) / 2 };
                isPinching.current = { scale: zoom.scale, distance };
              } else if (touches.length === 1 && zoom.scale > 1) {
                const touch = touches[0];
                if (!touch) return;
                dragStart.current = { x: touch.clientX - dragPos.current.x, y: touch.clientY - dragPos.current.y };
                dragging = true;
              }
            }}
            onTouchMove={(e) => {
              if (!isPinching.current) return;
              const touches = e.touches;
              if (touches.length === 2) {
                const touch1 = touches[0];
                const touch2 = touches[1];
                if (!touch1 || !touch2) return;
                const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                const newScale = Math.max(0.5, Math.min(4, isPinching.current.scale * (distance / isPinching.current.distance)));
                setZoom((prev) => ({ ...prev, scale: newScale }));
              } else if (touches.length === 1 && zoom.scale > 1) {
                const touch = touches[0];
                if (!touch || !dragStart.current) return;
                dragPos.current = { x: touch.clientX - dragStart.current.x, y: touch.clientY - dragStart.current.y };
                const clamped = clampPosition(zoom.scale, dragPos.current.x, dragPos.current.y);
                dragPos.current = clamped;
                setZoom((prev) => ({ ...prev, x: clamped.x, y: clamped.y }));
              }
            }}
            onTouchEnd={(e) => {
              if (e.touches.length === 0) {
                dragging = false;
                isPinching.current = false;
              }
            }}
            onDoubleClick={handleZoomDblClick}
            onPointerDown={handleZoomPointerDown}
            onPointerMove={handleZoomPointerMove}
            onPointerUp={handleZoomPointerUp}
            onPointerLeave={handleZoomPointerUp}
          >
            <LazyMedia
              src={activeLightboxItem.url}
              alt=""
              eager
              className={`max-h-[85vh] max-w-[85vw] transition-transform duration-200 transform ${zoom.scale > 1 ? 'cursor-grabbing' : 'cursor-zoom-in'}`}
              style={{
                transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
                transformOrigin: 'center center',
                transition: zoom.scale > 1 ? 'none' : 'transform 0.2s ease-out',
              }}
            />
          </div>
        )}
        {filteredMedia.length > 1 && (
          <button
            type="button"
            aria-label="Next media"
            onClick={handleNext}
            className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-4 p-4 bg-black/50 backdrop-blur-sm border-t border-white/10">
        <div className="flex items-center gap-2">
          {filteredMedia.length > 1 && (
            <Typography.Caption className="text-white/70">
              {lightboxIndex !== null ? `${lightboxIndex + 1} / ${filteredMedia.length}` : ''}
            </Typography.Caption>
          )}
        </div>
        <div className="flex items-center gap-2">
          {selectionMode && activeLightboxItem && (
            <button
              type="button"
              onClick={() => onToggleSelection(activeLightboxItem.id)}
              className="p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer"
              aria-label="Toggle selection"
            >
              <Check className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onSavePhoto}
            className="p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer"
            aria-label={t('common.save')}
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onShare}
            className="p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer"
            aria-label={t('common.share')}
          >
            <Share2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onJumpToChat(activeLightboxItem?.messageId || '')}
            className="p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer"
            aria-label="Jump to chat"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer ml-2"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {filteredMedia.length > 1 && (
        <div className="relative z-10 px-4 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {filteredMedia.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                  lightboxIndex === idx
                    ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/50'
                    : 'border-transparent hover:border-white/30'
                }`}
                aria-label={`Go to media ${idx + 1}`}
              >
                <LazyMedia
                  src={item.thumbnail || item.url}
                  alt=""
                  eager
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaLightbox;