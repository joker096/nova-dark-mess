import React from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Mic, Pin, PinOff, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { ChatMessage } from '../../types/messenger';
import { LazyMedia } from '../LazyMedia';

interface ChatPinnedCarouselProps {
  isPinnedCarouselOpen: boolean;
  setIsPinnedCarouselOpen: React.Dispatch<React.SetStateAction<boolean>>;
  pinnedMessages: ChatMessage[];
  currentPinIndex: number;
  setCurrentPinIndex: React.Dispatch<React.SetStateAction<number>>;
  currentPinnedMsg: ChatMessage | undefined;
  profile: { name: string };
  handlePrevPin: (e: React.MouseEvent) => void;
  handleNextPin: (e: React.MouseEvent) => void;
  handleJumpToMessage: (msgId: string) => void;
  handleUnpinMessage: (msgId: string, e: React.MouseEvent) => void;
}

export const ChatPinnedCarousel: React.FC<ChatPinnedCarouselProps> = ({
  isPinnedCarouselOpen,
  setIsPinnedCarouselOpen,
  pinnedMessages,
  currentPinIndex,
  setCurrentPinIndex,
  currentPinnedMsg,
  profile,
  handlePrevPin,
  handleNextPin,
  handleJumpToMessage,
  handleUnpinMessage,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 460, damping: 36, mass: 0.55 };

  return (
    <>
      <AnimatePresence initial={false}>
        {isPinnedCarouselOpen && (
        <motion.div
          data-testid="pinned-message-carousel"
          data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
          initial={prefersReducedMotion ? false : { opacity: 0, y: -8, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -5, scale: 0.99 }}
          transition={transition}
          className="px-3 -mt-1 mb-2 shrink-0 relative z-30">
          <div className="bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl p-2.5 shadow-2xl shadow-black/70">
            {/* Header row of carousel */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[var(--nova-border-subtle)] px-1">
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)]">
                  <Pin className="w-3 h-3 fill-current" />
                </div>
                <span className="text-xs font-bold text-[var(--nova-text-primary)] tracking-wide">
                  {t('chat.pinnedMessages')}
                </span>
                {pinnedMessages.length > 0 && (
                  <span className="text-[11px] text-[var(--nova-text-muted)] px-1.5 py-0.2 rounded-full bg-[var(--nova-overlay-weak)] font-mono">
                    {currentPinIndex + 1}/{pinnedMessages.length}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {pinnedMessages.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevPin}
                      className="group flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full bg-transparent cursor-pointer sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
                      title={t('common.previous')}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition group-hover:bg-[var(--nova-overlay-medium)] group-hover:text-[var(--nova-text-primary)]"><ChevronLeft className="w-3.5 h-3.5" /></span>
                    </button>
                    <button
                      onClick={handleNextPin}
                      className="group flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full bg-transparent cursor-pointer sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
                      title={t('common.next')}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition group-hover:bg-[var(--nova-overlay-medium)] group-hover:text-[var(--nova-text-primary)]"><ChevronRight className="w-3.5 h-3.5" /></span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => setIsPinnedCarouselOpen(false)}
                  className="group ml-1 flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full bg-transparent cursor-pointer sm:h-8 sm:w-8 sm:min-h-0 sm:min-w-0"
                  title={t('common.close')}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition group-hover:bg-[var(--nova-overlay-medium)] group-hover:text-[var(--nova-text-primary)]"><X className="w-3.5 h-3.5" /></span>
                </button>
              </div>
            </div>

            {/* Current Pinned Message Card */}
            <AnimatePresence initial={false} mode="popLayout">
            {currentPinnedMsg ? (
              <motion.div
                key={currentPinnedMsg.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -3 }}
                transition={transition}
                onClick={() => handleJumpToMessage(currentPinnedMsg.id)}
                data-testid="pinned-message-card"
                className="mt-2 p-2 rounded-xl bg-[var(--nova-surface-high)]/90 hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] transition cursor-pointer group flex items-start justify-between gap-2.5 active:scale-[0.99]"
                title={t('chat.replyingTo')}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {currentPinnedMsg.images && currentPinnedMsg.images.length > 0 ? (
                    <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-[var(--nova-border-subtle)]">
                      <LazyMedia
                        src={currentPinnedMsg.images[0]}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : currentPinnedMsg.voiceNote ? (
                    <div className="w-9 h-9 rounded-lg bg-[var(--nova-accent-color,#881337)]/15 border border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0">
                      <Mic className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-xs font-bold text-[var(--nova-text-secondary)] shrink-0">
                      {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-[var(--nova-accent-color,#881337)]">
                        {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                      </span>
                      <span className="text-[11px] text-[var(--nova-text-muted)]">
                        {currentPinnedMsg.time}
                      </span>
                      {currentPinnedMsg.pinnedNote && (
                        <span className="text-[11px] text-[var(--nova-text-muted)] truncate hidden sm:inline">
                          · {currentPinnedMsg.pinnedNote}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[var(--nova-text-primary)] truncate mt-0.5 font-normal">
                      {currentPinnedMsg.voiceNote
                        ? t('voiceMessage', { duration: currentPinnedMsg.voiceNote.duration })
                        : currentPinnedMsg.text || t('chat.photoAttachment')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-center">
                  <button
                    onClick={(e) => handleUnpinMessage(currentPinnedMsg.id, e)}
                    className="p-1 rounded-md text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                    title={t('common.unpin')}
                  >
                    <PinOff className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] text-[var(--nova-accent-color,#881337)] font-medium group-hover:underline flex items-center gap-0.5">
                    {t('chat.jump')}
                  </span>
                </div>
              </motion.div>
            ) : (
              <div className="py-3 text-center text-xs text-[var(--nova-text-muted)]">
                {t('chat.noPinnedMessages')} {t('chat.noPinnedMessagesHint')}
              </div>
            )}
            </AnimatePresence>

            {/* Pagination indicator dots */}
            {pinnedMessages.length > 1 && (
              <LayoutGroup id="pinned-message-pagination">
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  {pinnedMessages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      data-testid={'pinned-message-page-' + (idx + 1)}
                      onClick={() => setCurrentPinIndex(idx)}
                      className="relative inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] rounded-full"
                      aria-label={t('chat.goToPinnedMessage', { count: idx + 1 })}
                      title={t('chat.goToPinnedMessage', { count: idx + 1 })}
                      aria-current={idx === currentPinIndex ? 'step' : undefined}
                    >
                      {idx === currentPinIndex ? (
                        <motion.span
                          layoutId="pinned-message-active-dot"
                          data-testid="pinned-message-active-indicator"
                          aria-hidden="true"
                          transition={transition}
                          className="block w-4 h-1 rounded-full bg-[var(--nova-accent-color,#881337)]"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="block w-1.5 h-1 rounded-full bg-[var(--nova-overlay-strong)]"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </LayoutGroup>
            )}
          </div>
        </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
