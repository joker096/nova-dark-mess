import { useState, type CSSProperties } from 'react';
import { CheckCheck, ChevronDown, ChevronUp, Copy, Forward, Languages, Loader2, Pin, Reply } from 'lucide-react';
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

const MORE_REACTIONS = [
  '😍', '🥰', '😘', '😊', '🤔', '😭',
  '🥳', '😎', '🙏', '👏', '🙌', '💯',
  '✨', '💔', '❤️‍🔥', '🤝', '☀️', '🌹',
  '😁', '🙃', '💖', '🎂', '💡', '👀',
] as const;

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
  const [showMoreReactions, setShowMoreReactions] = useState(false);
  const selectReaction = (emoji: string) => onSelectReaction(message.id, emoji);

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
        onClick={(event) => event.stopPropagation()}
        className="fixed z-40 flex max-w-[calc(100vw-1rem)] flex-col gap-1.5 rounded-2xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 p-2 shadow-[0_12px_36px_rgba(0,0,0,0.72)] backdrop-blur-md animate-in zoom-in-95 fade-in duration-150"
        style={position}
        data-testid="message-reaction-actions"
      >
        <div className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain no-scrollbar">
          {emojis.map((emoji) => {
            const selected = message.reactions?.some((reaction) => reaction.emoji === emoji && reaction.fromMe);
            return (
              <button
                key={emoji}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectReaction(emoji)}
                className={`relative shrink-0 rounded-full p-1 text-xl transition-transform hover:scale-110 active:scale-95 ${ 
                  selected ? 'bg-[var(--nova-overlay-strong)] scale-110' : 'hover:bg-[var(--nova-overlay-medium)]'
                }`}
                title={`React with ${emoji}`}
                aria-pressed={Boolean(selected)}
              >
                <span className="select-none">{emoji}</span>
                {selected && (
                  <span className="absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--nova-accent-color,#881337)]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowMoreReactions((shown) => !shown)}
            className="flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--nova-text-secondary)] transition-colors hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
            aria-label={translate('common.more')}
            aria-expanded={showMoreReactions}
            aria-controls={showMoreReactions ? "more-message-reactions" : undefined}
            title={translate('common.more')}
          >
            {translate('common.more')}
            {showMoreReactions ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-[var(--nova-overlay-strong)]" />

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onReply(message);
              }}
              className="flex items-center gap-1 rounded-full bg-[var(--nova-accent-color,#881337)] px-2 py-1 text-[11px] font-semibold text-[var(--nova-on-accent)] transition hover:bg-[var(--nova-accent-color,#9f1239)] active:scale-95"
              title={translate('common.reply')}
            >
              <Reply className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{translate('common.reply')}</span>
            </button>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onTogglePin(message.id);
              }}
              className={`rounded-full p-1.5 transition ${ 
                message.isPinned
                  ? 'bg-[var(--nova-accent-color,#881337)]/20 text-[var(--nova-accent-color,#881337)]'
                  : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
              }`}
              title={message.isPinned ? translate('common.unpin') : translate('common.pin')}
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
              className="rounded-full p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
              title={translate('common.copy')}
            >
              {copied ? (
                <CheckCheck className="h-3.5 w-3.5 text-[var(--nova-accent-color,#881337)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onTranslate(message);
              }}
              disabled={translating || !message.text}
              className="rounded-full p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              title={translate('chat.translate')}
            >
              {translating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--nova-accent-color)]" />
              ) : (
                <Languages className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onForward(message.id);
              }}
              className="rounded-full p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
              title={translate('common.forward')}
            >
              <Forward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showMoreReactions && (
          <div
            id="more-message-reactions"
            className="grid grid-cols-6 gap-1 border-t border-[var(--nova-border-color)] pt-1.5 animate-in fade-in slide-in-from-top-1 duration-150"
            data-testid="more-message-reactions"
          >
            {MORE_REACTIONS.filter((emoji) => !emojis.includes(emoji)).map((emoji) => {
              const selected = message.reactions?.some((reaction) => reaction.emoji === emoji && reaction.fromMe);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => selectReaction(emoji)}
                  className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg text-xl transition-colors hover:bg-[var(--nova-overlay-medium)] active:scale-95 ${ 
                    selected ? 'bg-[var(--nova-overlay-strong)]' : ''
                  }`}
                  title={`React with ${emoji}`}
                  aria-pressed={Boolean(selected)}
                >
                  <span className="select-none">{emoji}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
