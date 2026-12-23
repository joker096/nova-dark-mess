import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCheck, Copy, Forward, Languages, Loader2, Pin, Reply } from 'lucide-react';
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
  const prefersReducedMotion = useReducedMotion();
  const panelTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 440, damping: 32, mass: 0.55 };
  const fadeTransition = { duration: prefersReducedMotion ? 0 : 0.14, ease: 'easeOut' as const };

  return (
    <>
      <motion.button
        type="button"
        aria-label={translate('common.close')}
        onClick={(event) => {
          event.stopPropagation();
          onDismiss();
        }}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
        transition={fadeTransition}
        className="fixed inset-0 z-30 border-0 bg-black/35 p-0"
        data-testid="reaction-picker-backdrop"
      />
      <motion.div
        role="group"
        aria-label={translate('chat.chatActions')}
        onClick={(event) => event.stopPropagation()}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 9 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: 5 }}
        transition={panelTransition}
        className="fixed z-40 flex max-w-[calc(100vw-1rem)] flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 px-2 py-1.5 no-scrollbar shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-sm"
        style={{ ...position, touchAction: 'pan-x', transformOrigin: 'center center' }}
        data-testid="message-reaction-actions"
      >
        {emojis.map((emoji) => {
          const selected = message.reactions?.some((reaction) => reaction.emoji === emoji && reaction.fromMe);
          return (
            <button
              key={emoji}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onSelectReaction(message.id, emoji)}
              className={`shrink-0 text-xl p-1 rounded-full hover:scale-135 active:scale-95 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 cursor-pointer relative group ${
                selected ? 'bg-[var(--nova-overlay-strong)] scale-120' : 'hover:bg-[var(--nova-overlay-medium)]'
              }`}
              title={`${translate('chat.messageActions.react')}: ${emoji}`}
              aria-label={`${translate('chat.messageActions.react')}: ${emoji}`}
            >
              <span className="select-none">{emoji}</span>
              {selected && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--nova-accent-color,#881337)] absolute -bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_var(--nova-accent-color,#881337)]" />
              )}
            </button>
          );
        })}

        <div className="mx-0.5 h-4 w-[1px] shrink-0 bg-[var(--nova-overlay-strong)]" />

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onReply(message);
            }}
            className="px-2 py-1 rounded-full bg-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-accent-color,#9f1239)] text-[var(--nova-on-accent)] flex items-center gap-1 text-[11px] font-semibold transition motion-reduce:transition-none cursor-pointer shadow-md shadow-[var(--nova-accent-color,#881337)]/40 active:scale-95 motion-reduce:active:scale-100"
            title={translate('common.reply')}
            aria-label={translate('common.reply')}
          >
            <Reply className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{translate('chat.messageActions.reply')}</span>
          </button>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onTogglePin(message.id);
            }}
            className={`p-1.5 rounded-full transition motion-reduce:transition-none cursor-pointer ${
              message.isPinned
                ? 'text-[var(--nova-accent-color,#881337)] bg-[var(--nova-accent-color,#881337)]/20 hover:bg-[var(--nova-accent-color,#881337)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
            }`}
            title={translate(message.isPinned ? 'chat.messageActions.unpin' : 'chat.messageActions.pin')}
            aria-label={translate(message.isPinned ? 'chat.messageActions.unpin' : 'chat.messageActions.pin')}
          >
            <Pin className={`w-3.5 h-3.5 ${message.isPinned ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onCopy(message);
            }}
            className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition motion-reduce:transition-none cursor-pointer"
            title={translate('common.copy')}
            aria-label={translate('common.copy')}
          >
            {copied ? (
              <CheckCheck className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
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
            className={`p-1.5 rounded-full transition motion-reduce:transition-none cursor-pointer ${
              translating || !message.text
                ? 'text-[var(--nova-text-muted)] cursor-not-allowed opacity-50'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
            }`}
            title={translate('chat.translate')}
            aria-label={translate('chat.translate')}
          >
            {translating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none text-[var(--nova-accent-color)]" />
            ) : (
              <Languages className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onForward(message.id);
            }}
            className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition motion-reduce:transition-none cursor-pointer"
            title={translate('chat.messageActions.forward')}
            aria-label={translate('chat.messageActions.forward')}
          >
            <Forward className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </>
  );
}
