import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { usePremium } from '../../hooks/usePremium';
import { STICKER_SIZE_OPTIONS, loadMediaPreferences, saveMediaPreferences } from '../../lib/ui/mediaPreferences';
import type { StickerPickerDensity } from '../../lib/ui/mediaPreferences';
import {
  addImportedStickerPack,
  allStickerEntries,
  entriesByIds,
  getFavoriteStickerIds,
  getRecentStickerIds,
  getStickerCategories,
  isStickerLocked,
  isStickerNew,
  isStickerPremium,
  loadImportedStickerPacks,
  matchesStickerQuery,
  readImportedStickerPackFile,
  recordStickerUse,
  removeImportedStickerPack,
  sortStickerPacks,
  toggleStickerFavorite,
} from '../../lib/stickers';
import { STICKER_PACKS } from '../../data/stickers';
import { Typography } from '../../lib/ui';
import { getSponsoredStickerPacks, isSubscribedToPack, hasClaimedReward, subscribeToSponsoredPack, initDemoSponsoredPacks, type SponsoredStickerPack } from '../../lib/stickers/sponsoredStickers';
import { earnStars } from '../../lib/rewards/stars';
import { getCustomEmojiAsStickers, getCustomEmoji, addCustomEmoji, removeCustomEmoji, type CustomEmoji } from '../../lib/customEmoji';
import type { StickerEntry } from '../../lib/stickers';
import { CustomEmojiUploader } from '../chat/CustomEmojiUploader';
import { StickerMedia } from '../chat/StickerMedia';
import { searchGifs, getTrendingGifs, GIF_CATEGORIES, type GifResult } from '../../lib/gif/gifSearch';
import { StickerCatalog } from '../chat/StickerCatalog';

// Extracted components
import { StickerPickerHeader } from './StickerPickerHeader';
import { StickerSearch } from './StickerSearch';
import { StickerFilterChips } from './StickerFilterChips';
import { StickerPackSelector } from './StickerPackSelector';
import { StickerGrid } from './StickerGrid';
import { GifTab } from './GifTab';
import { CustomEmojiTab } from './CustomEmojiTab';
import { SponsoredTab } from './SponsoredTab';
import { ViewSettings } from './ViewSettings';

const EXTENDED_EMOJIS = [
  '😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏',
  '🚀', '💯', '😎', '🤩', '🥳', '🤯', '😭', '💀', '👀', '⚡', '💡', '🥂',
  '☕', '🍕', '🎯', '🥑', '🌮', '🎈', '⭐', '🌈', '💎', '🦾', '👾', '🤙',
];

const CATEGORY_PREFIX = 'category:';

export const StickerPickerDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
  onSendSticker: (sticker: any) => void;
  onSendGif: (gifUrl: string, title?: string) => void;
  onSelectStickerText?: (sticker: any) => void;
  stickerSize?: 'sm' | 'md' | 'lg';
  insertInsteadOfSend?: boolean;
  onPreferencesChange?: (change: { stickerSize?: 'sm' | 'md' | 'lg'; insertInsteadOfSend?: boolean }) => void;
}> = ({
  isOpen,
  onClose,
  onSelectEmoji,
  onSendSticker,
  onSendGif,
  onSelectStickerText,
  stickerSize: stickerSizeProp,
  insertInsteadOfSend: insertInsteadOfSendProp,
  onPreferencesChange,
}) => {
  if (!isOpen) return null;

  const { t } = useLanguage();
  const { premium, checkout } = usePremium();
  const [localPrefs, setLocalPrefs] = useState(loadMediaPreferences);
  const [activeTab, setActiveTab] = useState<string>('stickers');
  const [activePackId, setActivePackId] = useState<string>(STICKER_PACKS[0]?.id || 'cyber');
  const [filter, setFilter] = useState<string>('all');
  const [stickerSearch, setStickerSearch] = useState('');
  const [recentIds, setRecentIds] = useState<string[]>(getRecentStickerIds);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(getFavoriteStickerIds);
  const [gifSearch, setGifSearch] = useState('');
  const [gifCategory, setGifCategory] = useState<string>('trending');
  const [gifResults, setGifResults] = useState<any[]>([]);
  const [gifLoading, setGifLoading] = useState(false);
  const [gifOffset, setGifOffset] = useState(0);
  const [gifHasMore, setGifHasMore] = useState(true);
  const gifObserverRef = useRef<IntersectionObserver | null>(null);
  const gifListRef = useRef<HTMLDivElement>(null);
  const [importedPacks, setImportedPacks] = useState(() => loadImportedStickerPacks());
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Sponsored stickers state
  const [sponsoredPacks, setSponsoredPacks] = useState<SponsoredStickerPack[]>(() => getSponsoredStickerPacks());
  const [refreshSponsored, setRefreshSponsored] = useState(0);

  // Custom emoji state
  const [customEmojiStickers, setCustomEmojiStickers] = useState(() => getCustomEmojiAsStickers());

  useEffect(() => {
    const handleUpdate = () => setCustomEmojiStickers(getCustomEmojiAsStickers());
    window.addEventListener('custom-emoji-updated', handleUpdate);
    return () => window.removeEventListener('custom-emoji-updated', handleUpdate);
  }, []);

  const [actionsTargetId, setActionsForId] = useState<string | null>(null);
  const actionsTargetIdRef = useRef<string | null>(null);
  const actionsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stickerSize = stickerSizeProp ?? localPrefs.stickerSize;
  const insertMode = insertInsteadOfSendProp ?? localPrefs.stickerInsertInsteadOfSend;
  const density = localPrefs.stickerPickerDensity;

  useEffect(() => {
    return () => {
      if (actionsTimerRef.current) clearTimeout(actionsTimerRef.current);
    };
  }, []);

  const updatePrefs = (patch: Partial<typeof localPrefs>) => {
    const next = saveMediaPreferences({ ...localPrefs, ...patch });
    setLocalPrefs(next);
    onPreferencesChange?.({ stickerSize: next.stickerSize, insertInsteadOfSend: next.stickerInsertInsteadOfSend });
  };

  const setDensity = (value: StickerPickerDensity) => {
    const next = saveMediaPreferences({ ...localPrefs, stickerPickerDensity: value });
    setLocalPrefs(next);
  };

  const sortedPacks = useMemo(
    () => sortStickerPacks([...STICKER_PACKS, ...importedPacks]),
    [importedPacks]
  );
  const entries = useMemo(() => allStickerEntries(sortedPacks), [sortedPacks]);
  const categories = useMemo(() => getStickerCategories(sortedPacks), [sortedPacks]);

  const selectedPack = sortedPacks.find((pack) => pack.id === activePackId) || sortedPacks[0];

  const visibleEntries = useMemo(() => {
    if (stickerSearch.trim()) {
      return entries.filter((entry) => matchesStickerQuery(entry, stickerSearch));
    }
    if (filter === 'recent') return entriesByIds(entries, recentIds);
    if (filter === 'favorites') return entriesByIds(entries, favoriteIds);
    if (filter === 'premium') {
      return entries.filter((entry) => isStickerPremium(entry.sticker, entry.pack));
    }
    if (filter.startsWith('category:')) {
      const category = filter.slice('category:'.length);
      return entries.filter((entry) => entry.pack.category === category);
    }
    if (!selectedPack) return [];
    return selectedPack.stickers.map((sticker) => ({ sticker, pack: selectedPack }));
  }, [entries, filter, favoriteIds, recentIds, selectedPack, stickerSearch]);

  // GIF Search Effect
  const performGifSearch = useCallback(async (query: string, category: string, reset = true) => {
    setGifLoading(true);
    try {
      let result;
      if (category === 'trending' && !query.trim()) {
        result = await getTrendingGifs({ offset: 0, limit: 20 });
      } else {
        const searchQuery = query.trim() || 'funny';
        result = await searchGifs(searchQuery, { offset: 0, limit: 20 });
      }
      if (reset) {
        setGifResults(result.gifs);
      } else {
        setGifResults(prev => [...prev, ...result.gifs]);
      }
      setGifHasMore(result.gifs.length >= 20);
      setGifOffset(result.gifs.length);
    } catch (error) {
      console.error('GIF search failed:', error);
      setGifResults([]);
      setGifHasMore(false);
    } finally {
      setGifLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'gifs') {
      performGifSearch(gifSearch, gifCategory, true);
      setGifOffset(0);
    }
  }, [activeTab, gifSearch, gifCategory, performGifSearch]);

  const loadMoreGifs = useCallback(async () => {
    if (gifLoading || !gifHasMore) return;
    setGifLoading(true);
    try {
      let result;
      if (gifCategory === 'trending' && !gifSearch.trim()) {
        result = await getTrendingGifs({ offset: gifOffset, limit: 20 });
      } else {
        const searchQuery = gifSearch.trim() || 'funny';
        result = await searchGifs(searchQuery, { offset: gifOffset, limit: 20 });
      }
      setGifResults(prev => [...prev, ...result.gifs]);
      setGifHasMore(result.gifs.length >= 20);
      setGifOffset(prev => prev + result.gifs.length);
    } catch (error) {
      console.error('GIF load more failed:', error);
      setGifHasMore(false);
    } finally {
      setGifLoading(false);
    }
  }, [gifLoading, gifHasMore, gifOffset, gifCategory, gifSearch]);

  useEffect(() => {
    if (!gifListRef.current) return;
    gifObserverRef.current = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && gifHasMore && !gifLoading) {
          loadMoreGifs();
        }
      },
      { rootMargin: '100px' }
    );
    const sentinel = gifListRef.current?.querySelector('[data-gif-sentinel]');
    if (sentinel) gifObserverRef.current?.observe(sentinel);
    return () => gifObserverRef.current?.disconnect();
  }, [gifHasMore, gifLoading, loadMoreGifs]);

  const handlePickSticker = (entry: any) => {
    if (isStickerLocked(entry.sticker, entry.pack, premium)) {
      void checkout();
      return;
    }
    setRecentIds(recordStickerUse(entry.sticker.id));
    if (insertMode && onSelectStickerText) {
      onSelectStickerText(entry.sticker);
      return;
    }
    onSendSticker(entry.sticker);
  };

  const handleToggleFavorite = (event: React.MouseEvent, stickerId: string) => {
    event.stopPropagation();
    setFavoriteIds(toggleStickerFavorite(stickerId));
  };

  const openActions = (stickerId: string) => {
    if (actionsTimerRef.current) clearTimeout(actionsTimerRef.current);
    actionsTargetIdRef.current = stickerId;
    setActionsForId(stickerId);
    actionsTimerRef.current = setTimeout(() => {
      actionsTargetIdRef.current = null;
      setActionsForId(null);
    }, 2500);
  };

  const scheduleLongPress = (stickerId: string) => {
    if (actionsTimerRef.current) clearTimeout(actionsTimerRef.current);
    actionsTimerRef.current = setTimeout(() => openActions(stickerId), 450);
  };

  const cancelLongPress = () => {
    if (actionsTimerRef.current) {
      clearTimeout(actionsTimerRef.current);
      actionsTimerRef.current = null;
    }
  };

  const handleImportClick = () => {
    setImportError(null);
    importInputRef.current?.click();
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsImporting(true);
    setImportError(null);
    try {
      const pack = await readImportedStickerPackFile(file);
      const next = addImportedStickerPack(pack);
      setImportedPacks(next);
      setActivePackId(pack.id);
      setFilter('all');
      setStickerSearch('');
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : 'Could not import this sticker pack'
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleRemoveImportedPack = (packId: string) => {
    try {
      const next = removeImportedStickerPack(packId);
      setImportedPacks(next);
      if (activePackId === packId) {
        setActivePackId(STICKER_PACKS[0]?.id ?? 'cyber');
      }
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : 'Could not import this sticker pack'
      );
    }
  };

  const highlightedPacks = filter === 'all' && !stickerSearch.trim();
  const showPremiumBanner = filter === 'premium' && !premium;

  return (
    <div
      data-testid="sticker-drawer"
      className="p-2.5 bg-[#141520]/98 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 select-none overflow-hidden max-w-full no-scrollbar"
    >
      <StickerPickerHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onImportClick={() => importInputRef.current?.click()}
        onClose={onClose}
        isImporting={isImporting}
        sponsoredPacks={sponsoredPacks}
        initDemoSponsoredPacks={() => {}}
        refreshSponsored={0}
        setRefreshSponsored={() => {}}
        t={t}
      />

      <input
        ref={importInputRef}
        type="file"
        accept=".json,.novasticker,application/json"
        className="hidden"
        data-testid="sticker-pack-import-input"
        onChange={handleImportFile}
      />

      <StickerSearch
        stickerSearch={stickerSearch}
        setStickerSearch={setStickerSearch}
        onClear={() => setStickerSearch('')}
        t={t}
      />

      <StickerFilterChips
        filter={filter}
        setFilter={setFilter}
        favoriteIds={favoriteIds}
        categories={categories}
        CATEGORY_PREFIX="category:"
        t={t}
      />

      <StickerPackSelector
        sortedPacks={sortedPacks}
        activePackId={activePackId}
        setActivePackId={setActivePackId}
        premium={premium}
        highlightedPacks={highlightedPacks}
        setFilter={setFilter}
        t={t}
      />

      {selectedPack?.imported && (
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
          <span className="flex-1 nova-caption text-white/70 truncate">
            Imported pack • {selectedPack.stickers.length} stickers
          </span>
          <button
            type="button"
            onClick={() => handleRemoveImportedPack(selectedPack.id)}
            className="flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1 nova-caption font-semibold text-red-300 hover:bg-red-500/20 transition cursor-pointer"
            title="Remove imported pack"
          >
            <span className="w-3 h-3">🗑️</span>
            Remove pack
          </button>
        </div>
      )}

      <StickerGrid
        visibleEntries={visibleEntries}
        density={density}
        activePackId={activePackId}
        selectedPack={selectedPack}
        handleRemoveImportedPack={() => {}}
        favoriteIds={favoriteIds}
        premium={premium}
        onPickSticker={handlePickSticker}
        onToggleFavorite={() => {}}
        onSelectStickerText={onSelectStickerText ?? (() => {})}
        t={t}
      />

      <GifTab
        gifSearch={gifSearch}
        setGifSearch={setGifSearch}
        gifCategory={gifCategory}
        setGifCategory={setGifCategory}
        gifResults={gifResults}
        gifLoading={gifLoading}
        gifHasMore={gifHasMore}
        gifOffset={gifOffset}
        loadMoreGifs={() => {}}
        onSendGif={onSendGif}
        gifObserverRef={{ current: null }}
        gifListRef={gifListRef}
        t={t}
      />

      <CustomEmojiTab
        customEmojiStickers={customEmojiStickers}
        insertMode={insertMode}
        onSelectStickerText={onSelectStickerText ?? (() => {})}
        onSendSticker={onSendSticker}
        actionsTargetIdRef={actionsTargetIdRef}
        setActionsForId={setActionsForId}
        actionsTimerRef={actionsTimerRef}
        onRemoveCustomEmoji={removeCustomEmoji}
        t={t}
      />

      <SponsoredTab
        sponsoredPacks={sponsoredPacks}
        isSubscribedToPack={isSubscribedToPack}
        hasClaimedReward={hasClaimedReward}
        subscribeToSponsoredPack={subscribeToSponsoredPack}
        getSponsoredStickerPacks={getSponsoredStickerPacks}
        setSponsoredPacks={setSponsoredPacks}
        refreshSponsored={refreshSponsored}
        setRefreshSponsored={setRefreshSponsored}
        t={t}
      />
    </div>
  );
};

export default StickerPickerDrawer;