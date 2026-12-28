import React from 'react';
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
  const dialogRef = useFocusTrap<HTMLDivElement>(Boolean(activeThreadRootId), onClose);

  if (!activeThreadRootId) return null;

  const threadMessages = getThreadMessages(messages, activeThreadRootId);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-thread-title"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-150 motion-reduce:animate-none"
    >
      <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-[14px] p-4 max-w-md w-full shadow-2xl space-y-3 max-h-[70vh] max-h-[calc(100dvh-3rem)] min-h-0 overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between">
          <h3 id="chat-thread-title" className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.thread')}</h3>
          <button
            type="button"
            data-testid="chat-thread-close"
            onClick={onClose}
            className="h-11 w-11 min-h-11 min-w-11 shrink-0 rounded-[10px] flex items-center justify-center text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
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
            <div key={m.id} className="px-3 py-2 rounded-[10px] bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs text-[var(--nova-text-primary)]">
              {m.text || (m.deleted ? t('chat.messageDeleted') : '…')}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
