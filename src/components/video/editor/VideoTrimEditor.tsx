import React, { useRef, useCallback, useEffect } from 'react';
import { IconTrash as Trash2, IconRefresh as Refresh, IconRotate as Rotate } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface VideoTrimEditorProps {
  stagedVideo: {
    url: string;
    thumbnail?: string;
    duration: string;
    durationSeconds: number;
    width?: number;
    height?: number;
  } | null;
  trimStart: number;
  trimEnd: number;
  trimDuration: number;
  isTrimming: boolean;
  setTrimStart: (value: number) => void;
  setTrimEnd: (value: number) => void;
  onPrepare: () => Promise<any>;
  onSend: () => void;
  onSchedule: () => void;
  onRerecord: () => void;
  onDiscard: () => void;
  t: TFunction<'translation', undefined>;
}

export const VideoTrimEditor: React.FC<VideoTrimEditorProps> = ({
  stagedVideo,
  trimStart,
  trimEnd,
  trimDuration,
  isTrimming,
  setTrimStart,
  setTrimEnd,
  onPrepare,
  onSend,
  onSchedule,
  onRerecord,
  onDiscard,
  t,
}) => {
  if (!stagedVideo) return null;

  const trimTrackRef = useRef<HTMLDivElement>(null);
  const trimPreviewRef = useRef<HTMLVideoElement>(null);

  const isTrimmed = Boolean(stagedVideo) && (trimStart > 0.05 || trimEnd < trimDuration - 0.05);

  const beginTrimDrag = useCallback(
    (handle: 'start' | 'end') => (event: React.PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const track = trimTrackRef.current;
      if (!track) return;
      const move = (clientX: number) => {
        const rect = trimTrackRef.current?.getBoundingClientRect();
        if (!rect || rect.width <= 0) return;
        const value = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * trimDuration;
        if (handle === 'start') setTrimStart(Math.min(value, trimEnd - 0.5));
        else setTrimEnd(Math.max(value, trimStart + 0.5));
      };
      const onMove = (moveEvent: PointerEvent) => move(moveEvent.clientX);
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }, [trimStart, trimEnd, trimDuration, setTrimStart, setTrimEnd]);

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
          <div className="absolute inset-0 bg-black/40" />
        </div>

        <button
          type="button"
          onClick={onRerecord}
          className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
          title="Rerecord"
        >
          <Refresh className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Send"
          onClick={onSend}
          className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] touch-manipulation"
          title="Send"
        >
          <Rotate className="w-4 h-4 ml-0.5" />
        </button>
      </div>

      <div className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/70 p-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="nova-caption font-medium text-[var(--nova-text-secondary)]">
            {isTrimming ? 'Trimming…' : 'Trim video'}
          </span>
          <span className="nova-caption font-mono text-[var(--nova-text-primary)]">
            {formatTime(Math.round(trimStart))} – {formatTime(Math.round(trimEnd))}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <video
            ref={trimPreviewRef}
            src={stagedVideo.url}
            muted
            playsInline
            loop
            className="h-16 w-24 shrink-0 rounded-lg bg-black object-cover group-hover:scale-105 transition duration-300"
            preload="metadata"
          />
          <div className="flex-1 relative" ref={trimTrackRef}>
            <input
              type="range"
              min={0}
              max={trimDuration}
              step={0.1}
              value={trimStart}
              onChange={(e) => setTrimStart(Math.min(parseFloat(e.target.value), trimEnd - 0.5))}
              className="w-full h-2 appearance-none bg-transparent cursor-pointer focus:outline-none"
              disabled={isTrimming}
            />
            <input
              type="range"
              min={0}
              max={trimDuration}
              step={0.1}
              value={trimEnd}
              onChange={(e) => setTrimEnd(Math.max(parseFloat(e.target.value), trimStart + 0.5))}
              className="w-full h-2 appearance-none bg-transparent cursor-pointer focus:outline-none"
              disabled={isTrimming}
            />
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onSchedule}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
          >
            {t('common.schedule')}
          </button>
          <button
            type="button"
            onClick={onSend}
            disabled={isTrimming}
            className="flex-1 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
          >
            {t('common.send')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoTrimEditor;