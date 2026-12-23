import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Forward, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ChatForwardToolbarProps {
  isForwardSelecting: boolean;
  forwardSelectedIds: Set<string>;
  handleOpenForwardModal: () => void;
  handleCancelForward: () => void;
}

export const ChatForwardToolbar: React.FC<ChatForwardToolbarProps> = ({
  isForwardSelecting,
  forwardSelectedIds,
  handleOpenForwardModal,
  handleCancelForward,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.6 };

  return (
    <AnimatePresence initial={false}>
      {isForwardSelecting && (
        <motion.div
          key="chat-forward-toolbar"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4 }}
          transition={transition}
          data-testid="chat-forward-toolbar"
          className="px-4 py-2.5 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between z-20 shadow-md"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0 border border-[var(--nova-accent-color,#881337)]/30">
              <Forward className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[var(--nova-text-primary)]">
                {forwardSelectedIds.size === 1 ? t('chat.oneMessageSelected', { count: forwardSelectedIds.size }) : t('chat.manyMessagesSelected', { count: forwardSelectedIds.size })}
              </span>
              <p className="text-[11px] text-[var(--nova-text-muted)]">{t('chat.tapMessagesToSelect')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="chat-forward-open-recipient"
              onClick={handleOpenForwardModal}
              className="px-3 py-1.5 rounded-full bg-[var(--nova-accent-color,#881337)] hover:brightness-110 text-[var(--nova-on-accent)] text-xs font-semibold transition cursor-pointer shadow-md shadow-[var(--nova-accent-color,#881337)]/30 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 flex items-center gap-1.5"
            >
              <Forward className="w-3.5 h-3.5" />
              <span>{t('common.forward')}</span>
            </button>
            <button
              type="button"
              onClick={handleCancelForward}
              className="inline-flex min-h-11 items-center justify-center px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition flex items-center gap-1 text-[12px] font-semibold cursor-pointer active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              title={t('common.cancel')}
              aria-label={t('common.cancel')}
            >
              <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
              <span>{t('common.cancel')}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
