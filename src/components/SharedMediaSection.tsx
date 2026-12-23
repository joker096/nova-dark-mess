import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  Play,
  Image as ImageIcon,
  Film,
  Calendar,
  Search,
  Maximize2,
  Sparkles,
  X,
} from 'lucide-react';
import { ChatMessage, SharedMediaItem } from '../types/messenger';
import { KATIE_SHARED_MEDIA } from '../data/mockMessengerData';
import { chatRepository } from '../lib/chats/chatRepository';
import { LazyMedia } from './LazyMedia';
import { createThumbnail } from '../lib/media/imageThumbnail';
import { useLanguage } from '../context/LanguageContext';
import { MediaLightbox } from './MediaLightbox';

interface SharedMediaSectionProps {
  messages: ChatMessage[];
  contactName?: string;
  contactId?: string;
  onClose: () => void;
  onJumpToMessage?: (messageId: string) => void;
}

type MediaFilter = 'all' | 'photos' | 'videos';

export const SharedMediaSection: React.FC<SharedMediaSectionProps> = ({
  messages,
  contactName,
  contactId,
  onClose,
  onJumpToMessage,
}) => {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  // A missing profile is normal for a new account and in production, where
  // demo contacts are removed. Never assume Katie's fixture is present.
  const profile = contactId
    ? chatRepository.getProfile(contactId) ?? (import.meta.env.PROD ? undefined : chatRepository.getProfile('katie'))
    : import.meta.env.PROD
      ? undefined
      : chatRepository.getProfile('katie');
  const displayName = contactName || profile?.name || t('chat.newConversation');
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxItemId, setLightboxItemId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [thumbnailRevision, setThumbnailRevision] = useState(0);
  // Thumbnails generated on demand for chat-shared images that lack one.
  const generatedThumbnailsRef = useRef<Map<string, string>>(new Map());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string) => {
    setToastMessage(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage(null);
    }, 2000);
  };

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  // 1. Automatically populate and merge media from current chat messages + mock media
  const allMediaItems = useMemo<SharedMediaItem[]>(() => {
    const list: SharedMediaItem[] = [];
    const seenUrls = new Set<string>();

    // A. First extract any media explicitly shared in active messages
    messages.forEach((msg) => {
      if (msg.images && msg.images.length > 0) {
        msg.images.forEach((imgUrl, idx) => {
          if (!seenUrls.has(imgUrl)) {
            seenUrls.add(imgUrl);
            list.push({
              id: `chat-img-${msg.id}-${idx}`,
              type: 'image',
              url: imgUrl,
              date: msg.time ? `Today, ${msg.time}` : 'Today',
              monthGroup: 'Current Chat',
              caption: msg.text || 'Shared photo in chat',
              chatMessageSnippet: msg.text || 'Photo attachment',
              messageId: msg.id,
              senderId: msg.senderId,
            });
          }
        });
      }
    });

    // B. Merge with predefined shared media for Katie
    const baseSharedMedia =
      profile?.sharedMedia ?? (import.meta.env.PROD ? [] : KATIE_SHARED_MEDIA);
    baseSharedMedia.forEach((item) => {
      if (!seenUrls.has(item.url)) {
        seenUrls.add(item.url);
        // Find if this item corresponds to an existing message
        const matchedMsg = messages.find(
          (m) =>
            m.images?.includes(item.url) ||
            (m.text && item.chatMessageSnippet && m.text.includes(item.chatMessageSnippet.slice(0, 15)))
        );

        list.push({
          ...item,
          messageId: item.messageId || matchedMsg?.id || 'm2',
          senderId: item.senderId || 'other',
        });
      }
    });

    return list;
  }, [messages, profile]);

  // Generate thumbnails on demand for images missing one, so the gallery
  // renders small previews instead of full-resolution photos.
  useEffect(() => {
    const controller = new AbortController();
    let generatedAny = false;

    (async () => {
      for (const item of allMediaItems) {
        if (controller.signal.aborted) return;
        if (item.type !== 'image' || item.thumbnail) continue;
        if (generatedThumbnailsRef.current.has(item.url)) continue;
        try {
          const thumb = await createThumbnail(item.url, {
            maxWidth: 200,
            maxHeight: 200,
            quality: 0.6,
            signal: controller.signal,
          });
          if (!controller.signal.aborted) {
            generatedThumbnailsRef.current.set(item.url, thumb);
            generatedAny = true;
          }
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          /* cross-origin or decode failure: fall back to full url */
        }
      }
      if (!controller.signal.aborted && generatedAny) {
        setThumbnailRevision((revision) => revision + 1);
      }
    })();

    return () => controller.abort();
  }, [allMediaItems]);

  const getThumbnailUrl = useCallback(
    (item: SharedMediaItem) =>
      generatedThumbnailsRef.current.get(item.url) ?? item.thumbnail ?? item.url,
    [thumbnailRevision],
  );

  // 2. Filter by type (all / photos / videos) and search query
  const filteredMedia = useMemo(() => {
    return allMediaItems.filter((item) => {
      // Type filter
      if (filter === 'photos' && item.type !== 'image') return false;
      if (filter === 'videos' && item.type !== 'video') return false;

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchCaption = item.caption?.toLowerCase().includes(query);
        const matchSnippet = item.chatMessageSnippet?.toLowerCase().includes(query);
        const matchDate = item.date?.toLowerCase().includes(query);
        return matchCaption || matchSnippet || matchDate;
      }

      return true;
    });
  }, [allMediaItems, filter, searchQuery]);

  const photosCount = allMediaItems.filter((m) => m.type === 'image').length;
  const videosCount = allMediaItems.filter((m) => m.type === 'video').length;

  // 3. Group by month/timeline
  const groupedMedia = useMemo(() => {
    const groups: { [group: string]: SharedMediaItem[] } = {};
    filteredMedia.forEach((item) => {
      const g = item.monthGroup || 'Shared Media';
      if (!groups[g]) {
        groups[g] = [];
      }
      groups[g].push(item);
    });
    return groups;
  }, [filteredMedia]);

  // 4. Lightbox navigation. Track the selected item by stable ID rather than
  // array position so inserts/reordering cannot silently switch the open file.
  const lightboxIndex = lightboxItemId === null
    ? -1
    : filteredMedia.findIndex((item) => item.id === lightboxItemId);
  const activeLightboxItem = lightboxIndex >= 0 ? filteredMedia[lightboxIndex] : null;

  // If the selected media disappears from the current conversation, close the
  // viewer instead of retaining a stale selection that could reopen later.
  useEffect(() => {
    if (lightboxItemId !== null && lightboxIndex < 0) {
      setLightboxItemId(null);
    }
  }, [lightboxItemId, lightboxIndex]);

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (lightboxIndex < 0 || filteredMedia.length < 2) return;
    const previousIndex = lightboxIndex === 0 ? filteredMedia.length - 1 : lightboxIndex - 1;
    setLightboxItemId(filteredMedia[previousIndex].id);
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (lightboxIndex < 0 || filteredMedia.length < 2) return;
    const nextIndex = lightboxIndex === filteredMedia.length - 1 ? 0 : lightboxIndex + 1;
    setLightboxItemId(filteredMedia[nextIndex].id);
  };

  return (
    <div className={`flex flex-col h-full bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] relative z-20 select-none overflow-hidden ${reduceMotion ? '' : 'animate-in fade-in duration-200'}`}>
      {/* Toast */}
      {toastMessage && (
        <div className={`fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color)]/50 text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} flex items-center gap-2 ${reduceMotion ? '' : 'animate-in fade-in slide-in-from-top-2'}`}>
          <Sparkles className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* GALLERY TOP SUB-HEADER BAR */}
      <div className="p-3 pb-2 shrink-0">
        <div className="bg-[var(--nova-surface-raised)]/90 backdrop-blur-xl border border-[var(--nova-border-color)] rounded-2xl p-3 flex flex-col gap-2.5 shadow-xl shadow-black/60">
          {/* Top row: Title & Quick close */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[var(--nova-text-primary)] leading-tight">
                  Shared Media
                </h2>
                <p className="text-[10px] text-[var(--nova-text-primary)]/50">
                  {allMediaItems.length} photos & videos with {displayName.split(' ')[0]}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className={`w-8 h-8 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)]/70 hover:text-[var(--nova-text-primary)] flex items-center justify-center cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'}`}
              title="Return to chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search Bar within Shared Media */}
          <div className="bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] focus-within:border-[var(--nova-accent-color)]/60 rounded-xl px-2.5 py-1.5 flex items-center gap-2 shadow-inner">
            <Search className="w-3.5 h-3.5 text-[var(--nova-text-primary)]/40 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by caption or message..."
              className="w-full bg-transparent text-xs text-[var(--nova-text-primary)] placeholder-[var(--nova-text-secondary)]/40 focus:outline-none min-w-0"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-[var(--nova-text-primary)]/40 hover:text-[var(--nova-text-primary)] text-xs cursor-pointer"
                aria-label="Clear media search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Segmented Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-[var(--nova-surface-high)] rounded-xl border border-[var(--nova-border-color)]">
            <button
              onClick={() => setFilter('all')}
              className={`flex-1 py-1 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                filter === 'all'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                  : 'text-[var(--nova-text-primary)]/60 hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
            >
              <span>All ({allMediaItems.length})</span>
            </button>

            <button
              onClick={() => setFilter('photos')}
              className={`flex-1 py-1 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                filter === 'photos'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                  : 'text-[var(--nova-text-primary)]/60 hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
            >
              <ImageIcon className="w-3 h-3" />
              <span>Photos ({photosCount})</span>
            </button>

            <button
              onClick={() => setFilter('videos')}
              className={`flex-1 py-1 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                filter === 'videos'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                  : 'text-[var(--nova-text-primary)]/60 hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
            >
              <Film className="w-3 h-3" />
              <span>Videos ({videosCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* MEDIA GRID SCROLL AREA */}
      <div className="flex-1 overflow-y-auto px-3 pb-8 no-scrollbar space-y-5">
        {filteredMedia.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-20 text-center text-[var(--nova-text-primary)]/50 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-color)] flex items-center justify-center text-[var(--nova-text-primary)]/30">
              <ImageIcon className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--nova-text-primary)]/80">No media found</p>
              <p className="text-xs text-[var(--nova-text-primary)]/40 mt-0.5">
                {searchQuery
                  ? `No matches found for "${searchQuery}"`
                  : 'Photos and videos shared in this conversation will appear here'}
              </p>
            </div>
          </div>
        ) : (
          /* Grouped Media Lists */
          Object.entries(groupedMedia).map(([groupTitle, items]) => (
            <div key={groupTitle} className="space-y-2">
              {/* Timeline Header (Anti-slop clean text metadata with dot separator) */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--nova-text-primary)]/70">
                  <Calendar className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
                  <span>{groupTitle}</span>
                  <span className="text-[var(--nova-text-primary)]/30" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--nova-text-primary)]/40 font-normal">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              {/* 3-Column Media Grid */}
              <div className="grid grid-cols-3 gap-1.5">
                {items.map((item) => {
                  const globalIndex = filteredMedia.findIndex((media) => media.id === item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Open ${item.type} ${globalIndex + 1}: ${item.caption || item.date}`}
                      onClick={() => setLightboxItemId(item.id)}
                      className={`group relative block w-full aspect-square rounded-xl overflow-hidden bg-[#181922] border border-[var(--fixed-white-5)] hover:border-[var(--nova-accent-color)]/60 cursor-pointer shadow-md p-0 text-left ${reduceMotion ? '' : 'transition-all duration-200 active:scale-[0.97]'}`}
                    >
                      {/* Media Image / Thumbnail */}
                      <LazyMedia
                        src={getThumbnailUrl(item)}
                        alt={item.caption || 'Shared media'}
                        className={`w-full h-full object-cover ${reduceMotion ? '' : 'group-hover:scale-108 transition-transform duration-300'}`}
                      />

                      {/* Video Indicator Overlay */}
                      {item.type === 'video' && (
                        <>
                          <div className={`absolute inset-0 bg-[var(--nova-canvas)]/30 ${reduceMotion ? '' : 'group-hover:bg-[var(--nova-canvas)]/10 transition-colors'}`} />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className={`w-8 h-8 rounded-full bg-[var(--nova-canvas)]/60 ${reduceMotion ? 'backdrop-blur-sm' : 'group-hover:bg-[var(--nova-accent-color)] backdrop-blur-md transition-colors'} flex items-center justify-center text-[var(--nova-text-primary)] shadow-lg`}>
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            </div>
                          </div>
                          {item.duration && (
                            <div className="absolute bottom-1 right-1 bg-[var(--nova-canvas)]/70 backdrop-blur-md px-1.5 py-0.5 rounded text-[9px] font-mono font-medium text-[var(--nova-text-primary)]/90">
                              {item.duration}
                            </div>
                          )}
                        </>
                      )}

                      {/* Hover subtle gradient overlay */}
                      <div data-testid="shared-media-caption-overlay"
                        className={`absolute inset-0 bg-gradient-to-t from-[var(--nova-canvas)]/60 via-transparent to-transparent ${reduceMotion ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'} flex items-end p-1.5 pointer-events-none`}>
                        <span className="text-[9px] text-[var(--nova-text-primary)] truncate font-medium">
                          {item.caption || item.date}
                        </span>
                      </div>

                      {/* Zoom hint icon (photos) */}
                      {item.type === 'image' && (
                        <div data-testid="shared-media-zoom-overlay"
                          className={`absolute inset-0 flex items-center justify-center pointer-events-none ${reduceMotion ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'}`}>
                          <div className={`w-10 h-10 rounded-full bg-[var(--nova-canvas)]/60 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} flex items-center justify-center text-[var(--nova-text-primary)] shadow-lg`}>
                            <Maximize2 className="w-4 h-4" />
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {activeLightboxItem && lightboxIndex !== null && (
        <MediaLightbox
          key={activeLightboxItem.id}
          item={activeLightboxItem}
          index={lightboxIndex}
          count={filteredMedia.length}
          onClose={() => setLightboxItemId(null)}
          onPrevious={handlePrev}
          onNext={handleNext}
          onCloseGallery={onClose}
          onJumpToMessage={onJumpToMessage}
          showToast={showToast}
        />
      )}

    </div>
  );
};
