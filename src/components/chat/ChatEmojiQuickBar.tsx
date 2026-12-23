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
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 460, damping: 36, mass: 0.55 };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          ref={emojiBarRef}
          key="chat-emoji-quickbar"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 3 }}
          transition={transition}
          className="flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-sm border border-[var(--nova-border-subtle)] rounded-2xl shadow-xl overflow-x-auto no-scrollbar"
          data-testid="emoji-bar"
        >
          <span className="text-[11px] text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">{t('stickers.tapToInsert')}</span>
          {QUICK_EMOJIS.map((emoji) => {
            const label = t('stickers.tapToInsert') + ' ' + emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => onSelect(emoji)}
                className={`text-lg p-1 rounded-xl hover:bg-[var(--nova-overlay-medium)] cursor-pointer shrink-0 ${prefersReducedMotion ? '' : 'hover:scale-125 transition active:scale-90'}`}
                title={label}
                aria-label={label}
              >
                {emoji}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] ml-auto shrink-0 ${prefersReducedMotion ? '' : 'transition'}`}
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
