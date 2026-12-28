import React from 'react';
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

  if (!isOpen) return null;

  return (
    <div ref={emojiBarRef} role="group" aria-label={t('stickers.tapToInsert')} className="flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-[2px] border border-[var(--nova-border-subtle)] rounded-[14px] shadow-2xl animate-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none overflow-x-auto overscroll-x-contain no-scrollbar" data-testid="emoji-bar">
      <span className="text-[11px] text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">{t('stickers.tapToInsert')}</span>
      {QUICK_EMOJIS.map((emoji) => {
        const label = t('stickers.tapToInsert') + ' ' + emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] text-lg hover:bg-[var(--nova-overlay-medium)] transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 cursor-pointer"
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
        className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
        aria-label={t('common.close')}
        title={t('common.close')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
