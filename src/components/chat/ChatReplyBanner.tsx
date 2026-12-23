import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
  const prefersReducedMotion = useReducedMotion();
  const previewText = replyingTo
    ? replyingTo.text ||
      (replyingTo.voiceNote
        ? t('voiceMessage', { duration: replyingTo.voiceNote.duration })
        : t('chat.photoAttachment'))
    : '';
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.6 };

  return (
    <AnimatePresence initial={false}>
      {replyingTo && (
        <motion.div
          key={replyingTo.id}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4 }}
          transition={transition}
          className="px-4 py-2 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between text-xs z-20 shadow-md"
          data-testid="chat-reply-banner"
        >
          <button
            type="button"
            onClick={() => handleJumpToMessage(replyingTo.id)}
            className="flex min-w-0 flex-1 mr-2 items-center gap-2.5 rounded-md bg-transparent p-0 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface-raised)]"
            title={t('chat.replyingTo')}
            aria-label={`${t('chat.jumpToMessage')}: ${previewText}`}
          >
            <span className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0 border border-[var(--nova-accent-color,#881337)]/30">
              <Reply className="w-3.5 h-3.5" />
            </span>
            <span className="truncate flex-1">
              <span className="flex items-center gap-1.5">
                <span className="text-[var(--nova-accent-color,#881337)] font-bold text-[12px] group-hover:underline">
                  {t('chat.replyingTo')} {replyingTo.senderId === 'me' ? t('chat.yourself') : profile.name}
                </span>
                <span className="text-[11px] text-[var(--nova-text-muted)]">· {t('chat.jumpToMessage')}</span>
              </span>
              <span className="block text-[var(--nova-text-muted)] truncate text-[12px] mt-0.5 font-normal">
                {previewText}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setReplyingTo(null);
              triggerPinnedToast(t('chat.replyCancelled'));
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-lg bg-[var(--nova-overlay-weak)] px-2 py-1 text-[12px] font-semibold text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
            title={t('common.cancel')}
            aria-label={t('common.cancel')}
          >
            <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
            <span>{t('common.cancel')}</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
