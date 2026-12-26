import React from 'react';
import type { RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ChatEmojiQuickBarProps {
  isOpen: boolean;
  emojiBarRef: RefObject<HTMLDivElement>;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

const QUICK_EMOJIS = ['😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏'];

export const ChatEmojiQuickBar: React.FC<ChatEmojiQuickBarProps> = ({
  isOpen,
  emojiBarRef,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const panelTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.58 };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          ref={emojiBarRef}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 7, scale: 0.985 }}
          transition={panelTransition}
          data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
          style={{ transformOrigin: 'bottom left' }}
          className="flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl shadow-2xl overflow-x-auto no-scrollbar"
          data-testid="emoji-bar"
        >
          <span className="text-[11px] text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">
            {t('stickers.tapToInsert')}
          </span>
          {QUICK_EMOJIS.map((emoji, index) => {
            const label = t('stickers.tapToInsert') + ' ' + emoji;
            return (
              <motion.button
                key={emoji}
                type="button"
                data-testid="emoji-quick-bar-entry"
                data-index={index}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.82, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        type: 'spring',
                        stiffness: 540,
                        damping: 30,
                        mass: 0.38,
                        delay: index * 0.014,
                      }
                }
                onClick={() => onSelect(emoji)}
                className="text-lg p-1 rounded-xl hover:bg-[var(--nova-overlay-medium)] hover:scale-125 transition active:scale-90 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 cursor-pointer shrink-0"
                title={label}
                aria-label={label}
              >
                {emoji}
              </motion.button>
            );
          })}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition motion-reduce:transition-none ml-auto shrink-0"
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
