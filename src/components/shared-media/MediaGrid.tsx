import React, { forwardRef, useRef, useImperativeHandle } from 'react';
import { IconCalendar as Calendar } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { SharedMediaItem } from '../../types/messenger';

export interface MediaGridHandle {
  scrollToTop: () => void;
}

interface MediaGridProps {
  filteredMedia: SharedMediaItem[];
  groupedMedia: Record<string, SharedMediaItem[]>;
  selectedIds: Set<string>;
  selectionMode: boolean;
  lightboxIndex: number | null;
  setLightboxIndex: (index: number | null) => void;
  getThumbnailUrl: (item: SharedMediaItem) => string;
  onToggleSelection: (id: string) => void;
  onJumpToMessage: (messageId: string) => void;
  setSelectionMode: (value: boolean) => void;
  t: TFunction<'translation', undefined>;
}

export const MediaGrid = forwardRef<MediaGridHandle, MediaGridProps>(
  (
    {
      filteredMedia,
      groupedMedia,
      selectedIds,
      selectionMode,
      lightboxIndex,
      setLightboxIndex,
      getThumbnailUrl,
      onToggleSelection,
      onJumpToMessage,
      setSelectionMode,
      t,
    },
    forwardedRef
  ) => {
    const gridContainerRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(forwardedRef, () => ({
      scrollToTop: () => gridContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' }),
    }), []);

    if (filteredMedia.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-center text-[var(--nova-text-primary)]/50 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-color)] flex items-center justify-center text-[var(--nova-text-primary)]/30">
            <span className="w-7 h-7">🖼️</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--nova-text-primary)]/80">No media found</p>
            <p className="text-xs text-[var(--nova-text-primary)]/40 mt-0.5">
              Photos and videos shared in this conversation will appear here
            </p>
          </div>
        </div>
      );
    }

    return (
      <div ref={gridContainerRef} className="flex-1 overflow-y-auto px-3 pb-8 no-scrollbar space-y-5" role="list">
        {Object.entries(groupedMedia).map(([groupTitle, items]) => (
          <div key={groupTitle} className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--nova-text-primary)]/70">
                <span className="w-3.5 h-3.5">📅</span>
                <span>{groupTitle}</span>
                <span className="text-[var(--nova-text-primary)]/30" aria-hidden="true">·</span>
                <span className="text-[var(--nova-text-primary)]/40 font-normal">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="list">
              {items.map((item) => {
                const globalIndex = filteredMedia.findIndex((m) => m.id === item.id);
                const isSelected = selectedIds.has(item.id);

                return (
                  <div
                    key={item.id}
                    onClick={() => selectionMode ? onToggleSelection(item.id) : setLightboxIndex(globalIndex)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (!selectionMode) {
                        setSelectionMode(true);
                        onToggleSelection(item.id);
                      }
                    }}
                    className={`group relative aspect-square rounded-xl overflow-hidden bg-[#181922] border border-white/5 cursor-pointer shadow-md transition-all duration-200 active:scale-[0.97] ${isSelected ? 'ring-2 ring-[var(--nova-accent-color)] ring-offset-2 ring-offset-black' : 'hover:border-[var(--nova-accent-color)]/60'}`}
                    role="listitem"
                  >
                    <LazyMedia
                      src={getThumbnailUrl(item)}
                      alt={`Media ${globalIndex + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <svg className="w-8 h-8 text-[var(--nova-accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      </div>
                    )}
                    {lightboxIndex === globalIndex && (
                      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-xs font-mono">
                        {globalIndex + 1}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }
);