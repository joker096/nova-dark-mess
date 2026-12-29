import React from 'react';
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

  return (
    <>
      {/* FORWARD SELECTION TOOLBAR */}
      {isForwardSelecting && (
        <div data-testid="chat-forward-toolbar" className="px-3 py-2 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex flex-wrap items-center justify-between gap-2 z-20 backdrop-blur-[2px] shadow-md animate-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none">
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
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              data-testid="chat-forward-open-recipient"
              onClick={handleOpenForwardModal}
              className="min-h-11 min-w-0 px-3 py-2 rounded-[8px] bg-[var(--nova-accent-color,#881337)] hover:brightness-110 text-[var(--nova-on-accent)] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm active:scale-95 motion-reduce:active:scale-100 flex items-center gap-1.5"
            >
              <Forward className="w-3.5 h-3.5" />
              <span>{t('common.forward')}</span>
            </button>
            <button
              data-testid="chat-forward-cancel"
              onClick={handleCancelForward}
              className="inline-flex min-h-11 min-w-0 items-center justify-center px-2 py-1 rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 transition-colors duration-150 motion-reduce:transition-none items-center gap-1 text-[12px] font-semibold cursor-pointer active:scale-95 motion-reduce:active:scale-100"
              title={t('common.cancel')}
            >
              <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
              <span>{t('common.cancel')}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
