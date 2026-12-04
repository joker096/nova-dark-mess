import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import {
  IconPlayerPlay as Play,
  IconVolume2 as Volume2,
  IconVolumeOff as VolumeOff,
  IconHeart as Heart,
} from '@tabler/icons-react';
import { ChatMessage } from '../../types/messenger';
import { PREMIUM_THEMES } from './constants';
import { formatRelativeTime } from '../../lib/ui/relativeTime';
import type { TFunction } from 'i18next';
import { AttachmentBubble } from './AttachmentBubble';

// Simple inline reaction picker for video messages
const QuickReactionPicker: React.FC<{
  position: { x: number; y: number };
  onSelect: (emoji: string) => void;
  onClose: () => void;
  quickReactions: string[];
  currentReactions: string[];
}> = ({ position, onSelect, onClose, quickReactions, currentReactions }) => {
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const picker = document.querySelector('[data-quick-reaction-picker]');
      if (picker && !picker.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Portalled: inside the message list the picker would be capped by the
  // list's own stacking context and end up under the header.
  return createPortal(
    <div
      data-quick-reaction-picker
      style={{ left: position.x, top: position.y }}
      className="fixed z-[80] rounded-2xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 p-2 shadow-2xl backdrop-blur-xl animate-in zoom-in-95 fade-in duration-150"
    >
      <div className="flex max-w-[280px] flex-wrap gap-1.5">
        {quickReactions.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => {
              onSelect(emoji);
              onClose();
            }}
            className={`rounded-xl p-2 transition ${
              currentReactions.includes(emoji)
                ? 'bg-[var(--nova-accent-color)]/30 ring-2 ring-[var(--nova-accent-color)]'
                : 'hover:bg-[var(--nova-overlay-medium)]'
            }`}
            aria-label={emoji}
          >
            <span className="text-xl">{emoji}</span>
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
};

const QUICK_REACTIONS = ['❤️', '🔥', '👍', '😂', '😱', '👏', '🥰', '🎉'];

interface VideoMessageBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend?: (messageId: string) => void;
  activeReactionMsgId?: string | null;
  setActiveReactionMsgId?: (id: string | null) => void;
  t: TFunction;
  theme: typeof PREMIUM_THEMES.default;
  bubbleRadius?: string;
  embedded?: boolean;
  onAddReaction?: (messageId: string, emoji: string) => void;
}

export const VideoMessageBubble: React.FC<VideoMessageBubbleProps> = ({
  msg,
  isMe,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  t,
  theme,
  bubbleRadius,
  embedded = false,
  onAddReaction,
}) => {
  const { t: tLocal } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [reactionPickerPos, setReactionPickerPos] = useState({ x: 0, y: 0 });
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);

  const formatMsgTime = useCallback(
    (message: ChatMessage): string => {
      if (message.createdAt) {
        return formatRelativeTime(message.createdAt, tLocal);
      }
      return message.time;
    },
    [tLocal],
  );

  const { videoMessage } = msg;
  if (!videoMessage) return null;

  const formatClock = (seconds: number): string => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const durationLabel = videoMessage.duration || formatClock(videoMessage.durationSeconds);
  const totalSeconds = mediaDuration || videoMessage.durationSeconds || 0;
  const progress = totalSeconds > 0 ? Math.min(1, currentTime / totalSeconds) : 0;
  const aspectRatio =
    videoMessage.width && videoMessage.height
      ? `${videoMessage.width} / ${videoMessage.height}`
      : '16 / 9';

  const togglePlay = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => setIsPlaying(false));
    } else {
      video.pause();
    }
  }, []);

  const toggleMute = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      const video = videoRef.current;
      if (!video || !totalSeconds) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      video.currentTime = ratio * totalSeconds;
      setCurrentTime(ratio * totalSeconds);
    },
    [totalSeconds],
  );

  const openReactionPicker = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setReactionPickerPos({
      x: Math.max(8, Math.min(rect.left, window.innerWidth - 300)),
      y: Math.max(8, rect.top - 56),
    });
    setShowReactionPicker(true);
  }, []);

  const reactions = videoMessage.reactions || [];

  const media = (
    <>
      <div
        className="relative overflow-hidden rounded-xl bg-black select-none"
        style={{ aspectRatio, maxHeight: '22rem' }}
      >
        {videoMessage.url ? (
          <video
            ref={videoRef}
            src={videoMessage.url}
            poster={videoMessage.thumbnail}
            playsInline
            muted={isMuted}
            loop
            preload="metadata"
            className="h-full w-full object-cover"
            onLoadedMetadata={(e) => {
              const video = e.currentTarget;
              setMediaDuration(video.duration);
              setIsMuted(video.muted);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onClick={togglePlay}
          />
        ) : videoMessage.thumbnail ? (
          <img
            src={videoMessage.thumbnail}
            alt={t('chat.videoMessage')}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--nova-text-muted)]">
            <Play className="h-8 w-8" />
          </div>
        )}

        {/* Center play affordance, hidden while playing */}
        {!isPlaying && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/25 transition hover:bg-black/15 cursor-pointer"
            aria-label={t('common.play')}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#14151a] shadow-lg backdrop-blur-sm transition active:scale-95">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </button>
        )}

        {/* Duration pill */}
        <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/65 px-2 py-0.5 nova-caption font-mono text-white backdrop-blur-sm">
          {durationLabel}
        </span>

        {/* Mute toggle */}
        <button
          type="button"
          onClick={toggleMute}
          className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/70 active:scale-95 cursor-pointer"
          aria-label={isMuted ? t('common.unmute') : t('common.mute')}
          title={isMuted ? t('common.unmute') : t('common.mute')}
        >
          {isMuted ? <VolumeOff className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        {/* Scrubber */}
        {videoMessage.url && (isPlaying || currentTime > 0) && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2">
            <div
              className="h-1.5 cursor-pointer rounded-full bg-white/25"
              onClick={handleProgressClick}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalSeconds)}
              aria-valuenow={Math.round(currentTime)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  const video = videoRef.current;
                  if (!video) return;
                  video.currentTime = Math.max(
                    0,
                    Math.min(totalSeconds, video.currentTime + (e.key === 'ArrowRight' ? 5 : -5)),
                  );
                }
              }}
            >
              <div
                className="h-full rounded-full bg-[var(--nova-accent-color,#ff4e18)]"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between nova-caption font-mono text-white/80">
              <span>{formatClock(currentTime)}</span>
              <span>{formatClock(totalSeconds)}</span>
            </div>
          </div>
        )}
      </div>

      {reactions.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {reactions.map((reaction, idx) => (
            <button
              key={`${reaction.emoji}-${idx}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddReaction?.(msg.id, reaction.emoji);
              }}
              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition active:scale-95 cursor-pointer ${
                reaction.fromMe
                  ? 'border-[var(--nova-accent-color,#ff4e18)]/50 bg-[var(--nova-accent-color,#ff4e18)]/20 text-[var(--nova-accent-color,#ff4e18)]'
                  : 'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
            >
              <span>{reaction.emoji}</span>
              <span className="font-mono nova-caption">{reaction.count}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div className="w-full">{media}</div>;
  }

  return (
    <AttachmentBubble
      msg={msg}
      isMine={isMe}
      t={t}
      theme={theme}
      bubbleRadius={bubbleRadius}
      timeLabel={formatMsgTime(msg)}
      onReplyMessage={onReplyMessage}
      onJumpToMessage={onJumpToMessage}
      onRetrySend={onRetrySend}
      actions={
        onAddReaction ? (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={openReactionPicker}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-[var(--nova-overlay-medium)] hover:text-rose-400 active:scale-90 cursor-pointer"
            title={t('a11y.addReaction')}
          >
            <Heart className="h-3 w-3" />
          </button>
        ) : null
      }
    >
      {media}
      {showReactionPicker && (
        <QuickReactionPicker
          position={reactionPickerPos}
          onSelect={(emoji) => onAddReaction?.(msg.id, emoji)}
          onClose={() => setShowReactionPicker(false)}
          quickReactions={QUICK_REACTIONS}
          currentReactions={reactions.map((r) => r.emoji)}
        />
      )}
    </AttachmentBubble>
  );
};

export default VideoMessageBubble;
