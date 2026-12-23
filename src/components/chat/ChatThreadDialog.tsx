import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { getThreadMessages } from '../../lib/messaging/threads';
import type { ChatMessage } from '../../types/messenger';

interface ChatThreadDialogProps {
  activeThreadRootId: string | null;
  messages: ChatMessage[];
  onClose: () => void;
}

export const ChatThreadDialog: React.FC<ChatThreadDialogProps> = ({
  activeThreadRootId,
  messages,
  onClose,
}) => {
  const { t } = useLanguage();
  const isOpen = Boolean(activeThreadRootId);
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.6 };
  const threadMessages = activeThreadRootId
    ? getThreadMessages(messages, activeThreadRootId)
    : [];

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          ref={dialogRef}
          key="chat-thread-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-thread-title"
          data-testid="chat-thread-dialog"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6, scale: prefersReducedMotion ? 1 : 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 3, scale: prefersReducedMotion ? 1 : 0.99 }}
            transition={transition}
            className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-5 max-w-md w-full shadow-2xl space-y-3 max-h-[70vh] max-h-[calc(100dvh-3rem)] min-h-0 overflow-y-auto overscroll-contain"
          >
            <div className="flex items-center justify-between">
              <h3 id="chat-thread-title" className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.thread')}</h3>
              <button
                type="button"
                onClick={onClose}
                className="h-11 w-11 shrink-0 rounded-full flex items-center justify-center text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                aria-label={t('common.close')}
                title={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {threadMessages.length === 0 ? (
                <p className="text-xs text-[var(--nova-text-muted)]">{t('chat.noThreadMessages')}</p>
              ) : threadMessages.map((m) => (
                <div key={m.id} className="px-3 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs text-[var(--nova-text-primary)]">
                  {m.text || (m.deleted ? t('chat.messageDeleted') : '…')}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
