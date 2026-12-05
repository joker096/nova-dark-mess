import React, { useRef, useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, Maximize, Share2, Download, MessageSquare, Check, Play } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import { Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { VideoPlayer } from '../../VideoPlayer';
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
  zoomScale: number;
  dragStart: React.RefObject<{ x: number; y: number }>;
  dragPos: React.RefObject<{ x: number; y: number }>;
  animationFrameRef: React.RefObject<number | undefined>;
  lastTouchDistance: React.RefObject<number>;
  lastTouchCenter: React.RefObject<{ x: number; y: number }>;
  isPinching: React.RefObject<boolean>;
  dragStartRef: React.RefObject<{ x: number; y: number }>;
  dragPosRef: React.RefObject<{ x: number; y: number }>;
  animFrameRef: React.RefObject<number | undefined>;
  touchDistRef: React.RefObject<number>;
  touchCenterRef: React.RefObject<{ x: number; y: number }>;
  isPinchingRef: React.RefObject<boolean>;
  onClose: () => void;
  onSavePhoto: () => void;
  onShare: () => void;
  onJumpToChat: () => void;
  onToggleSelection: (id: string) => void;
  selectionMode: boolean;
  setSelectionMode: (value: boolean) => void;
  activeLightboxItem: any;
  filteredMedia: any[];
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
  isPinching: React.RefObject<boolean>;
  imgRef: React.RefObject<HTMLImageElement>;
  containerLightboxRef: React.RefObject<HTMLDivElement>;
  animationFrameRef: React.RefObject<number | undefined>;
  lastTouchDistance: React.RefObject<number>;
  lastTouchCenter: React.RefObject<{ x: number; y: number }>;
  isPinching: React.RefObject<boolean>;
  videoPlayerRef: React.RefObject<any>;
  applyMomentum: () => void;
  clampScale: (value: number) => number;
  clampPosition: (scale: number, x: number, y: number) => { x: number; y: number };
  setZoom: React.Dispatch<React.SetStateAction<{ scale: number; x: number; y: number; velocityX: number; velocityY: number }>>;
  setZoomScale: (value: number) => void;
  setDragging: (value: boolean) => void;
  applyMomentum: () => void;
  clampScale: (value: number) => number;
  clampPosition: (scale: number, x: number, y: number) => { x: number; y: number };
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
  handleZoomDblClick: () => void;
  handleZoomPointerDown: (e: React.PointerEvent) => void;
  handleZoomPointerMove: (e: React.PointerEvent) => void;
  handleZoomPointerUp: () => void;
  handleTouchStartInternal: (e: TouchEvent) => void;
  handleTouchMoveInternal: (e: TouchEvent) => void;
  handleTouchEndInternal: (e: TouchEvent) => void;
  handleZoomDblClick: () => void;
  handleZoomPointerDown: (e: React.PointerEvent) => void;
  handleZoomPointerMove: (e: React.PointerEvent) => void;
  handleZoomPointerUp: () => void;
  handleTouchStartInternal: (e: TouchEvent) => void;
  handleTouchMoveInternal: (e: TouchEvent) => void;
  handleTouchEndInternal: (e: TouchEvent) => void;
  onClose: () => void;
  onSavePhoto: () => void;
  onShare: () => void;
  onJumpToChat: () => void;
  onToggleSelection: (id: string) => void;
  selectionMode: boolean;
  setSelectionMode: (value: boolean) => void;
  activeLightboxItem: any;
  filteredMedia: any[];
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
  isPinching: React.RefObject<boolean>;
  videoPlayerRef: React.RefObject<any>;
  applyMomentum: () => void;
  clampScale: (value: number) => number;
  clampPosition: (scale: number, x: number, y: number) => { x: number; y: number };
  setZoom: React.Dispatch<React.SetStateAction<{ scale: number; x: number; y: number; velocityX: number; velocityY: number }>>;
  setZoomScale: (value: number) => void;
  setDragging: (value: boolean) => void;
  applyMomentum: () => void;
  clampScale: (value: number) => number;
  clampPosition: (scale: number, x: number, y: number) => { x: number; y: number };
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
  handleZoomDblClick: () => void;
  handleZoomPointerDown: (e: React.PointerEvent) => void;
  handleZoomPointerMove: (e: React.PointerEvent) => void;
  handleZoomPointerUp: () => void;
  handleTouchStartInternal: (e: TouchEvent) => void;
  handleTouchMoveInternal: (e: TouchEvent) => void;
  handleTouchEndInternal: (e: TouchEvent) => void;
  onClose: () => void;
  onSavePhoto: () => void;
  onShare: () => void;
  onJumpToChat: () => void;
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
  onClose,
  onSavePhoto,
  onShare,
  onJumpToChat,
  onToggleSelection,
  selectionMode,
  setSelectionMode,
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
  setZoom,
  setZoomScale,
  setDragging,
  applyMomentum,
  clampScale,
  clampPosition,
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
  handleZoomDblClick,
  handleZoomPointerDown,
  handleZoomPointerMove,
  handleZoomPointerUp,
  handleTouchStartInternal,
  handleTouchMoveInternal,
  handleTouchEndInternal,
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
            <span className="w-5 h-5">←</span>
          </button>
        )}
        {isVideoMediaUrl(activeLightboxItem.url) ? (
          <video
            src={activeLightboxItem.url}
            poster={activeLightboxItem.thumbnail}
            controls
            playsInline
            aria-label={`Media ${lightboxIndex + 1}`}
            className="max-h-[85vh] max-w-[85vw] rounded-xl bg-black"
          />
        ) : (
          <div
            className="relative"
            onWheel={(e) => {
              e.preventDefault();
              if (e.ctrlKey || e.metaKey) {
                setZoom((s) => Math.max(0.5, Math.min(4, s - e.deltaY * 0.005)));
              }
            }}
            onTouchStart={(e) => {
              const touches = e.touches;
              if (touches.length === 2) {
                const touch1 = touches[0];
                const touch2 = touches[1];
                if (!touch1 || !touch2) return;
                const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                // touch refs would be set here
              } else if (touches.length === 1 && zoom.scale > 1) {
                const touch = touches[0];
                if (!touch) return;
                // touch refs would be set here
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
                if (!touch) return;
                const dx = touch.clientX - isPinching.current.x;
                const dy = touch.clientY - isPinching.current.y;
                setZoom((prev) => {
                  const clamped = clampPosition(prev.scale, prev.x + dx, prev.y + dy);
                  return { ...prev, x: clamped.x, y: clamped.y };
                });
                isPinching.current.x = touch.clientX;
                isPinching.current.y = touch.clientY;
              }
            }}
            onTouchEnd={() => {
              isPinching.current = false;
            }}
          >
            <LazyMedia
              src={activeLightboxItem.url}
              alt={`Media ${lightboxIndex + 1}`}
              eager
              className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain shadow-2xl"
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
            <span className="w-5 h-5">→</span>
          </button>
        )}
      </div>
      {filteredMedia.length > 1 && (
        <span className="absolute bottom-5 z-20 text-xs text-[var(--nova-text-secondary)]">
          {lightboxIndex + 1} / {filteredMedia.length}
        </span>
      )}

      {!isVideoMediaUrl(activeLightboxItem.url) && zoom.scale > 1 && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
          <button type="button" aria-label="Zoom out" onClick={() => {}} className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer">
            <span className="h-5 w-5">🔍</span>
          </button>
          <button type="button" aria-label="Reset zoom" onClick={() => {}} className="px-2 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] rounded-full hover:bg-[var(--nova-overlay-strong)] cursor-pointer">
            100%
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => {}} className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer">
            <span className="h-5 w-5">🔍</span>
          </button>
        </div>
      )}

      <div className="absolute bottom-16 right-4 z-20 flex items-center gap-2">
        <button type="button" aria-label="Share" onClick={() => {}} className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer">
          <span className="h-5 w-5">📤</span>
        </button>
        <button type="button" aria-label="Save" onClick={() => {}} className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer">
          <span className="h-5 w-5">⬇️</span>
        </button>
      </div>

      <button type="button" onClick={onClose} className="absolute right-4 top-4 z-20 rounded-full bg-black/50 p-2 text-[var(--nova-on-accent)] hover:bg-black/75 cursor-pointer" aria-label="Close">
        <span className="h-5 w-5">✕</span>
      </button>
    </div>
  );
};

export default MediaLightbox;