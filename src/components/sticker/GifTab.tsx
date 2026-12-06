import React, { useRef, useEffect, useCallback } from 'react';
import { IconSearch as Search, IconLoader2 as Loader2, IconX as X } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import type { TFunction } from 'i18next';
import type { GifResult } from '../../lib/gif/gifSearch';
import { GIF_CATEGORIES } from '../../lib/gif/gifSearch';

interface GifTabProps {
  gifSearch: string;
  setGifSearch: (value: string) => void;
  gifCategory: string;
  setGifCategory: (value: string) => void;
  gifResults: GifResult[];
  gifLoading: boolean;
  gifHasMore: boolean;
  gifOffset: number;
  loadMoreGifs: () => void;
  onSendGif: (url: string, title?: string) => void;
  gifObserverRef: React.RefObject<IntersectionObserver | null>;
  gifListRef: React.RefObject<HTMLDivElement | null>;
  t: TFunction<'translation', undefined>;
}

export const GifTab: React.FC<GifTabProps> = ({
  gifSearch,
  setGifSearch,
  gifCategory,
  setGifCategory,
  gifResults,
  gifLoading,
  gifHasMore,
  gifOffset,
  loadMoreGifs,
  onSendGif,
  gifObserverRef,
  gifListRef,
  t,
}) => {
  const loadMoreGifsCallback = useCallback(async () => {
    if (gifLoading || !gifHasMore) return;
    loadMoreGifs();
  }, [gifLoading, gifHasMore, loadMoreGifs]);

  useEffect(() => {
    if (!gifListRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && gifHasMore && !gifLoading) {
          loadMoreGifsCallback();
        }
      },
      { rootMargin: '100px' }
    );
    const sentinel = gifListRef.current?.querySelector('[data-gif-sentinel]');
    if (sentinel) observer.observe(sentinel);
    return () => observer.disconnect();
  }, [gifHasMore, gifLoading, loadMoreGifsCallback]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex-1 min-w-[150px] flex items-center gap-2 bg-[#10111a] px-2.5 py-1.5 rounded-xl border border-white/5">
          <Search className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <input
            type="text"
            value={gifSearch}
            onChange={(e) => setGifSearch(e.target.value)}
            placeholder="Search GIFs..."
            className="w-full bg-transparent text-xs text-white placeholder-white/30 focus:outline-none"
          />
          {gifSearch && (
            <button
              type="button"
              onClick={() => setGifSearch('')}
              className="text-white/40 hover:text-white text-xs"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {GIF_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setGifCategory(cat.id)}
              className={`nova-caption px-2.5 py-1 rounded-xl transition cursor-pointer font-medium flex items-center gap-1 ${
                gifCategory === cat.id
                  ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white'
                  : 'bg-white/5 text-white/60 hover:text-white'
              }`}
            >
              <span className="text-xs">{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        ref={gifListRef}
        className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto no-scrollbar p-1"
        role="list"
        aria-label="GIF search results"
      >
        {gifResults.map((gif) => (
          <button
            key={gif.id}
            type="button"
            onClick={() => onSendGif(gif.url, gif.title)}
            className="group relative rounded-2xl overflow-hidden h-24 bg-black/40 border border-white/10 hover:border-[var(--nova-accent-color,#ff4e18)] transition cursor-pointer active:scale-95"
            role="listitem"
          >
            <LazyMedia
              src={gif.previewUrl || gif.url}
              alt={gif.title}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2 opacity-90 group-hover:opacity-100">
              <span className="nova-caption text-white font-medium truncate drop-shadow-md">
                {gif.title}
              </span>
            </div>
          </button>
        ))}

        {gifHasMore && (
          <div data-gif-sentinel className="col-span-full flex items-center justify-center py-4">
            {gifLoading && (
              <Loader2 className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
            )}
          </div>
        )}

        {gifResults.length === 0 && !gifLoading && (
          <div className="col-span-full text-center py-8 text-white/40 text-sm">
            No GIFs found
          </div>
        )}
      </div>
    </div>
  );
};