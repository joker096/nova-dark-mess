import React, { useState, useRef, useCallback, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  IconX as X,
  IconCheck as Check,
  IconSticker as StickerIcon,
  IconTrash as Trash,
  IconCopy as Copy,
  IconRotate as Rotate,
  IconResize as Resize,
  IconFlipHorizontal as FlipH,
  IconFlipVertical as FlipV,
  IconDownload as Download,
} from '@tabler/icons-react';
import { StickerData } from '../types/messenger';
import { StickerMedia } from './chat/StickerMedia';

export interface StickerLayerItem {
  id: string;
  sticker: StickerData;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  zIndex: number;
}

export interface StickerLayerHandle {
  addSticker: (sticker: StickerData) => void;
  removeSticker: (id: string) => void;
  clearStickers: () => void;
  getStickerLayers: () => StickerLayerItem[];
  setStickerLayers: (layers: StickerLayerItem[]) => void;
}

export interface StickerLayerProps {
  backgroundImage?: string;
  backgroundVideo?: string;
  stickers?: StickerLayerItem[];
  onStickersChange?: (stickers: StickerLayerItem[]) => void;
  readOnly?: boolean;
  maxStickers?: number;
  aspectRatio?: number;
}

const DRAG_THRESHOLD = 5;

export const StickerLayer = forwardRef<StickerLayerHandle, StickerLayerProps>(
  ({
    backgroundImage,
    backgroundVideo,
    stickers: initialStickers = [],
    onStickersChange,
    readOnly = false,
    maxStickers = 10,
    aspectRatio = 1,
  }, ref) => {
    const { t } = useLanguage();
    const [stickers, setStickers] = useState<StickerLayerItem[]>(initialStickers);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [resizingId, setResizingId] = useState<string | null>(null);
    const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
    const [startTransform, setStartTransform] = useState<{ x: number; y: number; scale: number; rotation: number } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const zIndexCounter = useRef(100);

    useEffect(() => {
      setStickers(initialStickers);
    }, [initialStickers]);

    useEffect(() => {
      onStickersChange?.(stickers);
    }, [stickers, onStickersChange]);

    const addSticker = useCallback((sticker: StickerData) => {
      if (stickers.length >= maxStickers) return;
      const newLayer: StickerLayerItem = {
        id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sticker,
        x: 50,
        y: 50,
        scale: 1,
        rotation: 0,
        flipH: false,
        flipV: false,
        zIndex: zIndexCounter.current++,
      };
      setStickers((prev) => [...prev, newLayer]);
      setSelectedId(newLayer.id);
    }, [stickers.length, maxStickers]);

    const removeSticker = useCallback((id: string) => {
      setStickers((prev) => prev.filter((s) => s.id !== id));
      if (selectedId === id) setSelectedId(null);
    }, [selectedId]);

    const clearStickers = useCallback(() => {
      setStickers([]);
      setSelectedId(null);
    }, []);

    const getStickerLayers = useCallback(() => stickers, [stickers]);

    const setStickerLayers = useCallback((layers: StickerLayerItem[]) => {
      setStickers(layers);
      zIndexCounter.current = Math.max(...layers.map((l) => l.zIndex), 100) + 1;
    }, []);

    useImperativeHandle(ref, () => ({
      addSticker,
      removeSticker,
      clearStickers,
      getStickerLayers,
      setStickerLayers,
    }), [addSticker, removeSticker, clearStickers, getStickerLayers, setStickerLayers]);

    const getContainerRect = useCallback(() => {
      return containerRef.current?.getBoundingClientRect();
    }, []);

    const handlePointerDown = useCallback((e: PointerEvent, layer: StickerLayerItem) => {
      if (readOnly) return;
      e.stopPropagation();
      setSelectedId(layer.id);
      setDraggingId(layer.id);
      setDragStart({ x: e.clientX, y: e.clientY });
      setStartTransform({ x: layer.x, y: layer.y, scale: layer.scale, rotation: layer.rotation });
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }, [readOnly]);

    const handleResizeDown = useCallback((e: PointerEvent, layer: StickerLayerItem) => {
      if (readOnly) return;
      e.stopPropagation();
      e.preventDefault();
      setSelectedId(layer.id);
      setResizingId(layer.id);
      setDragStart({ x: e.clientX, y: e.clientY });
      setStartTransform({ x: layer.x, y: layer.y, scale: layer.scale, rotation: layer.rotation });
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }, [readOnly]);

    const handlePointerMove = useCallback((e: PointerEvent) => {
      if (!dragStart) return;
      const rect = getContainerRect();
      if (!rect) return;

      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;

      if (draggingId && startTransform) {
        setStickers((prev) =>
          prev.map((layer) => {
            if (layer.id !== draggingId) return layer;
            const newX = Math.max(0, Math.min(100, startTransform.x + (deltaX / rect.width) * 100));
            const newY = Math.max(0, Math.min(100, startTransform.y + (deltaY / rect.height) * 100));
            return { ...layer, x: newX, y: newY, zIndex: zIndexCounter.current++ };
          })
        );
      } else if (resizingId && startTransform) {
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const scaleChange = distance / 100;
        const angle = Math.atan2(deltaY, deltaX);
        const rotationChange = angle - startTransform.rotation;

        setStickers((prev) =>
          prev.map((layer) => {
            if (layer.id !== resizingId) return layer;
            return {
              ...layer,
              scale: Math.max(0.1, Math.min(3, startTransform.scale + scaleChange)),
              rotation: startTransform.rotation + rotationChange,
              zIndex: zIndexCounter.current++,
            };
          })
        );
      }
    }, [dragStart, draggingId, resizingId, startTransform, getContainerRect]);

    const handlePointerUp = useCallback(() => {
      setDraggingId(null);
      setResizingId(null);
      setDragStart(null);
      setStartTransform(null);
    }, []);

    useEffect(() => {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
      };
    }, [handlePointerMove, handlePointerUp]);

    const selectedLayer = stickers.find((s) => s.id === selectedId);

    const containerStyle: React.CSSProperties = {
      position: 'relative',
      width: '100%',
      aspectRatio: `${aspectRatio}`,
      backgroundColor: '#1a1b24',
      borderRadius: '12px',
      overflow: 'hidden',
    };

    return (
      <div ref={containerRef} className="relative" style={containerStyle}>
        {backgroundImage && (
          <img
            src={backgroundImage}
            alt=""
            className="w-full h-full object-cover"
            style={{ pointerEvents: 'none' }}
          />
        )}
        {backgroundVideo && (
          <video
            src={backgroundVideo}
            autoPlay
            muted
            playsInline
            loop
            className="w-full h-full object-cover"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {stickers.map((layer) => (
          <StickerLayerItemComponent
            key={layer.id}
            layer={layer}
            isSelected={layer.id === selectedId}
            isDragging={layer.id === draggingId}
            isResizing={layer.id === resizingId}
            readOnly={readOnly}
            onPointerDown={handlePointerDown}
            onResizeDown={handleResizeDown}
            onRemove={removeSticker}
            onDuplicate={() => {
              const duplicated: StickerLayerItem = {
                ...layer,
                id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                x: Math.min(90, layer.x + 5),
                y: Math.min(90, layer.y + 5),
                zIndex: zIndexCounter.current++,
              };
              setStickers((prev) => [...prev, duplicated]);
              setSelectedId(duplicated.id);
            }}
            onFlipH={() => setStickers((prev) => prev.map((l) => l.id === layer.id ? { ...l, flipH: !l.flipH, zIndex: zIndexCounter.current++ } : l))}
            onFlipV={() => setStickers((prev) => prev.map((l) => l.id === layer.id ? { ...l, flipV: !l.flipV, zIndex: zIndexCounter.current++ } : l))}
            onRotate={() => setStickers((prev) => prev.map((l) => l.id === layer.id ? { ...l, rotation: (l.rotation + 90) % 360, zIndex: zIndexCounter.current++ } : l))}
          />
        ))}

        {!readOnly && (
          <AddStickerButton onClick={() => {}} />
        )}
      </div>
    );
  }
);

interface StickerLayerItemComponentProps {
  layer: StickerLayerItem;
  isSelected: boolean;
  isDragging: boolean;
  isResizing: boolean;
  readOnly: boolean;
  onPointerDown: (e: PointerEvent, layer: StickerLayerItem) => void;
  onResizeDown: (e: PointerEvent, layer: StickerLayerItem) => void;
  onRemove: (id: string) => void;
  onDuplicate: () => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onRotate: () => void;
}

const StickerLayerItemComponent: React.FC<StickerLayerItemComponentProps> = ({
  layer,
  isSelected,
  isDragging,
  isResizing,
  readOnly,
  onPointerDown,
  onResizeDown,
  onRemove,
  onDuplicate,
  onFlipH,
  onFlipV,
  onRotate,
}) => {
  const { t } = useLanguage();

  const transformStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    transform: `translate(-50%, -50%) scale(${layer.scale}) rotate(${layer.rotation}deg) ${layer.flipH ? 'scaleX(-1)' : ''} ${layer.flipV ? 'scaleY(-1)' : ''}`,
    transformOrigin: 'center center',
    zIndex: layer.zIndex,
    pointerEvents: readOnly ? 'none' : 'auto',
    userSelect: 'none',
    touchAction: 'none',
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isSelected || readOnly) return;
    const step = e.shiftKey ? 10 : 1;
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        onRemove(layer.id);
        break;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        onRemove(layer.id);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        break;
      case 'ArrowRight':
        e.preventDefault();
        break;
    }
  };

  return (
    <div
      style={transformStyle}
      onPointerDown={(e) => onPointerDown(e.nativeEvent, layer)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`${layer.sticker.name} sticker`}
      className={`transition-transform duration-75 ${isDragging ? 'scale-110' : ''} ${isResizing ? 'scale-110' : ''}`}
    >
      <StickerMedia
        sticker={layer.sticker}
        className={`w-[${Math.max(64, 128 * layer.scale)}px] h-[${Math.max(64, 128 * layer.scale)}px]`}
      />

      {isSelected && !readOnly && (
        <div className="absolute -top-2 -right-2 flex items-center gap-1 pointer-events-auto">
          <button
            type="button"
            onClick={onDuplicate}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-7 h-7 rounded-full bg-white/90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg hover:scale-110 transition"
            title={t('stickerLayer.duplicate')}
            aria-label={t('stickerLayer.duplicate')}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRotate}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-7 h-7 rounded-full bg-white/90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg hover:scale-110 transition"
            title={t('stickerLayer.rotate')}
            aria-label={t('stickerLayer.rotate')}
          >
            <Rotate className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFlipH}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-7 h-7 rounded-full bg-white/90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg hover:scale-110 transition"
            title={t('stickerLayer.flipH')}
            aria-label={t('stickerLayer.flipH')}
          >
            <FlipH className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFlipV}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-7 h-7 rounded-full bg-white/90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg hover:scale-110 transition"
            title={t('stickerLayer.flipV')}
            aria-label={t('stickerLayer.flipV')}
          >
            <FlipV className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(layer.id)}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-7 h-7 rounded-full bg-red-500/90 text-white flex items-center justify-center shadow-lg hover:scale-110 transition"
            title={t('stickerLayer.remove')}
            aria-label={t('stickerLayer.remove')}
          >
            <Trash className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isSelected && !readOnly && (
        <div
          className="absolute -bottom-3 -right-3 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center cursor-se-resize pointer-events-auto"
          onPointerDown={(e) => onResizeDown(e.nativeEvent, layer)}
          title={t('stickerLayer.resize')}
          aria-label={t('stickerLayer.resize')}
        >
          <Resize className="w-5 h-5 text-white" />
        </div>
      )}
    </div>
  );
};

const AddStickerButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute bottom-4 right-4 w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/90 backdrop-blur-sm flex items-center justify-center text-white shadow-lg hover:scale-105 transition cursor-pointer"
      title={t('stickerLayer.addSticker')}
      aria-label={t('stickerLayer.addSticker')}
    >
      <StickerIcon className="w-5 h-5" />
    </button>
  );
};

StickerLayer.displayName = 'StickerLayer';

export default StickerLayer;