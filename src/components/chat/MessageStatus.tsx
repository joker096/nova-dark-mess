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

/** Compact delivery state for an outgoing chat message. */
export function MessageStatus({ message, translate, onRetry }: MessageStatusProps) {
  const status = message.deliveryStatus ?? (message.isRead ? 'read' : 'sent');
  const isError = status === 'error';
  const isSending = status === 'queued';
  const isDelivered = status === 'delivered';
  const isRead = status === 'read';

  return (
    <span
      className="flex items-center gap-1.5 text-[10px] font-mono select-none"
      title={
        isError
          ? translate('common.failed')
          : isSending
            ? translate('common.sending')
            : isRead
              ? translate('common.read')
              : isDelivered
                ? translate('common.delivered')
                : translate('common.sent')
      }
    >
      {isError ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRetry(message.id);
          }}
          className="flex items-center gap-1 text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] transition cursor-pointer"
          title={translate('common.retry')}
          aria-label={`${translate('common.retry')}: ${message.text ?? ''}`}
        >
          <RefreshCw className="w-3 h-3" />
          <span className="hidden sm:inline text-[9px]">{translate('common.retry')}</span>
        </button>
      ) : isSending ? (
        <span className="inline-flex items-center text-[var(--nova-text-muted)] animate-in fade-in duration-150">
          <Clock className="w-3 h-3 animate-pulse" />
          <span className="text-[9px] pl-0.5">{translate('common.sending')}</span>
        </span>
      ) : isRead || isDelivered ? (
        <span className={`inline-flex items-center animate-in zoom-in-75 duration-200 font-bold ${isRead ? 'text-[var(--nova-accent-text,var(--nova-accent-color))]' : 'text-[var(--nova-text-secondary)]'}`}>
          <CheckCheck className="w-3.5 h-3.5 inline-block stroke-[2.5]" />
        </span>
      ) : (
        <span className="inline-flex items-center text-[var(--nova-text-secondary)] animate-in fade-in duration-150">
          <Check className="w-3.5 h-3.5 inline-block stroke-[2]" />
        </span>
      )}
    </span>
  );
}
