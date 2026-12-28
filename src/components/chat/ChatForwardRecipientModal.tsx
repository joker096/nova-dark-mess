import React from 'react';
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

  if (!isOpen) return null;

  const recipients = chatRepository.listChats().filter((chat) => chat.id !== chatId && chat.type !== 'channel');

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-0 pt-[var(--nova-safe-top)] pb-[var(--nova-safe-bottom)] sm:p-3 sm:pt-[max(0.75rem,var(--nova-safe-top))] sm:pb-[max(0.75rem,var(--nova-safe-bottom))]" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        data-testid="chat-forward-dialog"
        aria-modal="true"
        aria-labelledby="chat-forward-title"
        tabIndex={-1}
        className="nova-forward-dialog w-full max-w-sm mx-0 sm:mx-4 bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-t-[14px] rounded-b-none sm:rounded-[14px] shadow-2xl shadow-black/50 overflow-hidden max-h-[calc(100dvh-var(--nova-safe-top)-var(--nova-safe-bottom))] animate-in slide-in-from-bottom-3 fade-in duration-180 motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nova-forward-header p-4 border-b border-[var(--nova-border-subtle)] flex items-center justify-between">
          <h3 id="chat-forward-title" className="font-bold text-lg text-[var(--nova-text-primary)]">{t('common.forward')}</h3>
          <button
            type="button"
            data-testid="chat-forward-close"
            onClick={onClose}
            className="nova-forward-close min-h-11 min-w-11 flex items-center justify-center rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div data-testid="forward-recipient-list" className="nova-forward-list max-h-[min(55dvh,420px)] overflow-y-auto overscroll-contain">
          {recipients.length === 0 ? (
            <div
              role="status"
              data-testid="forward-empty-state"
              className="flex min-h-32 flex-col items-center justify-center gap-2 px-6 py-7 text-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nova-accent-color)]/12 text-[var(--nova-accent-color)]">
                <Forward className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-[var(--nova-text-primary)]">
                {t('chat.forwardNoRecipients')}
              </p>
              <p className="max-w-xs text-xs leading-relaxed text-[var(--nova-text-muted)]">
                {t('chat.forwardNoRecipientsHint')}
              </p>
            </div>
          ) : recipients.map((chat) => (
            <button
              key={chat.id}
              type="button"
              data-testid={`forward-recipient-${chat.id}`}
              aria-label={`${chat.name}, ${t(chat.type === 'group' ? 'chat.groupChat' : 'chat.directChat')}`}
              onClick={() => onForwardToChat(chat.id)}
              className="nova-forward-recipient-row min-h-11 w-full flex items-center gap-3 px-3 py-2 hover:bg-[var(--nova-overlay-weak)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
            >
              <LazyMedia
                src={chat.avatar}
                alt=""
                className="nova-forward-avatar w-10 h-10 rounded-full object-cover ring-1 ring-[var(--nova-border-subtle)]"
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
      </div>
    </div>
  );
};
