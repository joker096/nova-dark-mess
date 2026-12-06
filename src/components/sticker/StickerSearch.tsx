import React from 'react';
import { IconSearch as Search, IconX as X } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface StickerSearchProps {
  stickerSearch: string;
  setStickerSearch: (value: string) => void;
  onClear: () => void;
  t: TFunction<'translation', undefined>;
}

export const StickerSearch: React.FC<StickerSearchProps> = ({
  stickerSearch,
  setStickerSearch,
  onClear,
  t,
}) => {
  return (
    <div className="flex items-center gap-2 bg-[#10111a] px-2.5 py-1.5 rounded-xl border border-white/5">
      <span className="w-3.5 h-3.5 text-white/40 shrink-0">🔍</span>
      <input
        type="text"
        value={stickerSearch}
        onChange={(event) => setStickerSearch(event.target.value)}
        placeholder={t('stickers.searchStickers', 'Search stickers...')}
        className="w-full bg-transparent text-xs text-white placeholder-white/30 focus:outline-none"
      />
      {stickerSearch && (
        <button
          type="button"
          onClick={onClear}
          className="text-white/40 hover:text-white text-xs cursor-pointer"
          aria-label={t('a11y.clearStickerSearch')}
        >
          ✕
        </button>
      )}
    </div>
  );
};