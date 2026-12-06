import React from 'react';
import { IconX as X, IconSearch as Search, IconPhoto as Photo, IconMovie as Movie, IconMaximize as Maximize, IconZoomIn as ZoomIn, IconZoomOut as ZoomOut, IconShare2 as Share2, IconDownload as Download, IconCheck as Check, IconMessageShare as MessageSquare } from '@tabler/icons-react';
import { Typography, COMPOSER_BUTTON } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { SharedMediaItem } from '../../types/messenger';

interface MediaToolbarProps {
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
  t: TFunction<'translation', undefined>;
}

export const MediaToolbar: React.FC<MediaToolbarProps> = ({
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
    <div className="flex items-center justify-between p-2 bg-black/50 backdrop-blur-sm border-t border-white/10">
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
  );
};

export default MediaToolbar;