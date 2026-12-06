import React from 'react';
import { IconClock as Clock, IconStar as Star, IconCrown as Crown } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface StickerFilterChipsProps {
  filter: string;
  setFilter: (value: string) => void;
  favoriteIds: string[];
  categories: string[];
  CATEGORY_PREFIX: string;
  t: TFunction<'translation', undefined>;
}

export const StickerFilterChips: React.FC<StickerFilterChipsProps> = ({
  filter,
  setFilter,
  favoriteIds,
  categories,
  CATEGORY_PREFIX,
  t,
}) => {
  const filterChipClass = (active: boolean) =>
    `flex items-center gap-1 px-2.5 py-1 rounded-xl nova-caption font-medium shrink-0 border transition cursor-pointer ${
      active
        ? 'border-[var(--nova-accent-color,#ff4e18)]/70 bg-[var(--nova-accent-color,#ff4e18)]/20 text-white'
        : 'border-white/5 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
    }`;

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
      <button type="button" onClick={() => setFilter('all')} className={filterChipClass(filter === 'all')}>
        {t('stickers.all', 'All')}
      </button>
      <button
        type="button"
        onClick={() => setFilter('recent')}
        className={filterChipClass(filter === 'recent')}
      >
        <span className="w-3 h-3">🕐</span>
        {t('stickers.recent', 'Recent')}
      </button>
      <button
        type="button"
        onClick={() => setFilter('favorites')}
        className={filterChipClass(filter === 'favorites')}
      >
        <span className="w-3 h-3">⭐</span>
        {t('stickers.favorites', 'Favorites')}
      </button>
      <button
        type="button"
        onClick={() => setFilter('premium')}
        className={filterChipClass(filter === 'premium')}
      >
        <span className="w-3 h-3">👑</span>
        {t('stickers.premium', 'Premium')}
      </button>

      {categories.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => setFilter(`${CATEGORY_PREFIX}${category}`)}
          className={filterChipClass(filter === `${CATEGORY_PREFIX}${category}`)}
        >
          {category.charAt(0).toUpperCase() + category.slice(1)}
        </button>
      ))}
    </div>
  );
};