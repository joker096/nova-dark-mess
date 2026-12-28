import React from 'react';
import { ChevronLeft, ChevronRight, Mic, Pin, PinOff, X } from 'lucide-react';
import { ChatMessage } from '../../types/messenger';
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

  return (
<>
    {/* DISMISSIBLE PINNED MESSAGES CAROUSEL */}
    {isPinnedCarouselOpen && (
      <div className="px-3 -mt-1 mb-2 shrink-0 relative z-30 animate-in slide-in-from-top-2 fade-in duration-200">
        <div className="bg-[#151622]/95 backdrop-blur-xl border border-[var(--fixed-white-10)] rounded-2xl p-2.5 shadow-2xl shadow-black/70">
          {/* Header row of carousel */}
          <div className="flex items-center justify-between pb-1.5 border-b border-[var(--fixed-white-5)] px-1">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)]">
                <Pin className="w-3 h-3 fill-current" />
              </div>
              <span className="text-xs font-bold text-[var(--fixed-white-100)] tracking-wide">
                Pinned Messages
              </span>
              {pinnedMessages.length > 0 && (
                <span className="text-[10px] text-[var(--fixed-white-50)] px-1.5 py-0.2 rounded-full bg-[var(--fixed-white-5)] font-mono">
                  {currentPinIndex + 1}/{pinnedMessages.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {pinnedMessages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevPin}
                    aria-label={t('common.previous')}
                    className="h-11 w-11 min-h-11 min-w-11 rounded-full bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-15)] flex items-center justify-center text-[var(--fixed-white-70)] hover:text-[var(--fixed-white-100)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                    title={t('common.previous')}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPin}
                    aria-label={t('common.next')}
                    className="h-11 w-11 min-h-11 min-w-11 rounded-full bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-15)] flex items-center justify-center text-[var(--fixed-white-70)] hover:text-[var(--fixed-white-100)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                    title={t('common.next')}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setIsPinnedCarouselOpen(false)}
                aria-label={t('common.close')}
                className="h-11 w-11 min-h-11 min-w-11 rounded-full bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-15)] flex items-center justify-center text-[var(--fixed-white-70)] hover:text-[var(--fixed-white-100)] transition cursor-pointer ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                title={t('common.close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Current Pinned Message Card */}
          {currentPinnedMsg ? (
            <div className="mt-2 p-2 rounded-xl bg-[#1b1c28]/90 hover:bg-[#202232] border border-[var(--fixed-white-5)] transition group flex items-start justify-between gap-2.5">
              <button
                type="button"
                data-testid="pinned-message-jump"
                onClick={() => handleJumpToMessage(currentPinnedMsg.id)}
                aria-label={`${t('chat.replyingTo')}: ${currentPinnedMsg.text || t('chat.photoAttachment')}`}
                className="min-h-11 min-w-0 flex flex-1 items-start gap-2.5 rounded-lg text-left cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                title={t('chat.replyingTo')}
              >
                {currentPinnedMsg.images && currentPinnedMsg.images.length > 0 ? (
                  <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-[var(--fixed-white-10)]">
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
                  <div className="w-9 h-9 rounded-lg bg-[#252836] border border-[var(--fixed-white-5)] flex items-center justify-center text-xs font-bold text-[var(--fixed-white-80)] shrink-0">
                    {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--nova-accent-color,#881337)]">
                      {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                    </span>
                    <span className="text-[10px] text-[var(--fixed-white-40)]">
                      {currentPinnedMsg.time}
                    </span>
                    {currentPinnedMsg.pinnedNote && (
                      <span className="text-[10px] text-[var(--fixed-white-50)] truncate hidden sm:inline">
                        · {currentPinnedMsg.pinnedNote}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[var(--fixed-white-90)] truncate mt-0.5 font-normal">
                    {currentPinnedMsg.voiceNote
                      ? t('voiceMessage', { duration: currentPinnedMsg.voiceNote.duration })
                      : currentPinnedMsg.text || t('chat.photoAttachment')}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0 self-center">
                <button
                  type="button"
                  data-testid="pinned-message-unpin"
                  onClick={(e) => handleUnpinMessage(currentPinnedMsg.id, e)}
                  aria-label={t('common.unpin')}
                  className="h-11 w-11 min-h-11 min-w-11 flex items-center justify-center rounded-md text-[var(--fixed-white-40)] hover:text-red-400 hover:bg-[var(--fixed-white-5)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                  title={t('common.unpin')}
                >
                  <PinOff className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] text-[var(--nova-accent-color,#881337)] font-medium group-hover:underline flex items-center gap-0.5">
                  Jump
                </span>
              </div>
            </div>
          ) : (
            <div className="py-3 text-center text-xs text-[var(--fixed-white-40)]">
              No pinned messages yet. Long-press any message to pin it.
            </div>
          )}

          {/* Pagination indicator dots */}
          {pinnedMessages.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-2">
              {pinnedMessages.map((_, idx) => (
                <button
                  type="button"
                  key={idx}
                  data-testid={`pinned-message-page-${idx}`}
                  onClick={() => setCurrentPinIndex(idx)}
                  aria-pressed={idx === currentPinIndex}
                  className="h-11 w-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                  title={`Go to pinned message ${idx + 1}`}
                  aria-label={`Go to pinned message ${idx + 1}`}
                >
                  <span
                    aria-hidden="true"
                    className={`transition-all duration-200 ${
                      idx === currentPinIndex
                        ? 'w-4 h-1 rounded-full bg-[var(--nova-accent-color,#881337)]'
                        : 'w-1.5 h-1 rounded-full bg-[var(--fixed-white-20)]'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    )}
</>
  );
};
