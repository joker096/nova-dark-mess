import React from 'react';
import { Calendar } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { SharedMediaItem } from '../../types/messenger';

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
  t: TFunction<'translation', undefined>;
}

export const MediaGrid: React.FC<MediaGridProps> = ({
  filteredMedia,
  groupedMedia,
  selectedIds,
  selectionMode,
  lightboxIndex,
  setLightboxIndex,
  getThumbnailUrl,
  onToggleSelection,
  onJumpToMessage,
  t,
}) => {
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
    <div className="flex-1 overflow-y-auto px-3 pb-8 no-scrollbar space-y-5" role="list">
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
                  onClick={() => selectionMode ? toggleSelection(item.id) : setLightboxIndex(globalIndex)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!selectionMode) {
                      setSelectionMode(true);
                      toggleSelection(item.id);
                    }
                  }}
                  className={`group relative aspect-square rounded-xl overflow-hidden bg-[#181922] border border-white/5 cursor-pointer shadow-md transition-all duration-200 active:scale-[0.97] ${isSelected ? 'ring-2 ring-[var(--nova-accent-color)] ring-offset-2 ring-offset-black' : 'hover:border-[var(--nova-accent-color)]/60'}`}
                  role="listitem"
                  aria-selected={isSelected}
                  aria-label={`${item.type === 'image' ? 'Photo' : 'Video'}, ${item.caption || item.date}`}
                >
                  <LazyMedia
                    src={getThumbnailUrl(item)}
                    alt={item.caption || 'Shared media'}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-300"
                    eager={isSelected}
                  />

                  {item.type === 'video' && (
                    <>
                      <div className="absolute inset-0 bg-[var(--nova-canvas)]/30 group-hover:bg-[var(--nova-canvas)]/10 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-canvas)]/60 group-hover:bg-[var(--nova-accent-color)] backdrop-blur-md flex items-center justify-center text-[var(--nova-text-primary)] shadow-lg transition-colors shrink-0">
                          <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5">▶</span>
                        </div>
                      </div>
                      {item.duration && (
                        <div className="absolute bottom-1 right-1 bg-[var(--nova-canvas)]/70 backdrop-blur-md px-1.5 py-0.5 rounded nova-caption font-mono font-medium text-[var(--nova-text-primary)]/90">
                          {item.duration}
                        </div>
                      )}
                    </>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--nova-canvas)]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-1.5 pointer-events-none">
                    <span className="nova-caption text-[var(--nova-text-primary)] truncate font-medium">{item.caption || item.date}</span>
                  </div>

                  {item.type === 'image' && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-canvas)]/60 backdrop-blur-md flex items-center justify-center text-[var(--nova-text-primary)] shadow-lg shrink-0">
                        <span className="w-4 h-4 sm:w-5 sm:h-5">🔍</span>
                      </div>
                    </div>
                  )}

                  {isSelected && (
                    <div className="absolute top-1 right-1 z-10">
                      <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-white shadow-lg">
                        <span className="w-3.5 h-3.5">✓</span>
                      </div>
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
};