import React from 'react';
import { useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import type { BotSession } from '../../lib/bots/session';

interface ChatBlockBotConfirmModalProps {
  isOpen: boolean;
  botId?: string;
  getBotSession?: () => BotSession;
  onClose: () => void;
  onBlocked: () => void;
  showToast: (message: string) => void;
}

export const ChatBlockBotConfirmModal: React.FC<ChatBlockBotConfirmModalProps> = ({
  isOpen,
  botId,
  getBotSession,
  onClose,
  onBlocked,
  showToast,
}) => {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`fixed inset-0 z-[90] bg-black/80 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} flex items-center justify-center p-4 ${reduceMotion ? '' : 'animate-in fade-in'}`}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-block-bot-title"
        tabIndex={-1}
        className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <h3 id="chat-block-bot-title" className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.blockBot', { defaultValue: 'Block bot' })}</h3>
          <button
            onClick={onClose}
            className={`h-11 w-11 min-h-11 min-w-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] cursor-pointer ${reduceMotion ? '' : 'transition'}`}
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <p className="text-[13px] text-[var(--nova-text-secondary)]">
            {t('chat.blockBotConfirm', { defaultValue: 'Block this bot? You will no longer receive messages from it.' })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (!botId || !getBotSession) return;
                void getBotSession()
                  .setBlocked(botId, true)
                  .then(() => {
                    onBlocked();
                    showToast(t('chat.botBlocked', { defaultValue: 'Bot blocked' }));
                  })
                  .catch(() => {
                    showToast(t('chat.botBlockFailed', { defaultValue: 'Could not block bot' }));
                  });
              }}
              className={`flex-1 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/30 ${reduceMotion ? '' : 'transition'} cursor-pointer`}
            >
              {t('chat.block', { defaultValue: 'Block' })}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[12px] font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] ${reduceMotion ? '' : 'transition'} cursor-pointer`}
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
