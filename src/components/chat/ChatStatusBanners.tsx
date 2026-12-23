import React from 'react';
import { useReducedMotion } from 'motion/react';
import { ChevronDown, ChevronUp, Clock, Forward, Reply, Search, X } from 'lucide-react';
import { ChatMessage, VoiceNoteData } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';

export interface ScheduledMessageItem {
  id: string;
  text?: string;
  voiceNote?: VoiceNoteData;
  targetTimestamp: number;
  formattedTime: string;
}

interface ChatStatusBannersProps {
  isSearchOpen: boolean;
  searchQuery: string;
  matchingMessages: ChatMessage[];
  activeMatchIndex: number;
  searchFilterMode: 'context' | 'filtered';
  handlePrevMatch: () => void;
  handleNextMatch: () => void;
  isForwardSelecting: boolean;
  forwardSelectedIds: Set<string>;
  handleOpenForwardModal: () => void;
  handleCancelForward: () => void;
  replyingTo: ChatMessage | null;
  setReplyingTo: (message: ChatMessage | null) => void;
  handleJumpToMessage: (msgId: string) => void;
  scheduledMessages: ScheduledMessageItem[];
  setScheduledMessages: React.Dispatch<React.SetStateAction<ScheduledMessageItem[]>>;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  triggerPinnedToast: (message: string) => void;
  profile: { name: string };
}

export const ChatStatusBanners: React.FC<ChatStatusBannersProps> = ({
  isSearchOpen,
  searchQuery,
  matchingMessages,
  activeMatchIndex,
  searchFilterMode,
  handlePrevMatch,
  handleNextMatch,
  isForwardSelecting,
  forwardSelectedIds,
  handleOpenForwardModal,
  handleCancelForward,
  replyingTo,
  setReplyingTo,
  handleJumpToMessage,
  scheduledMessages,
  setScheduledMessages,
  setMessages,
  triggerPinnedToast,
  profile,
}) => {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();

  return (
<>
    {/* FLOATING IN-CHAT SEARCH MATCH NAVIGATOR */}
    {isSearchOpen && searchQuery.trim() && matchingMessages.length > 0 && (
      <div className={`mx-4 mb-2 z-20 flex items-center justify-between bg-[var(--nova-surface)]/95 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} border border-[var(--nova-accent-color,#881337)]/40 rounded-2xl px-3.5 py-2 shadow-2xl shadow-black/80 ${reduceMotion ? '' : 'animate-in fade-in slide-in-from-bottom-2'} shrink-0`}>
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0">
            <Search className="w-3.5 h-3.5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
              {t('chat.searchWordLabel')} <span className="text-[var(--nova-accent-color,#881337)]">&quot;{searchQuery}&quot;</span>
            </span>
            <span className="text-[10px] text-[var(--nova-text-muted)]">
              {t('chat.searchMatchCount', { current: activeMatchIndex + 1, count: matchingMessages.length })} •{' '}
              {t(searchFilterMode === 'filtered' ? 'chat.searchFilteredView' : 'chat.searchConversationStream')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrevMatch}
            className={`px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 text-xs font-medium cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'}`}
            title={t('common.previous')}
            aria-label={t('common.previous')}
          >
            <ChevronUp className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
          </button>
          <button
            type="button"
            onClick={handleNextMatch}
            className={`px-2 py-1 rounded-lg bg-[var(--nova-accent-color,#881337)]/20 hover:bg-[var(--nova-accent-color,#881337)]/30 border border-[var(--nova-accent-color,#881337)]/40 text-[var(--nova-accent-color,#881337)] flex items-center gap-1 text-xs font-medium cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'}`}
            title={t('common.next')}
            aria-label={t('common.next')}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )}

    {/* FORWARD SELECTION TOOLBAR */}
    {isForwardSelecting && (
      <div className={`px-4 py-2.5 bg-[var(--nova-surface)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between z-20 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} shadow-lg ${reduceMotion ? '' : 'animate-in slide-in-from-bottom-2 duration-150'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0 border border-[var(--nova-accent-color,#881337)]/30">
            <Forward className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[var(--nova-text-primary)]">
              {t(forwardSelectedIds.size === 1 ? 'chat.oneMessageSelected' : 'chat.manyMessagesSelected', { count: forwardSelectedIds.size })}
            </span>
            <p className="text-[10px] text-[var(--nova-text-muted)]">{t('chat.tapMessagesToSelect')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenForwardModal}
            className={`px-3 py-1.5 rounded-full bg-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-accent-color,#9f1239)] text-[var(--nova-text-primary)] text-xs font-semibold cursor-pointer shadow-md shadow-[var(--nova-accent-color,#881337)]/30 flex items-center gap-1.5 ${reduceMotion ? '' : 'transition active:scale-95'}`}
          >
            <Forward className="w-3.5 h-3.5" />
            <span>{t('common.forward')}</span>
          </button>
          <button
            type="button"
            onClick={handleCancelForward}
            className={`px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'}`}
            title={t('common.cancel')}
            aria-label={t('common.cancel')}
          >
            <X className="w-3.5 h-3.5 text-[var(--nova-text-muted)]" />
          </button>
        </div>
      </div>
    )}

    {/* Reply Preview Banner */}
    {replyingTo && (
      <div className={`px-4 py-2 bg-[var(--nova-surface)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between text-xs z-20 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} shadow-lg ${reduceMotion ? '' : 'animate-in slide-in-from-bottom-2 duration-150'}`}>
        <div
          onClick={() => handleJumpToMessage(replyingTo.id)}
          className="flex items-center gap-2.5 truncate cursor-pointer group flex-1 mr-2"
          title={t('chat.replyingTo')}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleJumpToMessage(replyingTo.id);
            }
          }}
        >
          <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#881337)]/20 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0 border border-[var(--nova-accent-color,#881337)]/30">
            <Reply className="w-3.5 h-3.5" />
          </div>
          <div className="truncate flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[var(--nova-accent-color,#881337)] font-bold text-[11px] group-hover:underline">
                {t('chat.replyingToName', { name: replyingTo.senderId === 'me' ? t('chat.yourself') : profile.name })}
              </span>
              <span className="text-[10px] text-[var(--nova-text-muted)]">· {t('chat.jumpToMessage')}</span>
            </div>
            <p className="text-[var(--nova-text-muted)] truncate text-[11px] mt-0.5 font-normal">
              {replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') + ' (' + replyingTo.voiceNote.duration + ')' : t('chat.photoAttachment'))}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setReplyingTo(null);
            triggerPinnedToast(t('chat.replyCancelled'));
          }}
          className={`px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 text-[11px] font-semibold cursor-pointer shrink-0 ${reduceMotion ? '' : 'transition active:scale-95'}`}
          title={t('common.cancel')}
          aria-label={t('common.cancel')}
        >
          <X className="w-3.5 h-3.5 text-[var(--nova-text-muted)]" />
        </button>
      </div>
    )}

    {/* SCHEDULED MESSAGES QUEUE BANNER */}
    {scheduledMessages.length > 0 && (
      <div className={`px-4 py-1.5 bg-[var(--nova-surface)]/95 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} border-t border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-between text-xs z-20 ${reduceMotion ? '' : 'animate-in fade-in slide-in-from-bottom-1'}`}>
        <div className="flex items-center gap-2 truncate">
          <Clock className={`w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)] shrink-0 ${reduceMotion ? '' : 'animate-pulse'}`} />
          <span className="text-[var(--nova-text-secondary)] truncate text-[11px]">
            {t(scheduledMessages.length === 1 ? 'chat.oneMessageScheduled' : 'chat.manyMessagesScheduled', { count: scheduledMessages.length })} ({scheduledMessages[0].formattedTime})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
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
            className="text-[10px] text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer"
          >
            {t('chat.sendNow')}
          </button>
          <button
            type="button"
            onClick={() => {
              setScheduledMessages([]);
              triggerPinnedToast(t('chat.scheduledMessagesCancelled'));
            }}
            className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] p-0.5 cursor-pointer text-xs"
            title={t('chat.scheduledMessagesCancelled')}
            aria-label={t('chat.scheduledMessagesCancelled')}
          >
            ✕
          </button>
        </div>
      </div>
    )}
</>
  );
};
