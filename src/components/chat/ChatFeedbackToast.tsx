import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Clock } from 'lucide-react';

interface ChatFeedbackToastProps {
  message: string | null;
  hasUndo?: boolean;
}

/**
 * Compact chat feedback anchored above the composer. The spring is deliberately
 * short and restrained so rapid status messages do not compete with the chat.
 */
export function ChatFeedbackToast({ message, hasUndo = false }: ChatFeedbackToastProps) {
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 520, damping: 36, mass: 0.68 };

  return (
    <AnimatePresence initial={false} mode="wait">
      {message && (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985 }}
          transition={transition}
          className="pointer-events-none fixed left-1/2 z-[60] flex w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-2.5 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)]/96 px-3.5 py-2.5 text-[12px] leading-5 text-[var(--nova-text-primary)] shadow-[0_10px_28px_rgba(0,0,0,0.38)] backdrop-blur-sm"
          style={{
            bottom: hasUndo
              ? 'calc(9rem + var(--nova-safe-bottom, env(safe-area-inset-bottom, 0px)))'
              : 'calc(5.5rem + var(--nova-safe-bottom, env(safe-area-inset-bottom, 0px)))',
            transformOrigin: 'center bottom',
          }}
          data-testid="chat-feedback-toast"
        >
          <Clock
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-[var(--nova-accent-color,#881337)]"
          />
          <span className="min-w-0 flex-1 break-words">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
