import React from 'react';
import { IconX as X, IconLayoutGrid as Grid, IconPhoto as Photo, IconVideo as Video, IconPlayerPlay as Play, IconPhotoVideo as PhotoVideo, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { TOUCH_TARGET, ICON_SIZE } from '../../lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface ChannelMediaGalleryProps {
  isOpen: boolean;
  onClose: () => void;
  mediaItems: Array<{ type: 'image' | 'video'; url: string; thumbnail?: string; alt: string }>;
  mediaGalleryFilter: 'all' | 'photos' | 'videos';
  setMediaGalleryFilter: React.Dispatch<React.SetStateAction<'all' | 'photos' | 'videos'>>;
  mediaGalleryOpen: boolean;
  setMediaGalleryOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mediaItemsRef: React.RefObject<Array<{ type: 'image' | 'video'; url: string; thumbnail?: string; alt: string }>>;
  onOpenLightbox: (index: number) => void;
  t: TFunction<'translation', undefined>;
}

export const ChannelMediaGallery: React.FC<ChannelMediaGalleryProps> = ({
  isOpen,
  onClose,
  mediaItems,
  mediaGalleryFilter,
  setMediaGalleryFilter,
  mediaGalleryOpen,
  setMediaGalleryOpen,
  mediaItemsRef,
  onOpenLightbox,
  t,
}) => {
  if (!isOpen) return null;

  const filteredItems = mediaItems
    .filter((item) => {
      if (mediaGalleryFilter === 'photos') return item.type === 'image';
      if (mediaGalleryFilter === 'videos') return item.type === 'video';
      return true;
    })
    .slice()
    .reverse();

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[var(--nova-surface-overlay)] backdrop-blur-sm p-4 animate-in fade-in"
      onClick={() => setMediaGalleryOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-gallery-title"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
          <div className="flex items-center gap-3">
            <div className={`${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0`}>
              <PhotoVideo className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] tracking-tight" id="media-gallery-title">
                {t('channel.mediaGallery', { defaultValue: 'Media Gallery' })}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--nova-text-muted)]">
                {t('channel.mediaGalleryDesc', { defaultValue: 'All photos and videos from this channel' })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 border border-[var(--nova-border-subtle)] rounded-xl overflow-hidden">
              {(['all', 'photos', 'videos'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setMediaGalleryFilter(filter)}
                  className={`px-3 py-1.5 text-sm font-medium transition min-h-[44px] flex items-center gap-1.5 ${
                    mediaGalleryFilter === filter
                      ? 'bg-[var(--nova-accent-color)] text-white'
                      : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
                  }`}
                >
                  {filter === 'all' && <Grid className="w-3.5 h-3.5" />}
                  {filter === 'photos' && <Photo className="w-3.5 h-3.5" />}
                  {filter === 'videos' && <Video className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {t(`channel.mediaFilter.${filter}`, { defaultValue: filter.charAt(0).toUpperCase() + filter.slice(1) })}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[40vh] text-[var(--nova-text-muted)] text-center">
              <PhotoVideo className="w-16 h-16 mb-4 text-[var(--nova-text-muted)]/30" />
              <p className="text-lg font-medium">{t('channel.mediaGalleryEmpty', { defaultValue: 'No media in this channel yet' })}</p>
              <p className="text-sm mt-1">{t('channel.mediaGalleryEmptyDesc', { defaultValue: 'Photos and videos from posts will appear here' })}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
              {filteredItems.map((item, index) => (
                <button
                  key={`${item.url}-${index}`}
                  type="button"
                  onClick={() => {
                    setMediaGalleryOpen(false);
                    const fullIndex = mediaItemsRef.current?.findIndex(m => m.url === item.url) ?? -1;
                    if (fullIndex !== -1) {
                      onOpenLightbox(fullIndex);
                    }
                  }}
                  className="relative aspect-square overflow-hidden rounded-xl bg-[var(--nova-surface-high)] cursor-zoom-in group"
                >
                  {item.type === 'video' ? (
                    <video
                      src={item.url}
                      poster={item.thumbnail}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      playsInline
                      muted
                      preload="metadata"
                    />
                  ) : (
                    <LazyMedia
                      src={item.url}
                      alt={item.alt}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      eager
                    />
                  )}
                  {item.type === 'video' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition-colors">
                      <Play className={`${ICON_SIZE.base} text-white/90 drop-shadow-lg`} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};