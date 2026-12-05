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
  isTrimming: boolean;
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
  isTrimming,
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
      const move = (moveEvent: PointerEvent) => move(moveEvent.clientX);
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
            onClick={() => { /* onDiscard */ }}
            className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400 flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
            title="Discard recording"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#1a1b24] border border-[var(--nova-accent-color)]/45 shadow-lg shadow-black/50 shrink-0">
            {stagedVideo.url && (
              <video
                ref={stagedVideo.thumbnail ? undefined : /* videoElementRef */}
                src={stagedVideo.url}
                autoPlay
                muted
                playsInline
                loop
                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                aria-label="Video preview"
              />
            )}
            {stagedVideo.thumbnail && !stagedVideo.url && (
              <img
                src={stagedVideo.thumbnail}
                alt="Staged video thumbnail"
                className="w-full h-full object-cover"
              )}
            }
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 flex items-center justify-center text-[var(--nova-text-primary)] shrink-0">
                <Video className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              </div>
            </div>
            {stagedVideo.duration && (
              <div className="absolute bottom-1 right-1 bg-[var(--nova-canvas)]/70 backdrop-blur-md px-1.5 py-0.5 rounded nova-caption font-mono font-semibold text-[var(--nova-text-primary)]">
                {stagedVideo.duration}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <span className="nova-caption font-mono font-semibold text-[var(--nova-text-secondary)] block">
              {stagedVideo.duration} • {stagedVideo.width ? `${stagedVideo.width}×${stagedVideo.height}` : 'Video'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => { /* onRerecord */ }}
            className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-color)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
            title="Rerecord"
          >
            <Refresh className="w-4 h-4" />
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

  // We need to handle the case where stagedVideo is null
  if (!stagedVideo) return null;

  // For the full trim editor with controls
  return (
    <div className="flex w-full flex-col gap-2 animate-in fade-in duration-200 select-none">
      <div className="flex items-center justify-between w-full">
        <button
          type="button"
          onClick={() => { /* onDiscard */ }}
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
    );
  };

  if (!stagedVideo) return null;

  return (
    <div className="flex w-full flex-col gap-2 animate-in fade-in duration-200 select-none">
      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={() => { /* onDiscard */ }}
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
              <Video className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" />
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
            playsInline
            muted
            preload="metadata"
          />
          <div ref={trimTrackRef} className="relative h-10 flex-1 touch-none select-none">
            <div className="absolute inset-x-0 top-1 h-1 rounded-full bg-[var(--nova-overlay-medium)]" />
            <div
              className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--nova-accent-color)]"
              style={{
                left: `${Math.min(100, Math.max(0, (trimStart / trimDuration) * 100))}%`,
                right: `${100 - Math.min(100, Math.max(0, (trimEnd / trimDuration) * 100))}%`,
              }}
            />
            <button
              type="button"
              aria-label="Trim start"
              onPointerDown={(e) => { /* beginTrimDrag('start') */ }}
              className="absolute top-1/2 h-8 w-1.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full bg-[var(--nova-text-primary)] shadow-md transition hover:scale-y-110"
              style={{ left: `${Math.min(100, Math.max(0, (trimStart / trimDuration) * 100))}%` }}
            />
            <button
              type="button"
              aria-label="Trim end"
              onPointerDown={() => { /* beginTrimDrag('end') */ }}
              className="absolute top-1/2 h-8 w-1.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full bg-[var(--nova-text-primary)] shadow-md transition hover:scale-y-110"
              style={{ left: `${Math.min(100, Math.max(0, (trimEnd / trimDuration) * 100))}%` }}
            />
          </div>
        </div>
      </div>
    );
  };

  if (!stagedVideo) return null;

  return (
    <div className="flex w-full flex-col gap-2 animate-in fade-in duration-200 select-none">
      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={() => { /* onDiscard */ }}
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
    );
  };
};

export default VideoTrimEditor;