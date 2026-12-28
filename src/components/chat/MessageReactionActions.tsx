import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CheckCheck,
  ChevronUp,
  Copy,
  Forward,
  Languages,
  Loader2,
  MoreHorizontal,
  Pin,
  Reply,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import type { ChatMessage } from '../../types/messenger';

interface MessageReactionActionsProps {
  message: ChatMessage;
  emojis: readonly string[];
  position: CSSProperties;
  copied: boolean;
  translating: boolean;
  translate: (key: string) => string;
  onDismiss: () => void;
  returnFocusTo?: HTMLButtonElement | null;
  onSelectReaction: (messageId: string, emoji: string) => void;
  onReply: (message: ChatMessage) => void;
  onTogglePin: (messageId: string) => void;
  onCopy: (message: ChatMessage) => void;
  onTranslate: (message: ChatMessage) => void;
  onForward: (messageId: string) => void;
}

/** Floating reaction picker and message actions, isolated from the message list. */
export function MessageReactionActions({
  message,
  emojis,
  position,
  copied,
  translating,
  translate,
  onDismiss,
  returnFocusTo = null,
  onSelectReaction,
  onReply,
  onTogglePin,
  onCopy,
  onTranslate,
  onForward,
}: MessageReactionActionsProps) {
  const prefersReducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    const firstAction = panel?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    firstAction?.focus({ preventScroll: true });

    return () => {
      returnFocusTo?.focus({ preventScroll: true });
    };
  }, [message.id, returnFocusTo]);

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  };
  const [isExpanded, setIsExpanded] = useState(false);
  const emojiGridId = useId();
  const quickEmojis = emojis.slice(0, 5);
  const additionalEmojis = emojis.slice(5);
  const panelTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 440, damping: 32, mass: 0.55 };
  const fadeTransition = { duration: prefersReducedMotion ? 0 : 0.14, ease: 'easeOut' as const };

  const renderSelectedMarker = (selected: boolean) =>
    selected ? (
      <span className="absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--nova-accent-color,#881337)] shadow-[0_0_6px_var(--nova-accent-color,#881337)]" />
    ) : null;

  return createPortal(
    <>
      <motion.div
        aria-hidden="true"
        role="presentation"
        onClick={onDismiss}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
        transition={fadeTransition}
        className="fixed inset-0 z-30 bg-black/35"
        data-testid="reaction-picker-backdrop"
      />
      <motion.div
        ref={panelRef}
        id={`message-reaction-actions-${message.id}`}
        role="dialog"
        aria-modal="true"
        aria-label={translate('chat.chatActions')}
        onKeyDown={handlePanelKeyDown}
        onClick={(event) => event.stopPropagation()}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 9 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: 5 }}
        layout={!prefersReducedMotion}
        transition={panelTransition}
        className="fixed z-40 flex max-h-[min(70dvh,440px)] w-[min(304px,calc(100vw-1rem))] flex-col gap-2 overflow-y-auto overscroll-contain rounded-[14px] border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 px-2 py-2 shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-[2px]"
        style={{ ...position, touchAction: 'pan-y', transformOrigin: 'center center' }}
        data-testid="message-reaction-actions"
      >
        <div className="flex w-full items-center justify-between gap-1" role="group" aria-label={translate('chat.messageActions.react')}>
          {quickEmojis.map((emoji) => {
            const selected = message.reactions?.some(
              (reaction) => reaction.emoji === emoji && reaction.fromMe,
            );
            return (
              <button
                key={emoji}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectReaction(message.id, emoji);
                }}
                aria-pressed={selected}
                className={`relative flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 cursor-pointer ${
                  selected
                    ? 'bg-[var(--nova-overlay-strong)] scale-105'
                    : 'bg-transparent hover:bg-[var(--nova-overlay-medium)] hover:scale-105 active:scale-95'
                }`}
                title={`${translate('chat.messageActions.react')}: ${emoji}`}
                aria-label={`${translate('chat.messageActions.react')}: ${emoji}`}
              >
                <span className="select-none">{emoji}</span>
                {renderSelectedMarker(Boolean(selected))}
              </button>
            );
          })}

          {additionalEmojis.length > 0 && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIsExpanded((current) => !current);
              }}
              aria-label={translate('common.emojis')}
              aria-expanded={isExpanded}
              aria-controls={emojiGridId}
              title={translate('common.emojis')}
              className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition-colors hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              data-testid="reaction-picker-expand"
            >
              {isExpanded ? <ChevronUp className="h-5 w-5" /> : <MoreHorizontal className="h-5 w-5" />}
            </button>
          )}
        </div>

        <AnimatePresence initial={false}>
          {isExpanded && additionalEmojis.length > 0 && (
            <motion.div
              id={emojiGridId}
              key="expanded-reaction-grid"
              role="group"
              aria-label={translate('common.emojis')}
              data-testid="reaction-picker-expanded-grid"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
              transition={fadeTransition}
              className="grid grid-cols-6 justify-items-center gap-1 overflow-hidden"
            >
              {additionalEmojis.map((emoji, index) => {
                const selected = message.reactions?.some(
                  (reaction) => reaction.emoji === emoji && reaction.fromMe,
                );
                return (
                  <motion.button
                    key={emoji}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectReaction(message.id, emoji);
                    }}
                    aria-pressed={selected}
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.84 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : {
                            type: 'spring',
                            stiffness: 520,
                            damping: 30,
                            delay: Math.min(index, 15) * 0.008,
                          }
                    }
                    className={`relative flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 cursor-pointer ${
                      selected
                        ? 'bg-[var(--nova-overlay-strong)] scale-105'
                        : 'bg-transparent hover:bg-[var(--nova-overlay-medium)] hover:scale-105 active:scale-95'
                    }`}
                    title={`${translate('chat.messageActions.react')}: ${emoji}`}
                    aria-label={`${translate('chat.messageActions.react')}: ${emoji}`}
                  >
                    <span className="select-none">{emoji}</span>
                    {renderSelectedMarker(Boolean(selected))}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="h-px w-full shrink-0 bg-[var(--nova-border-subtle)]" />

        <div className="flex w-full items-center gap-1">
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onReply(message);
            }}
            className="flex min-h-11 min-w-11 flex-1 items-center justify-center gap-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 bg-[var(--nova-accent-color,#881337)] px-2 text-[11px] font-semibold text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color,#881337)]/30 transition hover:bg-[var(--nova-accent-color,#9f1239)] active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer"
            title={translate('common.reply')}
            aria-label={translate('common.reply')}
          >
            <Reply className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{translate('chat.messageActions.reply')}</span>
          </button>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onTogglePin(message.id);
            }}
            className={`flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition motion-reduce:transition-none cursor-pointer ${
              message.isPinned
                ? 'bg-[var(--nova-accent-color,#881337)]/20 text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-accent-color,#881337)]/30'
                : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={translate(message.isPinned ? 'chat.messageActions.unpin' : 'chat.messageActions.pin')}
            aria-label={translate(message.isPinned ? 'chat.messageActions.unpin' : 'chat.messageActions.pin')}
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
            className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] motion-reduce:transition-none cursor-pointer"
            title={translate('common.copy')}
            aria-label={translate('common.copy')}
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
            className={`flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition motion-reduce:transition-none cursor-pointer ${
              translating || !message.text
                ? 'cursor-not-allowed text-[var(--nova-text-muted)] opacity-50'
                : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={translate('chat.translate')}
            aria-label={translate('chat.translate')}
          >
            {translating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none text-[var(--nova-accent-color)]" />
            ) : (
              <Languages className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            data-testid="message-action-forward"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onForward(message.id);
            }}
            className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] motion-reduce:transition-none cursor-pointer"
            title={translate('chat.messageActions.forward')}
            aria-label={translate('chat.messageActions.forward')}
          >
            <Forward className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex w-full justify-end">
          <button
            type="button"
            onClick={onDismiss}
            aria-label={translate('common.close')}
            title={translate('common.close')}
            className="flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] transition-colors hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </>,
    document.body,
  );
}
