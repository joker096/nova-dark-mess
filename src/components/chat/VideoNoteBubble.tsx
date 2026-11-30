import React, { useState, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  IconArrowBackUp as Reply,
  IconCheck as Check,
  IconChecks as CheckCheck2,
  IconClock as Clock,
  IconRefresh as Refresh,
  IconLoader2 as Loader2,
  IconPlayerPlay as Play,
  IconPlayerPause as Pause,
} from '@tabler/icons-react';
import { ChatMessage, VideoNoteData } from '../../types/messenger';
import { PREMIUM_THEMES } from './constants';
import { formatRelativeTime } from '../../lib/ui/relativeTime';

interface VideoNoteBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend?: (messageId: string) => void;
  activeReactionMsgId?: string | null;
  setActiveReactionMsgId?: (id: string | null) => void;
  t: (key: string, options?: { defaultValue?: string }) => string;
  theme: typeof PREMIUM_THEMES.default;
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
  embedded = false,
}) => {
  const { t: tLocal } = useLanguage();

  const formatMsgTime = (msg: ChatMessage): string => {
    if (msg.createdAt) {
      return formatRelativeTime(msg.createdAt, tLocal);
    }
    return msg.time;
  };

  const { videoNote } = msg;
  const displayTime = formatMsgTime(msg);
  if (!videoNote) return null;

  const renderMessageStatus = useCallback(() => {
    const status = msg.deliveryStatus ?? (msg.isRead ? 'read' : 'sent');
    const isError = status === 'error';
    const isSending = status === 'queued';
    const isDelivered = status === 'delivered';
    const isRead = status === 'read';
    return (
      <span
        className="flex items-center gap-1.5 text-[10px] font-mono select-none"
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
            <span className="text-[10px] font-mono">{t('common.retry')}</span>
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

  const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    console.warn('Video note playback error:', e);
  };

  // Round video note specific styling
  const videoSize = 200; // Standard round video size
  const borderRadius = '50%';

  if (embedded) {
    // Embedded in message bubble - compact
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
            <div className="font-bold text-[10.5px] text-[var(--nova-text-primary)] flex items-center gap-1">
              <Reply className="w-2.5 h-2.5" />
              <span>{msg.replyTo.senderName}</span>
            </div>
            <p className="text-[11.5px] truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
              {msg.replyTo.text}
            </p>
          </div>
        )}

        <div className="relative w-[200px] h-[200px] rounded-full overflow-hidden bg-[#1a1b24]">
          {videoNote.url && (
            <video
              src={videoNote.url}
              autoPlay
              playsInline
              muted
              loop
              className="w-full h-full object-cover"
              onError={handleVideoError}
            />
          )}
          {videoNote.thumbnail && !videoNote.url && (
            <img
              src={videoNote.thumbnail}
              alt={t('chat.videoNote')}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Play className="w-10 h-10 text-white/90 drop-shadow-lg" />
          </div>
          {videoNote.duration && (
            <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-mono text-[var(--nova-on-accent)] backdrop-blur-sm">
              {videoNote.duration}
            </span>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 text-[10px] text-[var(--nova-text-secondary)] mt-2 font-mono">
          <span>{displayTime}</span>
          <span>{renderMessageStatus()}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-2 ${isMe ? 'items-end' : 'items-start'}`}>
      {/* Reply Preview */}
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
          <div className="font-bold text-[10.5px] text-[var(--nova-text-primary)] flex items-center gap-1">
            <Reply className="w-2.5 h-2.5" />
            <span>{msg.replyTo.senderName}</span>
          </div>
          <p className="text-[11.5px] truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
            {msg.replyTo.text}
          </p>
        </div>
      )}

      {/* Round Video Note */}
      <div className={`relative flex-shrink-0 ${isMe ? 'ml-auto' : 'mr-auto'}`}>
        <div className="relative w-[200px] h-[200px] rounded-full overflow-hidden bg-[#1a1b24]">
          {videoNote.url && (
            <video
              src={videoNote.url}
              autoPlay
              playsInline
              muted
              loop
              className="w-full h-full object-cover"
              onError={handleVideoError}
            />
          )}
          {videoNote.thumbnail && !videoNote.url && (
            <img
              src={videoNote.thumbnail}
              alt={t('chat.videoNote')}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Play className="w-14 h-14 text-white/90 drop-shadow-lg" />
          </div>
          {videoNote.duration && (
            <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-0.5 text-[11px] font-mono text-[var(--nova-on-accent)] backdrop-blur-sm">
              {videoNote.duration}
            </span>
          )}
        </div>

        {/* Time & Status */}
        <div className={`flex items-center justify-end gap-1.5 text-[10px] text-[var(--nova-text-secondary)] mt-2 font-mono ${isMe ? 'justify-end' : 'justify-start'}`}>
          <span>{displayTime}</span>
          {renderMessageStatus()}
        </div>
      </div>
    </div>
  );
};

export default VideoNoteBubble;