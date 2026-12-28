import React from 'react';
import { ChevronLeft, ChevronRight, Mic, Pin, PinOff, X } from 'lucide-react';
import type { ChatMessage } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';
import { LazyMedia } from '../LazyMedia';

interface PinnedMessagesCarouselProps {
  isPinnedCarouselOpen: boolean;
  pinnedMessages: ChatMessage[];
  currentPinIndex: number;
  setCurrentPinIndex: (index: number) => void;
  setIsPinnedCarouselOpen: (open: boolean) => void;
  handlePrevPin: (e: React.MouseEvent) => void;
  handleNextPin: (e: React.MouseEvent) => void;
  handleUnpinMessage: (msgId: string, e: React.MouseEvent) => void;
  handleJumpToMessage: (msgId: string) => void;
  profile: { name: string };
}

export const PinnedMessagesCarousel: React.FC<PinnedMessagesCarouselProps> = ({
  isPinnedCarouselOpen,
  pinnedMessages,
  currentPinIndex,
  setCurrentPinIndex,
  setIsPinnedCarouselOpen,
  handlePrevPin,
  handleNextPin,
  handleUnpinMessage,
  handleJumpToMessage,
  profile,
}) => {
  const { t } = useLanguage();

  const currentPinnedMsg =
    pinnedMessages.length > 0
      ? pinnedMessages[Math.min(currentPinIndex, pinnedMessages.length - 1)]
      : null;

  if (!isPinnedCarouselOpen) return null;

  return (
    <div className="px-3 -mt-1 mb-2 shrink-0 relative z-30 animate-in slide-in-from-top-2 fade-in duration-200 motion-reduce:animate-none">
      <section
        role="region"
        aria-label={t('chat.pinnedMessages')}
        className="bg-[var(--nova-surface-raised)]/96 backdrop-blur-[2px] border border-[var(--nova-border-subtle)] rounded-[14px] p-2.5 shadow-lg shadow-black/20"
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--nova-border-subtle)] px-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color,#881337)]/15 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0">
              <Pin className="w-3.5 h-3.5 fill-current" />
            </div>
            <h3 className="min-w-0 truncate text-xs font-bold text-[var(--nova-text-primary)] tracking-wide">
              {t('chat.pinnedMessages')}
            </h3>
            {pinnedMessages.length > 0 && (
              <span
                aria-label={`${currentPinIndex + 1} / ${pinnedMessages.length}`}
                className="shrink-0 text-[10px] text-[var(--nova-text-muted)] px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] font-mono"
              >
                {currentPinIndex + 1}/{pinnedMessages.length}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {pinnedMessages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevPin}
                  aria-label={t('common.previous')}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextPin}
                  aria-label={t('common.next')}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setIsPinnedCarouselOpen(false)}
              aria-label={t('common.close')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {currentPinnedMsg ? (
          <div className="mt-2 flex min-w-0 items-stretch gap-2">
            <button
              type="button"
              onClick={() => handleJumpToMessage(currentPinnedMsg.id)}
              aria-label={t('chat.jumpToMessage')}
              title={t('chat.jumpToMessage')}
              className="group mt-0.5 flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2.5 rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] p-2 text-left transition-colors hover:bg-[var(--nova-overlay-medium)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
            >
              <span className="flex min-w-0 flex-1 items-center gap-2.5">
                {currentPinnedMsg.images && currentPinnedMsg.images.length > 0 ? (
                  <span className="w-9 h-9 rounded-[8px] overflow-hidden shrink-0 border border-[var(--nova-border-subtle)]">
                    <LazyMedia
                      src={currentPinnedMsg.images[0]}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </span>
                ) : currentPinnedMsg.voiceNote ? (
                  <span className="w-9 h-9 rounded-[8px] bg-[var(--nova-accent-color,#881337)]/15 border border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0">
                    <Mic className="w-4 h-4" />
                  </span>
                ) : (
                  <span className="w-9 h-9 rounded-[8px] bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-xs font-bold text-[var(--nova-text-secondary)] shrink-0">
                    {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                  </span>
                )}

                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-[11px] font-semibold text-[var(--nova-accent-color,#881337)]">
                      {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-[var(--nova-text-muted)]">
                      {currentPinnedMsg.time}
                    </span>
                    {currentPinnedMsg.pinnedNote && (
                      <span className="hidden truncate text-[10px] text-[var(--nova-text-muted)] sm:inline">
                        · {currentPinnedMsg.pinnedNote}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-normal text-[var(--nova-text-primary)]">
                    {currentPinnedMsg.voiceNote
                      ? t('voiceMessage', { duration: currentPinnedMsg.voiceNote.duration })
                      : currentPinnedMsg.text || t('chat.photoAttachment')}
                  </span>
                </span>
              </span>
              <span className="shrink-0 text-[10px] font-medium text-[var(--nova-accent-color,#881337)] group-hover:underline">
                {t('chat.jump')}
              </span>
            </button>

            <button
              type="button"
              onClick={(event) => handleUnpinMessage(currentPinnedMsg.id, event)}
              aria-label={t('common.unpin')}
              title={t('common.unpin')}
              className="inline-flex min-h-11 min-w-11 shrink-0 self-center items-center justify-center rounded-[8px] text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-weak)] transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
            >
              <PinOff className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="py-3 text-center">
            <p className="text-xs font-medium text-[var(--nova-text-secondary)]">
              {t('chat.noPinnedMessages')}
            </p>
            <p className="mt-1 text-[11px] text-[var(--nova-text-muted)]">
              {t('chat.noPinnedMessagesHint')}
            </p>
          </div>
        )}

        {pinnedMessages.length > 1 && (
          <div className="mt-1 flex items-center justify-center gap-1">
            {pinnedMessages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentPinIndex(idx)}
                aria-current={idx === currentPinIndex ? 'true' : undefined}
                aria-label={t('chat.goToPinnedMessage', { count: idx + 1 })}
                title={t('chat.goToPinnedMessage', { count: idx + 1 })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
              >
                <span
                  aria-hidden="true"
                  className={`block rounded-full transition-all duration-200 motion-reduce:transition-none ${
                    idx === currentPinIndex
                      ? 'h-1 w-4 bg-[var(--nova-accent-color,#881337)]'
                      : 'h-1 w-1.5 bg-[var(--nova-text-muted)] hover:bg-[var(--nova-text-secondary)]'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
