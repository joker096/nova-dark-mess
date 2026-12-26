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
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 460, damping: 36, mass: 0.55 };

  return (
    <>
      {/* SCHEDULED MESSAGES QUEUE BANNER */}
      <AnimatePresence initial={false}>
        {scheduledMessages.length > 0 && (
        <motion.div
          data-testid="scheduled-queue-banner"
          data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
          transition={transition}
          className="px-4 py-1.5 bg-[var(--nova-surface)]/95 backdrop-blur-md border-t border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-between text-xs z-20">
          <div className="flex items-center gap-2 truncate">
            <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)] shrink-0" />
            <span className="text-[var(--nova-text-secondary)] truncate text-[12px]">
              <AnimatePresence initial={false} mode="wait">
                <motion.span
                  key={scheduledMessages.length}
                  data-testid="scheduled-queue-count"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -2 }}
                  transition={transition}
                  className="inline-block"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {scheduledMessages.length === 1
                    ? t('chat.oneMessageScheduled', { count: scheduledMessages.length })
                    : t('chat.manyMessagesScheduled', { count: scheduledMessages.length })}
                </motion.span>
              </AnimatePresence>
              {' ('}{scheduledMessages[0].formattedTime}{')'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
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
              className="text-[11px] text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer"
            >
              {t('chat.sendNow')}
            </button>
            <button
              onClick={() => {
                setScheduledMessages([]);
                triggerPinnedToast(t('chat.scheduledMessagesCancelled'));
              }}
              className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] p-0.5 cursor-pointer text-xs"
              title={t('common.cancel')}
            >
              ✕
            </button>
          </div>
        </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
