import React from 'react';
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

  return (
    <>
      {/* SCHEDULED MESSAGES QUEUE BANNER */}
      {scheduledMessages.length > 0 && (
        <div role="status" aria-live="polite" aria-atomic="true" data-testid="scheduled-messages-banner" className="px-4 py-1.5 bg-[var(--nova-surface)]/95 backdrop-blur-[2px] border-t border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-between text-xs z-20 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
          <div className="flex items-center gap-2 truncate">
            <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)] shrink-0 animate-pulse motion-reduce:animate-none" />
            <span className="text-[var(--nova-text-secondary)] truncate text-[12px]">
              {scheduledMessages.length === 1
                ? t('chat.oneMessageScheduled', { count: scheduledMessages.length })
                : t('chat.manyMessagesScheduled', { count: scheduledMessages.length })} (
              {scheduledMessages[0].formattedTime})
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
              className="min-h-11 rounded-[8px] px-2 text-[11px] text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
            >
              {t('chat.sendNow')}
            </button>
            <button
              onClick={() => {
                setScheduledMessages([]);
                triggerPinnedToast(t('chat.scheduledMessagesCancelled'));
              }}
              className="min-h-11 min-w-11 rounded-[8px] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] p-0.5 cursor-pointer text-xs transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
              aria-label={t('common.cancel')}
              title={t('common.cancel')}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
};
