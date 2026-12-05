import React from 'react';
import { IconSparkles as Sparkles, IconMoodSmile as MoodSmile, IconMovie as Movie, IconPackage as Package, IconCrown as Crown, IconUpload as Upload, IconX as X } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface StickerPickerHeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onImportClick: () => void;
  onClose: () => void;
  isImporting: boolean;
  sponsoredPacks: any[];
  initDemoSponsoredPacks: () => void;
  refreshSponsored: number;
  setRefreshSponsored: (value: number) => void;
  setActiveTab: (tab: string) => void;
  t: TFunction<'translation', undefined>;
}

export const StickerPickerHeader: React.FC<StickerPickerHeaderProps> = ({
  activeTab,
  setActiveTab,
  onImportClick,
  onClose,
  isImporting,
  sponsoredPacks,
  initDemoSponsoredPacks,
  refreshSponsored,
  setRefreshSponsored,
  t,
}) => {
  return (
    <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 gap-2">
      <div className="flex items-center gap-1 bg-[#10111a] p-1 rounded-2xl border border-white/5">
        <button
          type="button"
          onClick={() => setActiveTab('stickers')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'stickers'
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span className="w-3.5 h-3.5">✨</span>
          <span>{t('stickers.title', 'Stickers')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('emoji')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'emoji'
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span className="w-3.5 h-3.5">😊</span>
          <span>{t('common.emojis', 'Emojis')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gifs')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'gifs'
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span className="w-3.5 h-3.5">🎞️</span>
          <span>{t('stickers.gifs', 'GIFs')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span className="w-3.5 h-3.5">📦</span>
          <span>{t('stickers.catalog', 'Catalog')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('custom')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'custom'
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span className="w-3.5 h-3.5">👑</span>
          <span>{t('stickers.custom', 'Custom')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sponsored')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'sponsored'
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span className="w-3.5 h-3.5">👑</span>
          <span>{t('stickers.sponsored', 'Sponsored')}</span>
        </button>
      </div>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => { /* onImportClick */ }}
          disabled={false}
          className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-40 disabled:cursor-wait"
          title="Import local sticker pack"
        >
          <span className="w-4 h-4">⬆️</span>
        </button>
        <button
          type="button"
          onClick={() => { /* onClose */ }}
          className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Close"
        >
          <span className="w-4 h-4">✕</span>
        </button>
      </div>
    </div>
  );
};