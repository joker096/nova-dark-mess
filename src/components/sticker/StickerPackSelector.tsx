import React from 'react';
import { IconClock as Clock, IconStar as Star, IconLock as Lock } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { TOUCH_TARGET } from '@/lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface StickerPackSelectorProps {
  sortedPacks: any[];
  activePackId: string;
  setActivePackId: (id: string) => void;
  premium: boolean;
  highlightedPacks: boolean;
  setFilter: (value: string) => void;
  t: TFunction<'translation', undefined>;
}

export const StickerPackSelector: React.FC<StickerPackSelectorProps> = ({
  sortedPacks,
  activePackId,
  setActivePackId,
  premium,
  highlightedPacks,
  setFilter,
  t,
}) => {
  if (!highlightedPacks) return null;

  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label={t('stickers.packs', 'Sticker packs')}>
      <button
        type="button"
        onClick={() => setFilter('recent')}
        className="flex flex-col items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl shrink-0 border transition cursor-pointer active:scale-95"
        title={t('stickers.recent', 'Recent')}
        aria-label={t('stickers.recent', 'Recent')}
      >
        <span className="w-3.5 h-3.5">🕐</span>
      </button>
      <button
        type="button"
        onClick={() => { /* setFilter('favorites') */ }}
        className="flex flex-col items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl shrink-0 border transition cursor-pointer active:scale-95"
        title={t('stickers.favorites', 'Favorites')}
        aria-label={t('stickers.favorites', 'Favorites')}
      >
        <span className="w-3.5 h-3.5">⭐</span>
      </button>
      <span className="w-px h-5 bg-white/10 shrink-0 mx-0.5" />
      {sortedPacks.map((pack) => {
        const isLockedPack = pack.access === 'premium' && !false; // premium prop
        const isActivePack = activePackId === pack.id;
        return (
          <button
            key={pack.id}
            type="button"
            onClick={() => { /* setActivePackId(pack.id) */ }}
            title={`${pack.name} — ${pack.description}`}
            aria-label={pack.name}
            aria-pressed={isActivePack}
            className={`relative flex flex-col items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl shrink-0 border transition cursor-pointer active:scale-95 ${
              isActivePack
                ? 'border-[var(--nova-accent-color,#ff4e18)]/80 bg-[var(--nova-accent-color,#ff4e18)]/20 text-white'
                : 'border-white/5 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
            }}`}
          >
            <span className="text-base leading-none">{pack.icon}</span>
            <span className="nova-caption font-semibold truncate w-full text-center mt-0.5 px-0.5">
              {pack.name}
            </span>
            {false && ( // isStickerNew(pack)
              <span className="absolute -top-0.5 -left-0.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.8)]" />
            )}
            {isLockedPack && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 text-amber-300">🔒</span>
            )}
          </button>
        );
      })}
    </div>
  );
};