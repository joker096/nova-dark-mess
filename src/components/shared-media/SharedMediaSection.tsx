import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { ChatMessage, SharedMediaItem } from '../../types/messenger';
import { KATIE_SHARED_MEDIA, CONTACT_PROFILES } from '../../data/mockMessengerData';
import { LazyMedia } from '../LazyMedia';
import { createThumbnail } from '../../lib/media/imageThumbnail';
import { mediaCache } from '../../lib/media/mediaCache';
import { VideoPlayer } from '../VideoPlayer';
import { MediaGrid, MediaGridHandle } from './MediaGrid';
import { MediaLightbox } from './MediaLightbox';
import { MediaToolbar } from './MediaToolbar';

interface SharedMediaSectionProps {
  messages: ChatMessage[];
  contactName?: string;
  contactId?: string;
  onClose: () => void;
  onJumpToMessage?: (messageId: string) => void;
  initialIndex?: number;
}

type MediaFilter = 'all' | 'photos' | 'videos';

interface ThumbnailData {
  url: string;
  blurDataUrl?: string;
  width?: number;
  height?: number;
}

export interface SharedMediaSectionHandle {
  focus: () => void;
  scrollToTop: () => void;
}

const SharedMediaSectionRender = function (
  {
    messages,
    contactName,
    contactId,
    onClose,
    onJumpToMessage,
    initialIndex = 0,
  }: SharedMediaSectionProps,
  forwardedRef: React.ForwardedRef<SharedMediaSectionHandle>
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<MediaGridHandle>(null);
  const thumbnailStripRef = useRef<HTMLDivElement>(null);
  const videoPlayerRef = useRef<any>(null);

  const { t } = useLanguage();
  const profile = contactId ? (CONTACT_PROFILES[contactId] || CONTACT_PROFILES['katie']) : CONTACT_PROFILES['katie'];
  const displayName = contactName || profile.name;

  const [filter, setFilter] = useState<MediaFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(initialIndex >= 0 ? initialIndex : null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [thumbnailCache, setThumbnailCache] = useState<Map<string, any>>(new Map());

  const showToast = useCallback((text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2000);
  }, []);

  const allMediaItems = useMemo(() => {
    const items: SharedMediaItem[] = [];
    messages.forEach((msg: ChatMessage, idx: number) => {
      if (msg.images && msg.images.length > 0) {
        msg.images.forEach((imgUrl: string, imgIdx: number) => {
          items.push({
            id: `${msg.id}-img-${imgIdx}`,
            type: 'image',
            url: imgUrl,
            thumbnail: imgUrl,
            date: new Date(msg.createdAt || Date.now()).toISOString(),
            monthGroup: new Date(msg.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
            messageId: msg.id,
          });
        });
      }
      if (msg.videoMessage) {
        items.push({
          id: `${msg.id}-vid`,
          type: 'video',
          url: msg.videoMessage.url,
          thumbnail: msg.videoMessage.thumbnail || msg.videoMessage.url,
          date: new Date(msg.createdAt || Date.now()).toISOString(),
          monthGroup: new Date(msg.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          messageId: msg.id,
        });
      }
      if (msg.videoNote && msg.videoNote.url) {
        items.push({
          id: `${msg.id}-vidnote`,
          type: 'video',
          url: msg.videoNote.url,
          thumbnail: msg.videoNote.thumbnail || msg.videoNote.url,
          date: new Date(msg.createdAt || Date.now()).toISOString(),
          monthGroup: new Date(msg.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          messageId: msg.id,
        });
      }
    });
    return items;
  }, [messages]);

  const filteredMedia = useMemo(() => {
    let result = allMediaItems;
    if (filter !== 'all') {
      result = result.filter((item) => (filter === 'photos' ? item.type === 'image' : item.type === 'video'));
    }
    if (searchQuery) {
      result = result.filter((item) => item.id.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    return result;
  }, [allMediaItems, filter, searchQuery]);

  const groupedMedia = useMemo(() => {
    const groups: Record<string, SharedMediaItem[]> = {};
    filteredMedia.forEach((item) => {
      const date = new Date(item.date);
      const monthKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      if (!groups[monthKey]) groups[monthKey] = [];
      groups[monthKey].push(item);
    });
    return groups;
  }, [filteredMedia]);

  const activeLightboxItem = lightboxIndex !== null ? filteredMedia[lightboxIndex] : null;

  const [zoom, setZoom] = useState({ scale: 1, x: 0, y: 0, velocityX: 0, velocityY: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragPos = useRef({ x: 0, y: 0 });
  const animationFrameRef = useRef<number | undefined>(undefined);
  const lastTouchDistance = useRef(0);
  const lastTouchCenter = useRef({ x: 0, y: 0 });
  const isPinching = useRef<{ scale: number; distance: number } | false>(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerLightboxRef = useRef<HTMLDivElement>(null);

  const clampScale = useCallback((value: number) => Math.min(4, Math.max(1, Math.round(value * 4) / 4)), []);

  const setZoomScale = useCallback((value: number) => {
    const scale = clampScale(value);
    setZoom({ scale, x: 0, y: 0, velocityX: 0, velocityY: 0 });
  }, [clampScale]);

  const clampPosition = useCallback(
    (scale: number, x: number, y: number) => {
      if (scale <= 1) return { x: 0, y: 0 };
      const container = containerLightboxRef.current;
      const img = imgRef.current;
      if (!container || !img) return { x: 0, y: 0 };
      const cr = container.getBoundingClientRect();
      const ir = img.getBoundingClientRect();
      const maxX = Math.max(0, (ir.width * scale - cr.width) / 2);
      const maxY = Math.max(0, (ir.height * scale - cr.height) / 2);
      return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
    },
    []
  );

  const applyMomentum = useCallback(() => {
    setZoom((prev) => {
      if (Math.abs(prev.velocityX) < 0.1 && Math.abs(prev.velocityY) < 0.1) {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        return { ...prev, velocityX: 0, velocityY: 0 };
      }
      const friction = 0.95;
      const nextX = prev.x + prev.velocityX;
      const nextY = prev.y + prev.velocityY;
      const clamped = clampPosition(prev.scale, nextX, nextY);
      animationFrameRef.current = requestAnimationFrame(applyMomentum);
      return { ...prev, x: clamped.x, y: clamped.y, velocityX: prev.velocityX * friction, velocityY: prev.velocityY * friction };
    });
  }, [clampPosition]);

  const handleZoomWheel = useCallback((e: WheelEvent) => {
    if (e.cancelable) e.preventDefault();
    if (activeLightboxItem?.type !== 'image') return;
    setZoom((prev) => {
      const scale = clampScale(prev.scale - e.deltaY * 0.002);
      const clamped = clampPosition(scale, 0, 0);
      return { scale, x: clamped.x, y: clamped.y, velocityX: 0, velocityY: 0 };
    });
  }, [activeLightboxItem, clampScale, clampPosition]);

  const handleZoomDblClick = useCallback(() => {
    if (activeLightboxItem?.type !== 'image') return;
    setZoom((prev) =>
      prev.scale > 1
        ? { scale: 1, x: 0, y: 0, velocityX: 0, velocityY: 0 }
        : { scale: 2, x: 0, y: 0, velocityX: 0, velocityY: 0 }
    );
  }, [activeLightboxItem]);

  const handleZoomPointerDown = useCallback((e: React.PointerEvent) => {
    if (activeLightboxItem?.type !== 'image' || zoom.scale <= 1) return;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    dragPos.current = { x: zoom.x, y: zoom.y };
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    e.target instanceof Element && e.target.setPointerCapture(e.pointerId);
  }, [activeLightboxItem, zoom.scale, zoom.x, zoom.y]);

  const handleZoomPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return;
    const next = clampPosition(zoom.scale, dragPos.current.x + e.clientX - dragStart.current.x, dragPos.current.y + e.clientY - dragStart.current.y);
    const velocityX = next.x - dragPos.current.x;
    const velocityY = next.y - dragPos.current.y;
    dragPos.current = next;
    setZoom((prev) => ({ ...prev, x: next.x, y: next.y, velocityX, velocityY }));
  }, [dragging, dragPos, dragStart, zoom.scale, clampPosition]);

  const handleZoomPointerUp = useCallback(() => {
    setDragging(false);
    applyMomentum();
  }, [applyMomentum]);

  const handleTouchStartInternal = useCallback((e: TouchEvent) => {
    if (activeLightboxItem?.type !== 'image') return;
    if (e.touches.length === 2) {
      isPinching.current = { scale: zoom.scale, distance: 0 };
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      lastTouchDistance.current = distance;
      lastTouchCenter.current = { x: (touch1.clientX + touch2.clientX) / 2, y: (touch1.clientY + touch2.clientY) / 2 };
      isPinching.current = { scale: zoom.scale, distance };
    } else if (e.touches.length === 1 && zoom.scale > 1) {
      setDragging(true);
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      dragPos.current = { x: zoom.x, y: zoom.y };
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
  }, [activeLightboxItem, zoom.scale, zoom.x, zoom.y]);

  const handleTouchMoveInternal = useCallback((e: TouchEvent) => {
    if (activeLightboxItem?.type !== 'image') return;
    if (e.touches.length === 2 && isPinching.current) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      const centerX = (touch1.clientX + touch2.clientX) / 2;
      const centerY = (touch1.clientY + touch2.clientY) / 2;

      const scaleChange = distance / lastTouchDistance.current;
      const newScale = clampScale(zoom.scale * scaleChange);

      const dx = centerX - lastTouchCenter.current.x;
      const dy = centerY - lastTouchCenter.current.y;

      setZoom((prev) => {
        const clamped = clampPosition(newScale, prev.x + dx, prev.y + dy);
        return { ...prev, scale: newScale, x: clamped.x, y: clamped.y };
      });

      lastTouchDistance.current = distance;
      lastTouchCenter.current = { x: centerX, y: centerY };
    } else if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - dragStart.current.x;
      const dy = e.touches[0].clientY - dragStart.current.y;
      const next = clampPosition(zoom.scale, dragPos.current.x + dx, dragPos.current.y + dy);
      const velocityX = next.x - dragPos.current.x;
      const velocityY = next.y - dragPos.current.y;
      dragPos.current = next;
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      setZoom((prev) => ({ ...prev, x: next.x, y: next.y, velocityX, velocityY }));
    }
  }, [activeLightboxItem, zoom.scale, zoom.x, zoom.y, dragging, dragPos, dragStart, clampScale, clampPosition]);

  const handleTouchEndInternal = useCallback((e: TouchEvent) => {
    if (e.touches.length < 2) isPinching.current = false;
    if (e.touches.length === 0 && dragging) {
      setDragging(false);
      applyMomentum();
    }
  }, [dragging, applyMomentum]);

  const handlePrev = useCallback(() => {
    if (lightboxIndex === null || filteredMedia.length < 2) return;
    setLightboxIndex((prev) => (prev === null ? filteredMedia.length - 1 : prev > 0 ? prev - 1 : filteredMedia.length - 1));
  }, [lightboxIndex, filteredMedia.length]);

  const handleNext = useCallback(() => {
    if (lightboxIndex === null || filteredMedia.length < 2) return;
    setLightboxIndex((prev) => (prev === null ? 0 : prev < filteredMedia.length - 1 ? prev + 1 : 0));
  }, [lightboxIndex, filteredMedia.length]);

  const handleSelect = useCallback((index: number | null) => {
    setLightboxIndex(index);
  }, []);

  const handleJumpToMessage = useCallback((messageId: string) => {
    onJumpToMessage?.(messageId);
  }, [onJumpToMessage]);

  const onSavePhoto = useCallback(() => {
    if (activeLightboxItem) {
      const a = document.createElement('a');
      a.href = activeLightboxItem.url;
      a.download = activeLightboxItem.url.split('/').pop() || 'media';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(t('media.saved'));
    }
  }, [activeLightboxItem, showToast, t]);

  const onShare = useCallback(() => {
    if (activeLightboxItem && navigator.share) {
      navigator.share({
        title: 'Shared Media',
        url: activeLightboxItem.url,
      }).catch(() => {});
    }
  }, [activeLightboxItem]);

  const onSelectMessage = useCallback((messageId: string) => {
    onJumpToMessage?.(messageId);
  }, [onJumpToMessage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (selectionMode) {
        if (e.key === 'Escape') setSelectionMode(false);
        return;
      }
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (activeLightboxItem) {
          setSelectedIds((prev) => {
            const next = new Set(prev);
            next.add(activeLightboxItem.id);
            return next;
          });
          setSelectionMode(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, selectionMode, activeLightboxItem, handlePrev, handleNext]);

  useEffect(() => {
    if (lightboxIndex !== null) {
      const nextIndex = Math.min(lightboxIndex + 1, filteredMedia.length - 1);
      const prevIndex = Math.max(lightboxIndex - 1, 0);
      [nextIndex, prevIndex].forEach((idx) => {
        const item = filteredMedia[idx];
        if (item && item.type === 'image') {
          const link = document.createElement('link');
          link.rel = 'prefetch';
          link.href = item.url;
          document.head.appendChild(link);
        }
      });
    }
  }, [lightboxIndex, filteredMedia]);

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(filteredMedia.map((m) => m.id)));
  }, [filteredMedia]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  useImperativeHandle(forwardedRef, () => ({
    focus: () => containerRef.current?.focus(),
    scrollToTop: () => gridRef.current?.scrollToTop(),
  }), []);

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-full bg-[var(--nova-surface)]"
      data-testid="shared-media-section"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border-subtle)] shrink-0">
        <Typography.Title size="lg" as="h2" className="text-[var(--nova-text-primary)]">
          {t('sharedMedia.title', { name: displayName })}
        </Typography.Title>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectionMode(!selectionMode)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition min-h-[44px] ${
              selectionMode
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
            }`}
          >
            {selectionMode ? t('sharedMedia.cancelSelection') : t('sharedMedia.select')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-h-[44px] min-w-[44px]"
            aria-label={t('common.close')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {selectionMode && (
          <div className="px-4 py-2 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-accent-color)]/5 flex items-center justify-between gap-2">
            <Typography.Caption className="text-[var(--nova-accent-color)]">
              {t('sharedMedia.selected', { count: selectedIds.size })}
            </Typography.Caption>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAll}
                disabled={selectedIds.size === filteredMedia.length}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-accent-color)] transition disabled:opacity-50"
              >
                {t('sharedMedia.selectAll')}
              </button>
              <button
                type="button"
                onClick={clearSelection}
                disabled={selectedIds.size === 0}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-accent-color)] transition disabled:opacity-50"
              >
                {t('sharedMedia.clear')}
              </button>
            </div>
          </div>
        )}

        <div className="px-4 py-2 border-b border-[var(--nova-border-subtle)] shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex-1 min-w-[150px] relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('sharedMedia.searchPlaceholder')}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]/50"
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--nova-text-muted)] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              {(['all', 'photos', 'videos'] as MediaFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`nova-caption px-3 py-1.5 rounded-xl transition cursor-pointer font-medium flex items-center gap-1.5 min-h-[44px] ${
                    filter === f
                      ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm'
                      : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)]'
                  }`}
                >
                  {f === 'photos' && <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 002-2H6a2 2 0 002-2v12a2 2 0 002 2z" /></svg>}
                  {f === 'videos' && <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 002-2H5a2 2 0 002-2v8a2 2 0 002 2z" /></svg>}
                  {t('sharedMedia.filter.' + f)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredMedia.length === 0 && (
          <div className="flex-1 flex items-center justify-center px-4">
            <div className="text-center text-[var(--nova-text-muted)]">
              <svg className="w-16 h-16 mx-auto mb-4 text-[var(--nova-text-tertiary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 002-2H6a2 2 0 002-2v12a2 2 0 002 2z" /></svg>
              <p className="text-sm font-medium text-[var(--nova-text-secondary)]">{t('sharedMedia.noMedia')}</p>
              <p className="text-xs mt-1">{t('sharedMedia.noMediaDesc')}</p>
            </div>
          </div>
        )}

        {filteredMedia.length > 0 && (
          <div className="flex-1 overflow-hidden flex flex-col">
            <MediaGrid
              ref={gridRef}
              filteredMedia={filteredMedia}
              groupedMedia={groupedMedia}
              selectedIds={selectedIds}
              selectionMode={selectionMode}
              lightboxIndex={lightboxIndex}
              setLightboxIndex={handleSelect}
              getThumbnailUrl={(item) => item.thumbnail || item.url}
              onToggleSelection={toggleSelection}
              onJumpToMessage={handleJumpToMessage}
              setSelectionMode={setSelectionMode}
              t={t}
            />

            <div className="px-4 py-2 border-t border-[var(--nova-border-subtle)] shrink-0">
              <MediaToolbar
                activeLightboxItem={activeLightboxItem}
                filteredMedia={filteredMedia}
                lightboxIndex={lightboxIndex}
                setLightboxIndex={setLightboxIndex}
                zoom={zoom}
                setZoom={setZoom}
                dragging={dragging}
                setDragging={setDragging}
                dragStart={dragStart}
                dragPos={dragPos}
                animationFrameRef={animationFrameRef}
                lastTouchDistance={lastTouchDistance}
                lastTouchCenter={lastTouchCenter}
                isPinching={isPinching}
                videoPlayerRef={videoPlayerRef}
                applyMomentum={applyMomentum}
                clampScale={clampScale}
                clampPosition={clampPosition}
                setZoomScale={setZoomScale}
                handleZoomWheel={handleZoomWheel}
                handleZoomDblClick={handleZoomDblClick}
                handleZoomPointerDown={handleZoomPointerDown}
                handleZoomPointerMove={handleZoomPointerMove}
                handleZoomPointerUp={handleZoomPointerUp}
                handleTouchStartInternal={handleTouchStartInternal}
                handleTouchMoveInternal={handleTouchMoveInternal}
                handleTouchEndInternal={handleTouchEndInternal}
                handlePrev={handlePrev}
                handleNext={handleNext}
                onClose={onClose}
                onSavePhoto={onSavePhoto}
                onShare={onShare}
                onJumpToChat={onSelectMessage}
                onToggleSelection={toggleSelection}
                selectionMode={selectionMode}
                setSelectionMode={setSelectionMode}
                t={t}
              />
            </div>
          </div>
        )}

        {activeLightboxItem && (
          <MediaLightbox
            activeLightboxItem={activeLightboxItem}
            filteredMedia={filteredMedia}
            lightboxIndex={lightboxIndex}
            setLightboxIndex={setLightboxIndex}
            zoom={zoom}
            setZoom={setZoom}
            dragging={dragging}
            setDragging={setDragging}
            dragStart={dragStart}
            dragPos={dragPos}
            animationFrameRef={animationFrameRef}
            lastTouchDistance={lastTouchDistance}
            lastTouchCenter={lastTouchCenter}
            isPinching={isPinching}
            videoPlayerRef={videoPlayerRef}
            applyMomentum={applyMomentum}
            clampScale={clampScale}
            clampPosition={clampPosition}
            setZoomScale={setZoomScale}
            handleZoomWheel={handleZoomWheel}
            handleZoomDblClick={handleZoomDblClick}
            handleZoomPointerDown={handleZoomPointerDown}
            handleZoomPointerMove={handleZoomPointerMove}
            handleZoomPointerUp={handleZoomPointerUp}
            handleTouchStartInternal={handleTouchStartInternal}
            handleTouchMoveInternal={handleTouchMoveInternal}
            handleTouchEndInternal={handleTouchEndInternal}
            handlePrev={handlePrev}
            handleNext={handleNext}
            onClose={onClose}
            onSavePhoto={onSavePhoto}
            onShare={onShare}
            onJumpToChat={onSelectMessage}
            onToggleSelection={toggleSelection}
            selectionMode={selectionMode}
            setSelectionMode={setSelectionMode}
            t={t}
          />
        )}

        {toastMessage && (
          <div
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-sm font-medium shadow-lg animate-in fade-in slide-in-from-bottom-2"
            role="status"
            aria-live="polite"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export const SharedMediaSection = forwardRef<SharedMediaSectionHandle, SharedMediaSectionProps>(SharedMediaSectionRender);
SharedMediaSection.displayName = 'SharedMediaSection';