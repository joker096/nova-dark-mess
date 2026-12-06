import React from 'react';
import { IconX as X } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface QuickRepliesPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (text: string) => void;
  onAddToMessage: (text: string) => void;
  insertInsteadOfSend: boolean;
  t: TFunction<'translation', undefined>;
}

export const QuickRepliesPicker: React.FC<QuickRepliesPickerProps> = ({
  isOpen,
  onClose,
  onSelect,
  onAddToMessage,
  insertInsteadOfSend,
  t,
}) => {
  if (!isOpen) return null;

  const quickReplies = [
    'OK',
    'Thanks!',
    'Sounds good',
    'See you there',
    'On my way',
    'Running late',
    'Can\'t make it',
    'Let me check',
    'Sure thing',
    'No problem',
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end"
      onClick={onClose}
    >
      <div
        className="w-full bg-[var(--nova-surface)] rounded-t-2xl p-4 space-y-4 animate-in slide-in-from-bottom-2 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[var(--nova-text-primary)]">
            {t('chat.sendOptions.quickReplies', { defaultValue: 'Quick Replies' })}
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => {
                onAddToMessage(reply);
              }}
              className="w-full py-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-accent-color)] hover:text-[var(--nova-on-accent)] transition active:scale-95"
            >
              {reply}
            </button>
          ))}
        </div>
        <div className="pt-2 border-t border-[var(--nova-border-subtle)]">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuickRepliesPicker;