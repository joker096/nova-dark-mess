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
        <div className="px-4 py-1.5 bg-[var(--nova-surface)]/95 backdrop-blur-md border-t border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-between text-xs z-20 animate-in fade-in slide-in-from-bottom-1">
          <div className="flex items-center gap-2 truncate">
            <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)] shrink-0 animate-pulse" />
            <span className="text-[var(--nova-text-secondary)] truncate text-[12px]">
              <strong className="text-[var(--nova-accent-color,#881337)] font-semibold">
                {scheduledMessages.length}
              </strong>{' '}
              {scheduledMessages.length === 1 ? 'message scheduled' : 'messages scheduled'} (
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
                triggerPinnedToast('Sent scheduled message now');
              }}
              className="text-[11px] text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer"
            >
              Send Now
            </button>
            <button
              onClick={() => {
                setScheduledMessages([]);
                triggerPinnedToast('Scheduled messages cancelled');
              }}
              className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] p-0.5 cursor-pointer text-xs"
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
