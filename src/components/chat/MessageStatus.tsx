import { Check, CheckCheck, Clock, RefreshCw } from 'lucide-react';
import type { ChatMessage } from '../../types/messenger';

export type MessageStatusMessage = Pick<
  ChatMessage,
  'id' | 'deliveryStatus' | 'isRead' | 'text'
>;

interface MessageStatusProps {
  message: MessageStatusMessage;
  translate: (key: string) => string;
  onRetry: (messageId: string) => void;
}

/** Velvet Monolith — Compact delivery state for an outgoing chat message.
 *  ◷ queued | ✓ sent | ✓✓ delivered | accent ✓✓ read | ! failed
 */
export function MessageStatus({ message, translate, onRetry }: MessageStatusProps) {
  const status = message.deliveryStatus ?? (message.isRead ? 'read' : 'sent');
  const isError = status === 'error';
  const isSending = status === 'queued';
  const isDelivered = status === 'delivered';
  const isRead = status === 'read';

  const title = isError
    ? translate('common.failed')
    : isSending
      ? translate('common.sending')
      : isRead
        ? translate('common.read')
        : isDelivered
          ? translate('common.delivered')
          : translate('common.sent');

  const colorClass = isError
    ? 'text-[var(--danger)]'
    : isSending
      ? 'text-[var(--text-tertiary)]'
      : isRead
        ? 'text-[var(--nova-accent-color)]'
        : isDelivered
          ? 'text-[var(--text-secondary)]'
          : 'text-[var(--text-tertiary)]';

  return (
    <span
      className={`flex items-center gap-1 text-[11px] select-none ${colorClass}`}
      title={title}
    >
      {isError ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRetry(message.id);
          }}
          className="flex items-center gap-1 text-[var(--danger)] hover:text-[var(--danger)]/80 transition cursor-pointer"
          title={translate('common.retry')}
          aria-label={`${translate('common.retry')}: ${message.text ?? ''}`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      ) : isSending ? (
        <>
          <Clock className="w-3.5 h-3.5 animate-pulse" />
          <span className="sr-only">{title}</span>
        </>
      ) : isRead ? (
        <CheckCheck className="w-4 h-4 stroke-[2.5]" />
      ) : isDelivered ? (
        <CheckCheck className="w-4 h-4 stroke-[2]" />
      ) : (
        <Check className="w-4 h-4 stroke-[2]" />
      )}
    </span>
  );
}
