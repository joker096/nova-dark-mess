import React from 'react';
import {
  IconArrowBackUp as Reply,
  IconArrowForward as Forward,
  IconCheck as Check,
  IconChecks as CheckCheck2,
  IconClock as Clock,
  IconRefresh as Refresh,
} from '@tabler/icons-react';
import type { TFunction } from 'i18next';
import { ChatMessage } from '../../types/messenger';
import { PREMIUM_THEMES } from './constants';

interface AttachmentBubbleProps {
  msg: ChatMessage;
  isMine: boolean;
  t: TFunction;
  theme: typeof PREMIUM_THEMES.default;
  /** Radius from ChatScreen's Telegram-style grouping, so media bubbles join company. */
  bubbleRadius?: string;
  timeLabel: string;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend?: (messageId: string) => void;
  /** Extra actions on the left of the footer (transcribe, react…). */
  actions?: React.ReactNode;
  /** Wider body for polls and other text-heavy attachments. */
  maxWidth?: string;
  /** Body padding; content-heavy attachments need more than media. */
  padding?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Single shell for every non-text message (voice, video, round video, files).
 *
 * Before, each attachment type drew its own bubble on the outgoing side and a
 * generic bubble with a different footer on the incoming side, so the same
 * content looked different depending on who sent it. Everything now shares the
 * forwarded/reply header, padding, radius, and time + delivery footer.
 */
export const AttachmentBubble: React.FC<AttachmentBubbleProps> = React.memo(({
  msg,
  isMine,
  t,
  theme,
  bubbleRadius,
  timeLabel,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  actions,
  maxWidth = 'max-w-[min(85%,24rem)]',
  padding = 'p-2.5',
  children,
  className = '',
}) => {
  const status = msg.deliveryStatus ?? (msg.isRead ? 'read' : 'sent');
  const isError = status === 'error';
  const isSending = status === 'queued';
  const isDelivered = status === 'delivered';
  const isRead = status === 'read';

  const renderStatus = () => {
    if (!isMine) return null;
    return (
      <span
        className="flex items-center gap-1 nova-caption font-mono select-none"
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
            className="flex items-center gap-1 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text,#ff5d2b)] transition cursor-pointer"
            title={t('common.retry')}
          >
            <Refresh className="w-3 h-3" />
            <span className="nova-caption">{t('common.retry')}</span>
          </button>
        ) : isSending ? (
          <span className="inline-flex items-center text-[var(--nova-text-muted)]">
            <Clock className="w-3 h-3 animate-pulse" />
          </span>
        ) : isRead || isDelivered ? (
          <span
            className={`inline-flex items-center ${isRead ? 'text-sky-400/90' : 'text-[var(--nova-text-secondary)]'}`}
            data-testid="status-checks"
          >
            <CheckCheck2 className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
        ) : (
          <span className="inline-flex items-center text-[var(--nova-text-secondary)]">
            <Check className="w-3.5 h-3.5 stroke-[2]" />
          </span>
        )}
      </span>
    );
  };

  const radius = bubbleRadius ?? 'rounded-[20px]';

  return (
    <div
      className={`${maxWidth} ${padding} border bg-[var(--nova-surface-raised)]/95 text-[var(--nova-text-primary)] shadow-lg ${
        isMine ? `${theme.border} ${theme.shadow}` : 'border-[var(--nova-border-subtle)] shadow-black/40'
      } ${radius} ${className}`}
    >
      {msg.forwardedFrom && (
        <div className="mb-1.5 flex items-center gap-1.5 rounded-lg border-l-2 border-[var(--nova-accent-color,#ff4e18)]/60 bg-[var(--nova-overlay-weak)] px-2 py-1 nova-caption text-[var(--nova-text-muted)]">
          <Forward className="w-2.5 h-2.5 text-[var(--nova-accent-color,#ff4e18)]/70" />
          <span className="truncate">
            {t('chat.forwardedFrom')} {msg.forwardedFrom}
          </span>
        </div>
      )}

      {msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onJumpToMessage(msg.replyTo!.id);
          }}
          className="mb-1.5 cursor-pointer select-none rounded-lg border-l-2 border-[var(--nova-accent-color,#ff4e18)]/70 bg-[var(--nova-overlay-weak)] px-2 py-1 transition hover:bg-[var(--nova-overlay-medium)]"
          title={t('chat.replyingTo')}
        >
          <div className="flex items-center gap-1 nova-caption font-bold text-[var(--nova-accent-color,#ff4e18)]">
            <Reply className="w-2.5 h-2.5" />
            <span className="truncate">{msg.replyTo.senderName}</span>
          </div>
          <p className="mt-0.5 truncate nova-caption font-normal text-[var(--nova-text-secondary)]">
            {msg.replyTo.text}
          </p>
        </div>
      )}

      {children}

      <div className="mt-1.5 flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-muted)] select-none">
        <div className="flex min-w-0 items-center gap-0.5">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onReplyMessage(msg);
            }}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] active:scale-90 cursor-pointer"
            title={t('common.reply')}
          >
            <Reply className="w-3 h-3" />
            <span className="nova-caption">{t('common.reply')}</span>
          </button>
          {actions}
        </div>
        <div className="flex shrink-0 items-center gap-1 font-mono">
          <span>{timeLabel}</span>
          {renderStatus()}
        </div>
      </div>
    </div>
  );
});

export default AttachmentBubble;
