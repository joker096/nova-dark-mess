import React from 'react';
import { IconX as X, IconPin as Pin, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import { NovaIconButton, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface PinnedCarouselProps {
  isOpen: boolean;
  onClose: () => void;
  pinnedMessages: ChatMessage[];
  currentPinIndex: number;
  setCurrentPinIndex: React.Dispatch<React.SetStateAction<number>>;
  handleJumpToMessage: (msgId: string) => void;
  handleUnpinMessage: (msgId: string, e: React.MouseEvent) => void;
  profile: { name: string; avatar?: string };
  t: TFunction<'translation', undefined>;
}

export const PinnedCarousel: React.FC<PinnedCarouselProps> = ({
  isOpen,
  onClose,
  pinnedMessages,
  currentPinIndex,
  setCurrentPinIndex,
  handleJumpToMessage,
  handleUnpinMessage,
  profile,
  t,
}) => {
  if (!isOpen || pinnedMessages.length === 0) return null;

  const currentPinnedMsg = pinnedMessages[Math.min(currentPinIndex, pinnedMessages.length - 1)];

  const handlePrevPin = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPinIndex((prev: number) => (prev > 0 ? prev - 1 : pinnedMessages.length - 1));
  };

  const handleNextPin = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPinIndex((prev: number) => (prev < pinnedMessages.length - 1 ? prev + 1 : 0));
  };

  return (
    <div className="px-3 -mt-1 mb-2 shrink-0 relative z-30 animate-in slide-in-from-top-2 fade-in duration-200">
      <div className="bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl p-2.5 shadow-2xl shadow-black/70">
        <div className="flex items-center justify-between pb-1.5 border-b border-[var(--nova-border-subtle)] px-1">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)]">
              <Pin className="w-3 h-3 fill-current" />
            </div>
            <span className="text-xs font-bold text-[var(--nova-text-primary)] tracking-wide">
              {t('chat.pinnedMessages', { defaultValue: 'Pinned Messages' })}
            </span>
            <span className="nova-caption text-[var(--nova-text-muted)] px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)]">
              {currentPinIndex + 1}/{pinnedMessages.length}
            </span>
          </div>

          <div className="flex items-center gap-0.5">
            {pinnedMessages.length > 1 && (
              <>
                <NovaIconButton
                  label={t('common.previous')}
                  icon={<ChevronLeft />}
                  size={32}
                  variant="ghost"
                  onClick={handlePrevPin}
                />
                <NovaIconButton
                  label={t('common.next')}
                  icon={<ChevronRight />}
                  size={32}
                  variant="ghost"
                  onClick={handleNextPin}
                />
              </>
            )}
            <NovaIconButton
              label={t('common.close')}
              icon={<X />}
              size={32}
              variant="ghost"
              onClick={onClose}
            />
          </div>
        </div>

        <div
          onClick={() => handleJumpToMessage(currentPinnedMsg.id)}
          className="mt-2 p-2 rounded-xl bg-[var(--nova-surface-high)]/90 hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] transition cursor-pointer group flex items-start justify-between gap-2.5 active:scale-[0.99]"
          title={t('chat.replyingTo')}
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {currentPinnedMsg.images && currentPinnedMsg.images.length > 0 ? (
              <div className={`${TOUCH_TARGET.base} rounded-lg overflow-hidden shrink-0 border border-[var(--nova-border-subtle)]`}>
                <LazyMedia
                  src={currentPinnedMsg.images[0]}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
            ) : currentPinnedMsg.voiceNote ? (
              <div className={`${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/15 border border-[var(--nova-accent-color,#ff4e18)]/30 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
              </div>
            ) : (
              <div className={`${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-xs font-bold text-[var(--nova-text-secondary)] shrink-0`}>
                {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--nova-accent-color,#ff4e18)]">
                  {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                </span>
                <span className="nova-caption text-[var(--nova-text-muted)]">
                  {currentPinnedMsg.time}
                </span>
                {currentPinnedMsg.pinnedNote && (
                  <span className="nova-caption text-[var(--nova-text-muted)] truncate hidden sm:inline">
                    · {currentPinnedMsg.pinnedNote}
                  </span>
                )}
              </div>

              <p className="text-[0.8125rem] text-[var(--nova-text-primary)] truncate mt-0.5 font-normal">
                {currentPinnedMsg.voiceNote
                  ? t('profile.voiceMessage', { duration: currentPinnedMsg.voiceNote.duration })
                  : currentPinnedMsg.text || t('chat.photoAttachment')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 self-center">
            <button
              onClick={(e) => handleUnpinMessage(currentPinnedMsg.id, e)}
              className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              aria-label={t('common.unpin')}
              title={t('common.unpin')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            </button>
            <span className="nova-caption text-[var(--nova-accent-color,#ff4e18)] font-medium group-hover:underline flex items-center gap-0.5">
              {t('chat.jumpTo', { defaultValue: 'Jump' })}
            </span>
          </div>
        </div>

        {pinnedMessages.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-2">
            {pinnedMessages.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentPinIndex(idx)}
                className={`transition-all duration-200 cursor-pointer ${
                  idx === currentPinIndex
                    ? 'w-4 h-1 rounded-full bg-[var(--nova-accent-color,#ff4e18)]'
                    : 'w-1.5 h-1 rounded-full bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)]'
                }`}
                title={`Go to pinned message ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};