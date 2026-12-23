import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Clock } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { ChatMessage } from '../../types/messenger';
import type { ScheduledMessageItem } from './types';

interface ChatScheduledBannerProps {
  scheduledMessages: ScheduledMessageItem[];
  setScheduledMessages: React.Dispatch<React.SetStateAction<ScheduledMessageItem[]>>;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  triggerPinnedToast: (text: string) => void;
}

export const ChatScheduledBanner: React.FC<ChatScheduledBannerProps> = ({
  scheduledMessages,
  setScheduledMessages,
  setMessages,
  triggerPinnedToast,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.6 };

  return (
    <AnimatePresence initial={false}>
      {scheduledMessages.length > 0 && (
        <motion.div
          key="chat-scheduled-banner"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 3 }}
          transition={transition}
          data-testid="chat-scheduled-banner"
          className="px-4 py-1.5 bg-[var(--nova-surface)]/95 backdrop-blur-sm border-t border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-between text-xs z-20"
        >
          <div className="flex items-center gap-2 truncate">
            <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)] shrink-0" />
            <span className="text-[var(--nova-text-secondary)] truncate text-[12px]">
              {scheduledMessages.length === 1
                ? t('chat.oneMessageScheduled', { count: scheduledMessages.length })
                : t('chat.manyMessagesScheduled', { count: scheduledMessages.length })} (
              {scheduledMessages[0].formattedTime})
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const item = scheduledMessages[0];
                setScheduledMessages((prev) => prev.slice(1));
                const newMsg: ChatMessage = {
                  id: 'm-' + Date.now(),
                  senderId: 'me',
                  text: item.text,
                  voiceNote: item.voiceNote,
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  isRead: true,
                };
                setMessages((msgs) => [...msgs, newMsg]);
                triggerPinnedToast(t('chat.scheduledMessageSentNow'));
              }}
              className="text-[11px] text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
            >
              {t('chat.sendNow')}
            </button>
            <button
              type="button"
              onClick={() => {
                setScheduledMessages([]);
                triggerPinnedToast(t('chat.scheduledMessagesCancelled'));
              }}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] p-1 cursor-pointer text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              title={t('common.cancel')}
              aria-label={t('common.cancel')}
            >
              ✕
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
