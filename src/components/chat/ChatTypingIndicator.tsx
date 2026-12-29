import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Mic } from 'lucide-react';

interface ChatTypingIndicatorProps {
  visible: boolean;
  isRecording: boolean;
  typingLabel: string;
  recordingLabel: string;
}

export const ChatTypingIndicator: React.FC<ChatTypingIndicatorProps> = ({
  visible,
  isRecording,
  typingLabel,
  recordingLabel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const entrance = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 480, damping: 36, mass: 0.55 };

  const dotMotion = prefersReducedMotion
    ? { y: 0, opacity: 1 }
    : { y: [0, -3, 0], opacity: [0.55, 1, 0.55] };
  const waveMotion = prefersReducedMotion
    ? { scaleY: 1, opacity: 1 }
    : { scaleY: [0.55, 1, 0.65], opacity: [0.65, 1, 0.75] };

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          data-testid="chat-typing-indicator"
          data-typing-activity={isRecording ? 'recording' : 'typing'}
          data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 7, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.985 }}
          transition={entrance}
          className="flex items-start"
        >
          <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-accent-color,#881337)]/25 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 shadow-md shadow-black/50">
            {isRecording ? (
              <>
                <motion.span
                  className="flex h-4 w-4 items-center justify-center text-[var(--nova-accent-color,#881337)]"
                  animate={prefersReducedMotion ? { scale: 1 } : { scale: [1, 1.08, 1] }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Mic className="w-3.5 h-3.5" />
                </motion.span>
                <span className="text-xs text-[var(--nova-accent-color,#881337)] font-semibold">{recordingLabel}</span>
                <div className="flex items-center gap-0.5 h-2.5" aria-hidden="true">
                  {[
                    'h-1',
                    'h-2.5',
                    'h-1.5',
                    'h-2',
                  ].map((height, index) => (
                    <motion.span
                      key={index}
                      data-testid={`chat-typing-wave-bar-${index + 1}`}
                      className={`w-0.5 ${height} bg-[var(--nova-accent-color,#881337)] rounded-full`}
                      style={{ transformOrigin: 'center bottom' }}
                      animate={waveMotion}
                      transition={prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.78, repeat: Infinity, delay: index * 0.12, ease: 'easeInOut' }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                <span className="text-xs text-[var(--nova-accent-color,#881337)] font-semibold">{typingLabel}</span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2].map((index) => (
                    <motion.span
                      key={index}
                      data-testid={`chat-typing-dot-${index + 1}`}
                      className="w-1.5 h-1.5 rounded-full bg-[var(--nova-accent-color,#881337)]"
                      animate={dotMotion}
                      transition={prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.82, repeat: Infinity, delay: index * 0.14, ease: 'easeInOut' }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
