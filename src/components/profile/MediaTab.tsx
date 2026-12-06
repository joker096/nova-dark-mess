import React, { useState, useRef, useCallback } from 'react';
import { IconPlayerPlay as Play } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { Typography, TOUCH_TARGET } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { SharedMediaItem } from '../../types/messenger';

interface MediaTabProps {
  allMediaItems: SharedMediaItem[];
  filteredMedia: SharedMediaItem[];
  groupedMedia: { [month: string]: SharedMediaItem[] };
  mediaFilter: 'all' | 'photos' | 'videos';
  setMediaFilter: (filter: 'all' | 'photos' | 'videos') => void;
  selectedMediaIndex: number | null;
  setSelectedMediaIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsVideoPlaying: (value: boolean) => void;
  isVideoPlaying: boolean;
  photosCount: number;
  videosCount: number;
  t: TFunction<'translation', undefined>;
}

export const MediaTab: React.FC<MediaTabProps> = ({
  allMediaItems,
  filteredMedia,
  groupedMedia,
  mediaFilter,
  setMediaFilter,
  selectedMediaIndex,
  setSelectedMediaIndex,
  setIsVideoPlaying,
  isVideoPlaying,
  photosCount,
  videosCount,
  t,
}) => {
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const handleMediaTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleMediaTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartXRef.current;
    touchStartXRef.current = null;
    if (start === null || selectedMediaIndex === null || filteredMedia.length < 2) return;
    const end = e.changedTouches[0]?.clientX ?? start;
    const delta = end - start;
    if (Math.abs(delta) < 50) return;
    setSelectedMediaIndex((prev: number | null) => {
      if (prev === null) return null;
      if (delta > 0) return prev > 0 ? prev - 1 : filteredMedia.length - 1;
      return prev < filteredMedia.length - 1 ? prev + 1 : 0;
    });
    setIsVideoPlaying(true);
  };

  const handlePrevMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedMediaIndex === null) return;
    setSelectedMediaIndex((prev: number | null) => (prev !== null && prev > 0 ? prev - 1 : filteredMedia.length - 1));
    setIsVideoPlaying(true);
  };

  const handleNextMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedMediaIndex === null) return;
    setSelectedMediaIndex((prev: number | null) => (prev !== null && prev < filteredMedia.length - 1 ? prev + 1 : 0));
    setIsVideoPlaying(true);
  };

  if (filteredMedia.length === 0) {
    return (
      <div data-testid="profile-media-empty" className="py-12 text-center text-[var(--nova-text-muted)] text-xs">
        {t('profile.noSharedMedia')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-1.5 bg-[var(--nova-surface)] p-1 rounded-xl border border-white/[0.04]">
          <button onClick={() => setMediaFilter('all')} className={`px-3 py-2 rounded-lg nova-caption font-medium transition cursor-pointer min-h-[44px] flex items-center ${mediaFilter === 'all' ? 'bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm' : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}>
            {t('common.all')} ({allMediaItems.length})
          </button>
          <button onClick={() => setMediaFilter('photos')} className={`px-3 py-2 rounded-lg nova-caption font-medium transition cursor-pointer min-h-[44px] flex items-center ${mediaFilter === 'photos' ? 'bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm' : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}>
            {t('profile.photos')} ({photosCount})
          </button>
          <button onClick={() => setMediaFilter('videos')} className={`px-3 py-2 rounded-lg nova-caption font-medium transition cursor-pointer min-h-[44px] flex items-center gap-1 ${mediaFilter === 'videos' ? 'bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm' : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}>
            <Play className="w-3 h-3 fill-current" />
            {t('profile.videos')} ({videosCount})
          </button>
        </div>
        <span className="nova-caption text-[var(--nova-text-muted)]">{t('profile.fromChatHistory')}</span>
      </div>

      {Object.keys(groupedMedia).map((month) => (
        <div key={month} className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <Typography.Title size="sm">{month}</Typography.Title>
            <span className="nova-caption text-[var(--nova-text-muted)]">
              {t('profile.itemsCount', { count: groupedMedia[month].length })}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {groupedMedia[month].map((item) => {
              const globalIndex = filteredMedia.findIndex((m) => m.id === item.id);
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setSelectedMediaIndex(globalIndex);
                    setIsVideoPlaying(true);
                  }}
                  aria-label={item.caption || t('profile.sharedMedia')}
                  className="aspect-square rounded-2xl overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] relative group cursor-pointer active:scale-95 transition shadow-sm hover:border-[var(--nova-border-color)]"
                >
                  <LazyMedia
                    src={item.type === 'video' ? item.thumbnail || item.url : item.url}
                    alt={item.caption || t('profile.sharedMedia')}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />

                  {item.type === 'video' ? (
                    <>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className={`${TOUCH_TARGET.base} rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-[var(--nova-on-accent)] border border-[var(--nova-border-color)] group-hover:bg-[var(--nova-accent-color)] group-hover:scale-110 transition duration-200 min-w-[44px] min-h-[44px] shrink-0`}>
                          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-[var(--nova-text-primary)] ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded-md nova-caption font-semibold text-[var(--nova-on-accent)] border border-[var(--nova-border-subtle)]">
                        <Play className="w-2.5 h-2.5 fill-[var(--nova-text-primary)]" />
                        <span>{item.duration || '0:30'}</span>
                      </div>
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2 pointer-events-none">
                      <span className="nova-caption text-[var(--nova-text-primary)] truncate font-medium">{item.date}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};