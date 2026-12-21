import React from 'react';
import { Reply, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { ChatMessage } from '../../types/messenger';

interface ChatReplyBannerProps {
  replyingTo: ChatMessage | null;
  profile: { name: string };
  handleJumpToMessage: (msgId: string) => void;
  setReplyingTo: React.Dispatch<React.SetStateAction<ChatMessage | null>>;
  triggerPinnedToast: (text: string) => void;
}

export const ChatReplyBanner: React.FC<ChatReplyBannerProps> = ({
  replyingTo,
  profile,
  handleJumpToMessage,
  setReplyingTo,
  triggerPinnedToast,
}) => {
  const { t } = useLanguage();

  return (
    <>
      {/* Reply Preview Banner */}
      {replyingTo && (
        <div className="px-4 py-2 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between text-xs z-20 backdrop-blur-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
          <div
            onClick={() => handleJumpToMessage(replyingTo.id)}
            className="flex items-center gap-2.5 truncate cursor-pointer group flex-1 mr-2"
            title={t('chat.replyingTo')}
          >
            <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0 border border-[var(--nova-accent-color,#881337)]/30">
              <Reply className="w-3.5 h-3.5" />
            </div>
            <div className="truncate flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--nova-accent-color,#881337)] font-bold text-[12px] group-hover:underline">
                  Replying to {replyingTo.senderId === 'me' ? 'Yourself' : profile.name}
                </span>
                <span className="text-[11px] text-[var(--nova-text-muted)]">· Click to jump</span>
              </div>
              <p className="text-[var(--nova-text-muted)] truncate text-[12px] mt-0.5 font-normal">
                {replyingTo.text || (replyingTo.voiceNote ? t('voiceMessage', { duration: replyingTo.voiceNote.duration }) : t('chat.photoAttachment'))}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setReplyingTo(null);
              triggerPinnedToast('Reply cancelled');
            }}
            className="inline-flex min-h-11 items-center justify-center px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition flex items-center gap-1 text-[12px] font-semibold cursor-pointer shrink-0 active:scale-95"
            title={t('common.cancel')}
          >
            <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
            <span>Cancel</span>
          </button>
        </div>
      )}
    </>
  );
};
