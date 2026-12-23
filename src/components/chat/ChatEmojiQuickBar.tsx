import React from 'react';
import { useReducedMotion } from 'motion/react';
import type { RefObject } from 'react';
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
  const reduceMotion = useReducedMotion();

  if (!isOpen) return null;

  return (
    <div ref={emojiBarRef} className={`flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} border border-[var(--nova-border-subtle)] rounded-2xl shadow-2xl ${reduceMotion ? '' : 'animate-in slide-in-from-bottom-2 duration-150'} overflow-x-auto no-scrollbar`} data-testid="emoji-bar">
      <span className="text-[11px] text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">{t('stickers.tapToInsert')}</span>
      {QUICK_EMOJIS.map((emoji) => {
        const label = t('stickers.tapToInsert') + ' ' + emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className="text-lg p-1 rounded-xl hover:bg-[var(--nova-overlay-medium)] hover:scale-125 transition active:scale-90 cursor-pointer shrink-0"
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
        className="p-1 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
        aria-label={t('common.close')}
        title={t('common.close')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
