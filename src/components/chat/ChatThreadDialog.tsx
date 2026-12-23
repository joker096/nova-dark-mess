import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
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
  const reduceMotion = useReducedMotion();
  const dialogRef = useFocusTrap<HTMLDivElement>(Boolean(activeThreadRootId), onClose);

  if (!activeThreadRootId) return null;

  const threadMessages = getThreadMessages(messages, activeThreadRootId);

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-thread-title"
      data-testid="chat-thread-backdrop"
      data-reduced-motion={reduceMotion ? "true" : "false"}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.16 }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-5 max-w-md w-full shadow-2xl space-y-3 max-h-[70vh] max-h-[calc(100dvh-3rem)] min-h-0 overflow-y-auto overscroll-contain"
      >
        <div className="flex items-center justify-between">
          <h3 id="chat-thread-title" className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.thread')}</h3>
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-11 shrink-0 rounded-full flex items-center justify-center text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition motion-reduce:transition-none cursor-pointer"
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
  );
};
