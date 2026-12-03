import React, { useCallback, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  IconArrowBackUp as Reply,
  IconCheck as Check,
  IconChecks as CheckCheck2,
  IconClock as Clock,
  IconRefresh as Refresh,
  IconHeart as Heart,
  IconMessage2 as Message2,
} from '@tabler/icons-react';
import { AudioWaveformPlayer } from '../AudioWaveformPlayer';
import { ChatMessage } from '../../types/messenger';
import { PREMIUM_THEMES } from './constants';
import { formatRelativeTime } from '../../lib/ui/relativeTime';
import type { TFunction } from 'i18next';
import { VoiceTranscription } from '../VoiceTranscription';

interface VoiceBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend?: (messageId: string) => void;
  activeReactionMsgId?: string | null;
  setActiveReactionMsgId?: (id: string | null) => void;
  t: TFunction;
  theme: typeof PREMIUM_THEMES.default;
  /**
   * Rendered inside ChatScreen's own bubble, which already draws the reply
   * preview and the Reply / time footer. Keeps those from being duplicated.
   */
  embedded?: boolean;
}

export const VoiceBubble: React.FC<VoiceBubbleProps> = ({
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
  const [showTranscription, setShowTranscription] = useState(false);
  const [transcriptionText, setTranscriptionText] = useState<string | null>(null);

  const formatMsgTime = (msg: ChatMessage): string => {
    if (msg.createdAt) {
      return formatRelativeTime(msg.createdAt, tLocal);
    }
    return msg.time;
  };

  const { voiceNote } = msg;
  const displayTime = formatMsgTime(msg);
  if (!voiceNote) return null;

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
            title={t('common.retry')}
            aria-label={`${t('common.retry')}: ${msg.text ?? ''}`}
          >
            <Clock className="w-3 h-3" />
            <span className="nova-caption">{t('common.retry')}</span>
          </button>
        ) : isSending ? (
          <span className="inline-flex items-center text-[var(--nova-text-muted)] animate-in fade-in duration-150">
            <Clock className="w-3 h-3 animate-pulse" />
            <span className="nova-caption pl-0.5">{t('common.sending')}</span>
          </span>
        ) : (
          <>
            {isRead || isDelivered ? (
              <span
                className={`inline-flex items-center animate-in zoom-in-75 duration-200 font-bold ${isRead ? 'text-sky-400/90' : 'text-[var(--nova-text-secondary)]'}`}
                data-testid="status-checks"
              >
                <CheckCheck2 className="w-3.5 h-3.5 inline-block stroke-[2.5]" />
              </span>
            ) : (
              <span className="inline-flex items-center text-[var(--nova-text-secondary)] animate-in fade-in duration-150">
                <Check className="w-3.5 h-3.5 inline-block stroke-[2]" />
              </span>
            )}
          </>
        )}
      </span>
    );
  }, [msg, t, onRetrySend]);

  const bubbleClassName = isMe
    ? `bg-[var(--nova-surface-raised)]/90 border ${theme.border} text-[var(--nova-text-primary)] rounded-[20px] rounded-br-[4px] p-2.5 max-w-[85%] shadow-xl ${theme.shadow}`
    : `bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-3 max-w-full shadow-md shadow-black/40`;

  return (
    <div className={bubbleClassName}>
      {!embedded && msg.forwardedFrom && (
        <div className="mb-2 flex items-center gap-1.5 pl-2 pr-2 py-0.5 rounded-lg bg-black/20 border-l-2 border-[var(--nova-accent-color,#ff4e18)]/60 nova-caption text-[var(--nova-text-secondary)]">
          <Reply className="w-2 h-2 text-[var(--nova-accent-color,#ff4e18)]/60" />
          <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
        </div>
      )}
      {!embedded && msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onJumpToMessage(msg.replyTo!.id);
          }}
          className="mb-2 pl-2 pr-2 py-0.5 rounded-lg bg-black/20 border-l-2 border-[var(--nova-border-strong)] nova-caption cursor-pointer select-none transition hover:bg-black/30"
          title={t('chat.replyingTo')}
        >
          <div className="font-bold nova-caption text-[var(--nova-text-primary)] flex items-center gap-1">
            <Reply className="w-2 h-2" />
            <span>{msg.replyTo.senderName}</span>
          </div>
          <p className="nova-caption truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
            {msg.replyTo.text}
          </p>
        </div>
      )}
      <AudioWaveformPlayer
        voiceNote={voiceNote}
        isMe={isMe}
        compact={true}
        accentColor="var(--nova-accent-color,#ff4e18)"
        showSpeedButton={false}
      />
      {embedded ? null : isMe ? (
        <div className="flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-secondary)] mt-1 font-medium select-none">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onReplyMessage(msg);
            }}
            className="min-h-6 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 px-1 py-0.5 rounded hover:bg-[var(--nova-overlay-medium)] cursor-pointer transition active:scale-90"
            title={t('common.reply')}
          >
            <Reply className="w-2 h-2" />
            <span className="nova-caption">{t('common.reply')}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setShowTranscription(!showTranscription);
            }}
            className="min-h-6 text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] flex items-center gap-1 px-1 py-0.5 rounded hover:bg-[var(--nova-overlay-medium)] cursor-pointer transition active:scale-90"
            title={t('voiceTranscription.title')}
          >
            <Message2 className="w-2 h-2" />
            <span className="nova-caption">{t('voiceTranscription.title')}</span>
          </button>
          <div className="flex items-center gap-1.5">
            <span className="nova-caption text-[var(--nova-text-secondary)] font-mono">{displayTime}</span>
            {renderMessageStatus()}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-muted)] mt-1.5 font-medium select-none">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onReplyMessage(msg);
              }}
              className="min-h-6 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text)] flex items-center gap-1 py-0.5 px-1.5 rounded-md hover:bg-[var(--nova-overlay-weak)] cursor-pointer transition active:scale-90"
              title={t('chat.replyToMessage')}
            >
              <Reply className="w-3 h-3" />
              <span className="nova-caption font-semibold">{t('common.reply')}</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowTranscription(!showTranscription);
              }}
              className="min-h-6 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text)] flex items-center gap-1 py-0.5 px-1.5 rounded-md hover:bg-[var(--nova-overlay-weak)] cursor-pointer transition active:scale-90"
              title={t('voiceTranscription.title')}
            >
              <Message2 className="w-3 h-3" />
              <span className="nova-caption font-semibold">{t('voiceTranscription.title')}</span>
            </button>
            {setActiveReactionMsgId && (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id);
                }}
                className="min-w-6 min-h-6 text-[var(--nova-text-muted)] hover:text-rose-400 p-1 rounded-md hover:bg-[var(--nova-overlay-weak)] transition active:scale-90 cursor-pointer"
                title={t('a11y.addReaction')}
              >
                <Heart className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="nova-caption text-[var(--nova-text-muted)] font-mono">{displayTime}</span>
        </div>
      )}

      {showTranscription && voiceNote.audioUrl && (
        <VoiceTranscription
          audioUrl={voiceNote.audioUrl}
          onTranscriptionComplete={(result) => {
            setTranscriptionText(result.text);
            setShowTranscription(false);
          }}
          onClose={() => setShowTranscription(false)}
          autoTranscribe
        />
      )}

      {transcriptionText && (
        <div className="mt-2 p-3 bg-[var(--nova-surface-raised)]/50 rounded-xl border border-[var(--nova-border-subtle)] animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="nova-caption font-medium text-[var(--nova-accent-color)]">{t('voiceTranscription.transcription')}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(transcriptionText);
                setTranscriptionText(null);
              }}
              className="p-1 rounded hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition"
              title={t('voiceTranscription.copied')}
            >
              <Message2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[var(--nova-text-primary)] text-sm">{transcriptionText}</p>
        </div>
      )}
    </div>
  );
};
