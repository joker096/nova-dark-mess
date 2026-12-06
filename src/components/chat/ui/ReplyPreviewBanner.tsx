import React from 'react';
import { IconX as X, IconMessageReply as Reply } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { LazyMedia } from '../../LazyMedia';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface ReplyPreviewBannerProps {
  replyingTo: ChatMessage | null;
  onClose: () => void;
  onJumpToMessage: (msgId: string) => void;
  profile: { name: string; avatar?: string };
  t: TFunction<'translation', undefined>;
}

export const ReplyPreviewBanner: React.FC<ReplyPreviewBannerProps> = ({
  replyingTo,
  onClose,
  onJumpToMessage,
  profile,
  t,
}) => {
  if (!replyingTo) return null;

  const preview = replyingTo.text || (replyingTo.voiceNote ? t('profile.voiceMessage', { duration: replyingTo.voiceNote.duration }) : t('chat.photoAttachment'));

  return (
    <div className="px-4 py-2 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-between text-xs z-20 backdrop-blur-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
      <div
        onClick={() => onJumpToMessage(replyingTo.id)}
        className="flex items-center gap-2.5 truncate cursor-pointer group flex-1 mr-2"
        title={t('chat.replyingTo')}
      >
        <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0 border border-[var(--nova-accent-color,#ff4e18)]/30">
          <Reply className="w-3.5 h-3.5" />
        </div>
        <div className="truncate flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[var(--nova-accent-color,#ff4e18)] font-bold nova-caption group-hover:underline">
              {t('chat.replyingTo')} {replyingTo.senderId === 'me' ? t('chat.yourself') : profile.name}
            </span>
            <span className="nova-caption text-[var(--nova-text-muted)]">· {t('chat.clickToJump')}</span>
          </div>
          <p className="text-[var(--nova-text-muted)] truncate nova-caption mt-0.5 font-normal">
            {preview}
          </p>
        </div>
      </div>
      <button
        onClick={onClose}
        className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition flex items-center gap-1 nova-caption font-semibold cursor-pointer shrink-0 active:scale-95"
        title={t('common.cancel')}
      >
        <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
        <span>{t('common.cancel')}</span>
      </button>
    </div>
  );
};