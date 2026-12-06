import React from 'react';
import { IconTrash as Trash2, IconRefresh as Refresh, IconSend as Send, IconVideo as Video, IconRotate as Rotate } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { Typography } from '@/lib/ui';
import { COMPOSER_BUTTON } from '@/lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface StagedVideoPreviewProps {
  stagedVideo: {
    url: string;
    thumbnail?: string;
    duration: string;
    durationSeconds: number;
    width?: number;
    height?: number;
  } | null;
  isTrimming: boolean;
  onDiscard: () => void;
  onRerecord: () => void;
  onSend: () => void;
  onSchedule: () => void;
  t: TFunction<'translation', undefined>;
}

export const StagedVideoPreview: React.FC<StagedVideoPreviewProps> = ({
  stagedVideo,
  isTrimming,
  onDiscard,
  onRerecord,
  onSend,
  onSchedule,
  t,
}) => {
  if (!stagedVideo) return null;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex w-full flex-col gap-2 animate-in fade-in duration-200 select-none">
      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={onDiscard}
          className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400 flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
          title="Discard recording"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#1a1b24] border border-[var(--nova-accent-color)]/45 shadow-lg shadow-black/50 shrink-0">
          {stagedVideo.url && (
            <video
              src={stagedVideo.url}
              autoPlay
              muted
              playsInline
              loop
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
          )}
          {stagedVideo.thumbnail && !stagedVideo.url && (
            <img
              src={stagedVideo.thumbnail}
              alt=""
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-[var(--nova-text-primary)] shrink-0">
              <Video className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            </div>
          </div>
          {stagedVideo.duration && (
            <div className="absolute bottom-1 right-1 bg-[var(--nova-canvas)]/70 backdrop-blur-md px-1.5 py-0.5 rounded nova-caption font-mono font-semibold text-[var(--nova-text-primary)]">
              {stagedVideo.duration}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => { /* onRerecord */ }}
          className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
          title="Rerecord"
        >
          <Refresh className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Send"
          onClick={() => { /* onSend */ }}
          className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] touch-manipulation"
          title="Send"
        >
          <Video className="w-4 h-4 ml-0.5" />
        </button>
      </div>
    </div>
  );
};

export default StagedVideoPreview;