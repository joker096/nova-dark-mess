import { Reply } from 'lucide-react';

export interface MessageReplyReference {
  id: string;
  text?: string;
  senderName: string;
}

type ReplyPreviewVariant =
  | 'outgoing-compact'
  | 'outgoing'
  | 'outgoing-with-icon'
  | 'incoming-compact'
  | 'incoming'
  | 'incoming-with-icon';

const REPLY_PREVIEW_STYLES: Record<ReplyPreviewVariant, { container: string; sender: string; text: string; icon: boolean }> = {
  'outgoing-compact': {
    container: 'mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/40 border-l-2 border-[var(--border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/60 max-w-[220px]',
    sender: 'font-bold text-[10px] text-[var(--nova-text-primary)] truncate',
    text: 'text-[11px] truncate text-[var(--nova-text-secondary)] font-normal',
    icon: false,
  },
  outgoing: {
    container: 'mb-2.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/30 border-l-2 border-[var(--border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/50',
    sender: 'font-bold text-[10.5px] text-[var(--nova-text-primary)] truncate',
    text: 'text-[11.5px] truncate text-[var(--nova-text-secondary)] font-normal',
    icon: false,
  },
  'outgoing-with-icon': {
    container: 'mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/35',
    sender: 'font-bold text-[10.5px] text-[var(--nova-text-primary)] flex items-center gap-1',
    text: 'text-[11.5px] truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal',
    icon: true,
  },
  'incoming-compact': {
    container: 'mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-medium)] border-l-2 border-[var(--nova-accent-color)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)] max-w-[220px]',
    sender: 'font-bold text-[10px] text-[var(--nova-accent-color)] truncate',
    text: 'text-[11px] truncate text-[var(--nova-text-secondary)] font-normal',
    icon: false,
  },
  incoming: {
    container: 'mb-2.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)]',
    sender: 'font-bold text-[10.5px] text-[var(--nova-accent-color)] truncate',
    text: 'text-[11.5px] truncate text-[var(--nova-text-secondary)] font-normal',
    icon: false,
  },
  'incoming-with-icon': {
    container: 'mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color,#881337)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)]',
    sender: 'font-bold text-[10.5px] text-[var(--nova-accent-color,#881337)] flex items-center gap-1',
    text: 'text-[11.5px] truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal',
    icon: true,
  },
};

interface MessageReplyPreviewProps {
  reply: MessageReplyReference;
  variant: ReplyPreviewVariant;
  onJump: (messageId: string) => void;
  title?: string;
}

/** Shared reply context preview used by every message bubble layout. */
export function MessageReplyPreview({ reply, variant, onJump, title }: MessageReplyPreviewProps) {
  const style = REPLY_PREVIEW_STYLES[variant];

  const accessibleLabel = [
    title,
    reply.senderName,
    reply.text?.trim() || undefined,
  ].filter(Boolean).join(': ');

  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onJump(reply.id);
      }}
      className={`min-h-11 w-full text-left flex flex-col justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--nova-surface)] ${style.container}`}
      title={title}
      aria-label={accessibleLabel}
      data-testid="message-reply-preview"
    >
      <span className={style.sender}>
        {style.icon && <Reply className="w-2.5 h-2.5" />}
        {style.icon ? <span>{reply.senderName}</span> : reply.senderName}
      </span>
      <span className={style.text}>{reply.text}</span>
    </button>
  );
}
