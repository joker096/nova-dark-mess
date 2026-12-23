import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Forward, X } from 'lucide-react';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { useLanguage } from '../../context/LanguageContext';
import { chatRepository } from '../../lib/chats/chatRepository';
import { LazyMedia } from '../LazyMedia';

interface ChatForwardRecipientModalProps {
  isOpen: boolean;
  chatId: string;
  onClose: () => void;
  onForwardToChat: (targetChatId: string) => void;
}

export const ChatForwardRecipientModal: React.FC<ChatForwardRecipientModalProps> = ({
  isOpen,
  chatId,
  onClose,
  onForwardToChat,
}) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.6 };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          key="chat-forward-recipient-overlay"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={transition}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-forward-title"
            data-testid="chat-forward-recipient-dialog"
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 3, scale: 0.99 }}
            transition={transition}
            className="w-full max-w-sm mx-4 bg-[var(--nova-surface)]/98 border border-[var(--nova-border-color)] rounded-3xl shadow-2xl shadow-black/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[var(--nova-border-subtle)] flex items-center justify-between">
              <h3 id="chat-forward-title" className="font-bold text-lg text-[var(--nova-text-primary)]">{t('common.forward')}</h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                aria-label={t('common.close')}
                title={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {chatRepository.listChats().filter((c) => c.id !== chatId && c.type !== 'channel').map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => onForwardToChat(chat.id)}
                  className="w-full flex items-center gap-3 p-3 hover:bg-[var(--nova-overlay-weak)] transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--nova-accent-color,#881337)]"
                >
                  <LazyMedia
                    src={chat.avatar}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover ring-1 ring-[var(--nova-border-subtle)]"
                  />
                  <div className="text-left min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--nova-text-primary)] truncate">{chat.name}</p>
                    <p className="text-[12px] text-[var(--nova-text-muted)]">
                      {t(chat.type === 'group' ? 'chat.groupChat' : 'chat.directChat')}
                    </p>
                  </div>
                  <Forward className="w-4 h-4 text-[var(--nova-accent-color,#881337)] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
