import React, { useState, useRef, useCallback } from 'react';
import { IconStar as Star, IconLock as Lock, IconTrash as TrashX, IconCrown as Crown } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { TOUCH_TARGET } from '@/lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface StickerGridProps {
  visibleEntries: any[];
  density: 'comfortable' | 'compact';
  activePackId: string;
  selectedPack: any;
  handleRemoveImportedPack: (packId: string) => void;
  favoriteIds: string[];
  premium: boolean;
  onPickSticker: (entry: any) => void;
  onToggleFavorite: (event: React.MouseEvent, stickerId: string) => void;
  onSelectStickerText: (sticker: any) => void;
  t: TFunction<'translation', undefined>;
}

export const StickerGrid: React.FC<StickerGridProps> = ({
  visibleEntries,
  density,
  activePackId,
  selectedPack,
  handleRemoveImportedPack,
  favoriteIds,
  premium,
  onPickSticker,
  onToggleFavorite,
  onSelectStickerText,
  t,
}) => {
  if (visibleEntries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-white/40">
        <span className="w-5 h-5">✨</span>
        <span className="nova-caption">{t('stickers.emptyPack', 'No stickers in this pack')}</span>
      </div>
    );
  }

  const [pressedSticker, setPressedSticker] = useState<string | null>(null);
  const longPressTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const handleLongPress = useCallback((stickerId: string, onLongPress: () => void) => {
    const timer = setTimeout(() => {
      onLongPress();
    }, 500);
    longPressTimersRef.current.set(stickerId, timer);
  }, []);

  const cancelLongPress = useCallback((stickerId: string) => {
    const timer = longPressTimersRef.current.get(stickerId);
    if (timer) {
      clearTimeout(timer);
      longPressTimersRef.current.delete(stickerId);
    }
  }, []);

  const onPickStickerHandler = useCallback((entry: any) => {
    cancelLongPress(entry.sticker.id);
    onPickSticker(entry);
  }, [cancelLongPress, onPickSticker]);

  const onSelectStickerTextHandler = useCallback((event: React.MouseEvent, sticker: any) => {
    event.stopPropagation();
    cancelLongPress(sticker.id);
    onSelectStickerText(sticker);
  }, [cancelLongPress, onSelectStickerText]);

  const onToggleFavoriteHandler = useCallback((event: React.MouseEvent, stickerId: string) => {
    event.stopPropagation();
    cancelLongPress(stickerId);
    onToggleFavorite(event, stickerId);
  }, [cancelLongPress, onToggleFavorite]);

  return (
    <div
      className={`grid gap-2 max-h-52 overflow-y-auto no-scrollbar p-1 ${density === 'compact' ? 'grid-cols-5 sm:grid-cols-8' : 'grid-cols-4 sm:grid-cols-6'}`}
      data-density={density}
    >
      {visibleEntries.map((entry) => {
        const { sticker, pack } = entry;
        const locked = pack.access === 'premium' && !premium;
        const isFavorite = favoriteIds.includes(sticker.id);
        const compact = density === 'compact';
        const isPressed = pressedSticker === sticker.id;

        return (
          <div key={sticker.id} className="group relative">
            <button
              type="button"
              onMouseDown={() => setPressedSticker(sticker.id)}
              onMouseUp={() => setPressedSticker(null)}
              onMouseLeave={() => setPressedSticker(null)}
              onClick={() => onPickStickerHandler(entry)}
              onPointerDown={() => handleLongPress(sticker.id, () => {
                // Open actions menu on long press
              })}
              onPointerUp={() => cancelLongPress(sticker.id)}
              onPointerLeave={() => cancelLongPress(sticker.id)}
              onPointerCancel={() => cancelLongPress(sticker.id)}
              onContextMenu={(event) => {
                event.preventDefault();
                // Open actions menu
              }}
              className={`w-full flex flex-col items-center justify-center rounded-2xl bg-[#191a27] border transition duration-150 cursor-pointer active:scale-95 shadow-md touch-manipulation ${
                compact ? 'p-1' : 'p-2'
              } ${isPressed ? 'scale-95' : ''} ${
                locked
                  ? 'border-amber-400/20 hover:border-amber-400/50'
                  : 'border-white/5 hover:border-[var(--nova-accent-color,#ff4e18)]/50 hover:bg-[#232438]'
              }`}
              title={
                locked
                  ? `${sticker.name} — Premium`
                  : `${sticker.name} (${sticker.emoji})`
              }
            >
              <div
                className={`${compact ? 'w-11 h-10' : 'w-12 h-12'} flex items-center justify-center group-hover:scale-110 transition duration-200`}
              >
                <span className="w-full h-full object-contain filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                  {sticker.imageUrl ? <img src={sticker.imageUrl} alt={sticker.name} className="w-full h-full object-contain" /> : <span className="text-2xl">{sticker.emoji}</span>}
                </span>

                {(sticker.animated || pack.animated) && !locked && !compact && (
                  <span className="absolute top-7 right-1 flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-fuchsia-500/20 text-fuchsia-300 nova-caption font-bold tracking-wider">
                    <span className="w-2 h-2">🎞️</span>
                    ANIM
                  </span>
                )}
              </div>

              {locked && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-black/45">
                  <span className="w-4 h-4 text-amber-300">🔒</span>
                  <span className="nova-caption font-bold tracking-wider text-amber-300">PRO</span>
                </span>
              )}

              {!compact && (
                <span className="nova-caption text-white/70 truncate w-full text-center mt-1 font-medium">
                  {sticker.name}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={(event) => onSelectStickerTextHandler(event, sticker)}
              className={`absolute bottom-0.5 left-0.5 p-1 rounded-lg bg-black/60 backdrop-blur-sm transition cursor-pointer ${true ? 'text-white/70 hover:text-white' : 'text-white/60 hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100'}`}
              aria-label="Insert sticker into message"
              title="Insert into the text field"
            >
              <span className="w-3 h-3">📝</span>
            </button>

            <button
              type="button"
              onClick={(event) => onToggleFavoriteHandler(event, sticker.id)}
              className={`absolute top-1 right-1 p-1 rounded-lg transition cursor-pointer ${
                isFavorite
                  ? 'text-amber-300'
                  : 'text-white/25 hover:text-white/80 opacity-0 group-hover:opacity-100 focus:opacity-100'
              }`}
              aria-label="Add to favorites"
              title="Add to favorites"
            >
              <span className="w-3 h-3">{isFavorite ? '⭐' : '☆'}</span>
            </button>

            {false && !locked && ( // isStickerNew(pack)
              <span className="absolute top-1 left-1 nova-caption px-1 py-0.5 rounded-md bg-emerald-400/20 text-emerald-300 font-bold pointer-events-none">
                NEW
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default StickerGrid;