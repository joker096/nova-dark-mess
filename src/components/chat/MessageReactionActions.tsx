import { useState } from 'react';
import type { CSSProperties } from 'react';
import { CheckCheck, ChevronUp, Copy, Forward, Languages, Loader2, Pin, Plus, Reply } from 'lucide-react';
import type { ChatMessage } from '../../types/messenger';

interface MessageReactionActionsProps {
  message: ChatMessage;
  emojis: readonly string[];
  position: CSSProperties;
  copied: boolean;
  translating: boolean;
  translate: (key: string) => string;
  onDismiss: () => void;
  onSelectReaction: (messageId: string, emoji: string) => void;
  onReply: (message: ChatMessage) => void;
  onTogglePin: (messageId: string) => void;
  onCopy: (message: ChatMessage) => void;
  onTranslate: (message: ChatMessage) => void;
  onForward: (messageId: string) => void;
}

const QUICK_REACTION_COUNT = 5;

/** Floating reaction picker and message actions, isolated from the message list. */
export function MessageReactionActions({
  message,
  emojis,
  position,
  copied,
  translating,
  translate,
  onDismiss,
  onSelectReaction,
  onReply,
  onTogglePin,
  onCopy,
  onTranslate,
  onForward,
}: MessageReactionActionsProps) {
  const [expanded, setExpanded] = useState(false);
  const hasMoreReactions = emojis.length > QUICK_REACTION_COUNT;

  const renderReaction = (emoji: string, index: number, inGrid = false) => {
    const selected = message.reactions?.some((reaction) => reaction.emoji === emoji && reaction.fromMe);
    return (
      <button
        key={emoji}
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onSelectReaction(message.id, emoji)}
        className={inGrid
          ? `relative flex h-11 w-11 items-center justify-center rounded-xl text-2xl transition-[background-color,transform,box-shadow] duration-150 motion-reduce:transition-none motion-reduce:animate-none cursor-pointer active:scale-95 animate-in fade-in zoom-in-90 ${selected
              ? 'bg-[var(--nova-accent-color,#881337)]/18 shadow-[inset_0_0_0_1px_var(--nova-accent-color,#881337)]/40'
              : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] hover:scale-105'}`
          : `relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl transition-transform duration-150 motion-reduce:transition-none cursor-pointer active:scale-95 ${selected
              ? 'bg-[var(--nova-overlay-strong)] scale-110'
              : 'hover:bg-[var(--nova-overlay-medium)] hover:scale-110'}`}
        style={inGrid ? { animationDelay: `${Math.min(index * 18, 162)}ms` } : undefined}
        title={`React with ${emoji}`}
        aria-label={`React with ${emoji}`}
        data-testid={inGrid ? 'message-reaction-grid-option' : 'message-reaction-quick-option'}
      >
        <span className="select-none">{emoji}</span>
        {selected && (
          <span className="absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--nova-accent-color,#881337)] shadow-[0_0_6px_var(--nova-accent-color,#881337)]" />
        )}
      </button>
    );
  };

  const messageActions = (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onReply(message);
        }}
        className="flex items-center gap-1 rounded-full bg-[var(--nova-accent-color,#881337)] px-2 py-1 text-[11px] font-semibold text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color,#881337)]/40 transition hover:bg-[var(--nova-accent-color,#9f1239)] active:scale-95 cursor-pointer"
        title={translate('common.reply')}
      >
        <Reply className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Reply</span>
      </button>
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onTogglePin(message.id);
        }}
        className={`rounded-full p-1.5 transition cursor-pointer ${message.isPinned
          ? 'bg-[var(--nova-accent-color,#881337)]/20 text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-accent-color,#881337)]/30'
          : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'}`}
        title={message.isPinned ? 'Unpin message' : 'Pin message'}
      >
        <Pin className={`h-3.5 w-3.5 ${message.isPinned ? 'fill-current' : ''}`} />
      </button>
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onCopy(message);
        }}
        className="rounded-full p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] cursor-pointer"
        title={translate('common.copy')}
      >
        {copied
          ? <CheckCheck className="h-3.5 w-3.5 text-[var(--nova-accent-color,#881337)]" />
          : <Copy className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onTranslate(message);
        }}
        disabled={translating || !message.text}
        className={`rounded-full p-1.5 transition cursor-pointer ${translating || !message.text
          ? 'cursor-not-allowed text-[var(--nova-text-muted)] opacity-50'
          : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'}`}
        title={translate('chat.translate')}
      >
        {translating
          ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--nova-accent-color)]" />
          : <Languages className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onForward(message.id);
        }}
        className="rounded-full p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] cursor-pointer"
        title="Forward message"
      >
        <Forward className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <>
      <div
        onClick={(event) => {
          event.stopPropagation();
          onDismiss();
        }}
        className="fixed inset-0 z-30"
        data-testid="reaction-picker-backdrop"
      />
      <div
        role="group"
        aria-label={translate('chat.moreReactions')}
        onClick={(event) => event.stopPropagation()}
        className={`fixed z-40 flex max-w-[calc(100vw-1rem)] border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-2xl transition-[border-radius,box-shadow,background-color] duration-200 ease-out motion-reduce:transition-none ${expanded
          ? 'w-64 max-h-[min(70vh,20rem)] flex-col items-stretch overflow-y-auto rounded-2xl p-2'
          : 'flex-row flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-full px-2 py-1.5 no-scrollbar'}`}
        style={{ ...position, touchAction: expanded ? 'pan-y' : 'pan-x' }}
        data-testid="message-reaction-actions"
        data-expanded={expanded ? 'true' : 'false'}
      >
        {expanded ? (
          <>
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--nova-text-muted)]">
                {translate('chat.moreReactions')}
              </span>
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => setExpanded(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] active:scale-95 motion-reduce:transition-none cursor-pointer"
                aria-label={translate('chat.fewerReactions')}
                title={translate('chat.fewerReactions')}
                data-testid="message-reaction-collapse"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
            <div
              id="message-reaction-grid"
              data-testid="message-reaction-grid"
              className="grid grid-cols-4 gap-1"
            >
              {emojis.map((emoji, index) => renderReaction(emoji, index, true))}
            </div>
            <div className="my-2 h-px w-full shrink-0 bg-[var(--nova-overlay-strong)]" />
            <div className="flex shrink-0 items-center justify-center">{messageActions}</div>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-center gap-0.5" data-testid="message-reaction-quick-row">
              {emojis.slice(0, QUICK_REACTION_COUNT).map((emoji, index) => renderReaction(emoji, index))}
              {hasMoreReactions && (
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => setExpanded(true)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:border-[var(--nova-accent-color,#881337)]/45 hover:bg-[var(--nova-accent-color,#881337)]/12 hover:text-[var(--nova-text-primary)] active:scale-95 motion-reduce:transition-none cursor-pointer"
                  aria-label={translate('chat.moreReactions')}
                  aria-expanded={expanded}
                  aria-controls="message-reaction-grid"
                  title={translate('chat.moreReactions')}
                  data-testid="message-reaction-expand"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="mx-0.5 h-4 w-px shrink-0 bg-[var(--nova-overlay-strong)]" />
            {messageActions}
          </>
        )}
        <div
          id="message-reaction-grid"
          data-testid="message-reaction-grid"
          className="grid grid-cols-4 gap-1"
          hidden={!expanded}
        >
          {emojis.map((emoji, index) => renderReaction(emoji, index, true))}
        </div>
      </div>
    </>
  );
}
