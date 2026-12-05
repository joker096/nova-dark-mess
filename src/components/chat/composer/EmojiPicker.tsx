import React from 'react';
import { X } from '@tabler/icons-react';
import type { TFunction } from 'i18next';
import { COMPOSER_ZINDEX } from '../../../lib/ui/composerSizes';

interface EmojiPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
  onInsertStickerText: (sticker: any) => void;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const EmojiPicker: React.FC<EmojiPickerProps> = ({
  isOpen,
  onClose,
  onSelectEmoji,
  onInsertStickerText,
  t,
}) => {
  if (!isOpen) return null;

  const emojis = ['😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏'];

  return (
    <div
      className="flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto no-scrollbar"
      data-testid="emoji-bar"
      style={{ zIndex: COMPOSER_ZINDEX.emojiPicker }}
    >
      <span className="nova-caption text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">
        {t('composer.insertEmoji', { defaultValue: 'Insert:' })}
      </span>
      {['😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏'].map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => {
            onSelectEmoji(emoji);
          }}
          className="text-lg p-1 rounded-xl hover:bg-[var(--nova-overlay-medium)] hover:scale-125 transition active:scale-90 cursor-pointer shrink-0"
          title={`Insert ${emoji}`}
        >
          {emoji}
        </button>
      ))}
      <button
        type="button"
        onClick={onClose}
        className="p-1 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
        aria-label={t('a11y.closeEmojiPicker')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};