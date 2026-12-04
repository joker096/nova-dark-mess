import React, { useState, useCallback, useRef } from 'react';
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

interface VideoNoteBubbleProps {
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
}

export const VideoNoteBubble: React.FC<VideoNoteBubbleProps> = ({
  msg,
  isMe,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  activeReactionMsgId,
  setActiveReactionMsgId,
  t,
  theme,
  bubbleRadius,
  embedded = false,
}) => {
  const { t: tLocal } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const formatMsgTime = useCallback(
    (message: ChatMessage): string => {
      if (message.createdAt) {
        return formatRelativeTime(message.createdAt, tLocal);
      }
      return message.time;
    },
    [tLocal],
  );

  const { videoNote } = msg;
  if (!videoNote) return null;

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

  const media = (
    <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-full bg-black select-none sm:h-48 sm:w-48">
      {videoNote.url ? (
        <video
          ref={videoRef}
          src={videoNote.url}
          poster={videoNote.thumbnail}
          autoPlay
          playsInline
          muted
          loop
          className="h-full w-full object-cover"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onClick={togglePlay}
        />
      ) : videoNote.thumbnail ? (
        <img
          src={videoNote.thumbnail}
          alt={t('chat.videoNote')}
          className="h-full w-full object-cover"
        />
      ) : null}

      {!isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center bg-black/35 transition hover:bg-black/25 cursor-pointer"
          aria-label={t('common.play')}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-lg backdrop-blur-sm transition active:scale-95">
            <Play className="ml-0.5 h-5 w-5 fill-current text-[#14151a]" />
          </span>
        </button>
      )}

      {videoNote.duration && (
        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-2 py-0.5 nova-caption font-mono text-white backdrop-blur-sm">
          {videoNote.duration}
        </span>
      )}

      {videoNote.url && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/70 active:scale-95 cursor-pointer"
          aria-label={isMuted ? t('common.unmute') : t('common.mute')}
          title={isMuted ? t('common.unmute') : t('common.mute')}
        >
          {isMuted ? <VolumeOff className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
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
        setActiveReactionMsgId ? (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id);
            }}
            className="rounded-md px-1.5 py-0.5 transition hover:bg-[var(--nova-overlay-medium)] hover:text-rose-400 active:scale-90 cursor-pointer"
            title={t('a11y.addReaction')}
          >
            <Heart className="h-3 w-3" />
          </button>
        ) : null
      }
    >
      {media}
    </AttachmentBubble>
  );
};

export default VideoNoteBubble;
