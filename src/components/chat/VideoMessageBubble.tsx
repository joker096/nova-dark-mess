import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import {
  IconArrowBackUp as Reply,
  IconCheck as Check,
  IconChecks as CheckCheck2,
  IconLoader2 as Loader2,
  IconPlayerPlay as Play,
  IconPlayerPause as Pause,
  IconVolume2 as Volume2,
  IconVolumeOff as VolumeOff,
  IconHeart as Heart,
  IconFlame as Fire,
  IconThumbUp as ThumbUp,
  IconMessage2 as Message2,
  IconRefresh as Refresh,
  IconHeartFilled as HeartFilled,
  IconFlameFilled as FireFilled,
} from '@tabler/icons-react';
import { ChatMessage, VideoMessageData } from '../../types/messenger';
import { PREMIUM_THEMES } from './constants';
import { formatRelativeTime } from '../../lib/ui/relativeTime';
import type { TFunction } from 'i18next';
// Simple inline reaction picker for video messages
const QuickReactionPicker: React.FC<{
  position: { x: number; y: number };
  onSelect: (emoji: string) => void;
  onClose: () => void;
  quickReactions: string[];
  currentReactions: string[];
}> = ({ position, onSelect, onClose, quickReactions, currentReactions }) => {
  const { t } = useLanguage();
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
      style={{
        left: position.x,
        top: position.y,
      }}
      className="fixed z-[80] bg-[var(--nova-surface)]/98 backdrop-blur-xl border border-[var(--nova-border-color)] rounded-2xl shadow-2xl p-2 animate-in zoom-in-95 fade-in duration-150"
    >
      <div className="flex gap-1.5 flex-wrap max-w-[280px]">
        {quickReactions.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => {
              onSelect(emoji);
              onClose();
            }}
            className={`p-2 rounded-xl transition ${currentReactions.includes(emoji) ? 'bg-[var(--nova-accent-color)]/30 ring-2 ring-[var(--nova-accent-color)]' : 'hover:bg-[var(--nova-overlay-medium)]'}`}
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
  embedded?: boolean;
  onAddReaction?: (messageId: string, emoji: string) => void;
}

export const VideoMessageBubble: React.FC<VideoMessageBubbleProps> = ({
  msg,
  isMe,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  activeReactionMsgId,
  setActiveReactionMsgId,
  t,
  theme,
  embedded = false,
  onAddReaction,
}) => {
  const { t: tLocal } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [reactionPickerPos, setReactionPickerPos] = useState({ x: 0, y: 0 });
  const progressRef = useRef<number>(0);

  const formatMsgTime = (msg: ChatMessage): string => {
    if (msg.createdAt) {
      return formatRelativeTime(msg.createdAt, tLocal);
    }
    return msg.time;
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const { videoMessage } = msg;
  const displayTime = formatMsgTime(msg);
  if (!videoMessage) return null;

  const renderMessageStatus = useCallback(() => {
    const status = msg.deliveryStatus ?? (msg.isRead ? 'read' : 'sent');
    const isError = status === 'error';
    const isSending = status === 'queued';
    const isDelivered = status === 'delivered';
    const isRead = status === 'read';
    return (
      <span
        className="flex items-center gap-1.5 nova-caption font-mono select-none"
        title={
          isError
            ? t('common.failed')
            : isSending
            ? t('common.sending')
            : isRead || isDelivered
            ? t('common.read')
            : t('common.sent')
        }
      >
        {isError && onRetrySend ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRetrySend(msg.id);
            }}
            className="flex items-center gap-1 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-color,#ff5d2b)] transition cursor-pointer"
          >
            <Refresh className="w-3 h-3" />
            <span className="nova-caption font-mono">{t('common.retry')}</span>
          </button>
        ) : (
          <>
            {isSending && <Loader2 className="w-3 h-3 animate-spin" />}
            {(isRead || isDelivered) && <CheckCheck2 className="w-3 h-3 text-sky-400 stroke-[2.5]" />}
            {!isRead && !isDelivered && !isSending && !isError && <Check className="w-3.5 h-3.5 text-[var(--nova-text-secondary)] stroke-[2]" />}
          </>
        )}
      </span>
    );
  }, [msg.deliveryStatus, msg.isRead, onRetrySend, t]);

  const handleVideoLoad = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setDuration(video.duration);
  }, []);

  const handleTimeUpdate = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setCurrentTime(video.currentTime);
    progressRef.current = video.currentTime / video.duration;
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying((prev) => !prev);
  }, [isPlaying]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted((prev) => !prev);
  }, [isMuted]);

  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    video.currentTime = percent * video.duration;
  }, []);

  const handleReactionClick = useCallback((e: React.MouseEvent, emoji: string) => {
    e.stopPropagation();
    onAddReaction?.(msg.id, emoji);
  }, [msg.id, onAddReaction]);

  const handleOpenReactionPicker = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setReactionPickerPos({ x: rect.left, y: rect.top - 50 });
    setShowReactionPicker(true);
  }, []);

  const handleReactionPickerSelect = useCallback((emoji: string) => {
    onAddReaction?.(msg.id, emoji);
    setShowReactionPicker(false);
  }, [msg.id, onAddReaction]);

  const handleReactionPickerClose = useCallback(() => {
    setShowReactionPicker(false);
  }, []);

  const videoReactions = videoMessage.reactions || [];

  const renderReactions = () => (
    <div className="flex items-center gap-1.5 flex-wrap mt-2">
      {videoReactions.map((reaction, idx) => (
        <button
          key={idx}
          type="button"
          onClick={(e) => handleReactionClick(e, reaction.emoji)}
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs transition ${
            reaction.fromMe
              ? 'bg-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/50'
              : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)]'
          }`}
        >
          <span>{reaction.emoji}</span>
          <span className="font-mono">{reaction.count}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={handleOpenReactionPicker}
        className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)] transition cursor-pointer"
      >
        <Message2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  if (embedded) {
    return (
      <div className="flex flex-col gap-1.5">
        {msg.replyTo && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onJumpToMessage(msg.replyTo!.id);
            }}
            className="mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/35"
            title={t('chat.replyingTo')}
          >
            <div className="font-bold nova-caption text-[var(--nova-text-primary)] flex items-center gap-1">
              <Reply className="w-2.5 h-2.5" />
              <span>{msg.replyTo.senderName}</span>
            </div>
            <p className="nova-caption truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
              {msg.replyTo.text}
            </p>
          </div>
        )}

        <div className="relative w-full max-w-[320px] aspect-video rounded-2xl overflow-hidden bg-[#1a1b24]">
          {videoMessage.url && (
            <video
              ref={videoRef}
              src={videoMessage.url}
              autoPlay
              playsInline
              muted
              loop
              className="w-full h-full object-cover"
              onLoadedMetadata={handleVideoLoad}
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleEnded}
            />
          )}
          {videoMessage.thumbnail && !videoMessage.url && (
            <img
              src={videoMessage.thumbnail}
              alt={t('chat.videoMessage')}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <button
              type="button"
              onClick={togglePlay}
              className="w-14 h-14 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-[var(--nova-text-primary)] shadow-lg transition hover:bg-white active:scale-95"
            >
              {isPlaying ? <Pause className="w-6 h-6 ml-1" /> : <Play className="w-6 h-6 ml-1" />}
            </button>
          </div>
          {videoMessage.duration && (
            <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 nova-caption font-mono text-[var(--nova-on-accent)] backdrop-blur-sm">
              {videoMessage.duration}
            </span>
          )}
        </div>

        {videoReactions.length > 0 && renderReactions()}

        <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-2 font-mono">
          <span>{displayTime}</span>
          <span>{renderMessageStatus()}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-2 ${isMe ? 'items-end' : 'items-start'}`}>
      {msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onJumpToMessage(msg.replyTo!.id);
          }}
          className={`w-full max-w-[82%] pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/35 ${
            isMe ? 'ml-auto' : 'mr-auto'
          }`}
          title={t('chat.replyingTo')}
        >
          <div className="font-bold nova-caption text-[var(--nova-text-primary)] flex items-center gap-1">
            <Reply className="w-2.5 h-2.5" />
            <span>{msg.replyTo.senderName}</span>
          </div>
          <p className="nova-caption truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
            {msg.replyTo.text}
          </p>
        </div>
      )}

      <div className={`relative flex-shrink-0 ${isMe ? 'ml-auto' : 'mr-auto'}`}>
        <div className="relative w-full max-w-[320px] aspect-video rounded-2xl overflow-hidden bg-[#1a1b24]" onMouseEnter={() => setShowControls(true)} onMouseLeave={() => setShowControls(false)}>
          {videoMessage.url && (
            <video
              ref={videoRef}
              src={videoMessage.url}
              autoPlay
              playsInline
              muted={isMuted}
              loop
              className="w-full h-full object-cover"
              onLoadedMetadata={handleVideoLoad}
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleEnded}
              onClick={togglePlay}
            />
          )}
          {videoMessage.thumbnail && !videoMessage.url && (
            <img
              src={videoMessage.thumbnail}
              alt={t('chat.videoMessage')}
              className="w-full h-full object-cover"
            />
          )}

          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <button
              type="button"
              onClick={togglePlay}
              className="w-16 h-16 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-[var(--nova-text-primary)] shadow-lg transition hover:bg-white active:scale-95"
            >
              {isPlaying ? <Pause className="w-7 h-7 ml-1" /> : <Play className="w-7 h-7 ml-1" />}
            </button>
          </div>

          {showControls && (
            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
                  aria-label={isPlaying ? t('common.pause') : t('common.play')}
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                <div className="flex-1 h-1.5 bg-white/20 rounded-full cursor-pointer" onClick={handleProgressClick}>
                  <div
                    className="h-full bg-[var(--nova-accent-color)] rounded-full transition-all duration-75"
                    style={{ width: `${Math.max(0, Math.min(100, progressRef.current * 100))}%` }}
                  />
                </div>
                <span className="nova-caption font-mono text-white/80 min-w-[44px] text-center">{formatTime(currentTime)}</span>
                <span className="nova-caption font-mono text-white/80 min-w-[44px] text-center">{formatTime(duration)}</span>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
                  aria-label={isMuted ? t('common.unmute') : t('common.mute')}
                >
                  {isMuted ? <VolumeOff className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
              </div>
            </div>
          )}

          {videoMessage.duration && (
            <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-0.5 nova-caption font-mono text-[var(--nova-on-accent)] backdrop-blur-sm">
              {videoMessage.duration}
            </span>
          )}
        </div>

        <div className={`flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-2 font-mono ${isMe ? 'justify-end' : 'justify-start'}`}>
          <span>{displayTime}</span>
          {renderMessageStatus()}
        </div>

        {videoReactions.length > 0 && (
          <div className={`mt-1 ${isMe ? 'ml-auto' : 'mr-auto'}`}>
            {renderReactions()}
          </div>
        )}

        {showReactionPicker && (
          <QuickReactionPicker
            position={reactionPickerPos}
            onSelect={handleReactionPickerSelect}
            onClose={handleReactionPickerClose}
            quickReactions={QUICK_REACTIONS}
            currentReactions={videoReactions.map((r) => r.emoji)}
          />
        )}
      </div>
    </div>
  );
};

export default VideoMessageBubble;