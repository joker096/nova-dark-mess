import React from 'react';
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

  return (
<>
    {/* FLOATING IN-CHAT SEARCH MATCH NAVIGATOR */}
    {isSearchOpen && searchQuery.trim() && matchingMessages.length > 0 && (
      <div data-testid="chat-search-match-banner"
        className="mx-4 mb-2 z-20 flex items-center justify-between bg-[var(--nova-surface)]/95 backdrop-blur-[2px] border border-[var(--nova-accent-color,#881337)]/40 rounded-[14px] px-3.5 py-2 shadow-2xl shadow-black/80 animate-in fade-in slide-in-from-bottom-2 shrink-0 motion-reduce:animate-none">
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
            className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer active:scale-[0.98]"
            title={t('common.previous')}
            aria-label={t('common.previous')}
          >
            <ChevronUp className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
          </button>
          <button
            type="button"
            onClick={handleNextMatch}
            className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[var(--nova-accent-color,#881337)]/20 hover:bg-[var(--nova-accent-color,#881337)]/30 border border-[var(--nova-accent-color,#881337)]/40 text-[var(--nova-accent-color,#881337)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer active:scale-[0.98]"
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
      <div data-testid="chat-forward-selection-banner"
        className="px-4 py-2.5 bg-[var(--nova-surface)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between z-20 backdrop-blur-[2px] shadow-lg animate-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none">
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
            className="min-h-11 px-3 rounded-[10px] bg-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-accent-color,#9f1239)] text-[var(--nova-text-primary)] text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-md shadow-[var(--nova-accent-color,#881337)]/30 active:scale-[0.98] flex items-center gap-1.5"
          >
            <Forward className="w-3.5 h-3.5" />
            <span>{t('common.forward')}</span>
          </button>
          <button
            type="button"
            onClick={handleCancelForward}
            className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer active:scale-[0.98]"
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
      <div data-testid="chat-reply-preview-banner"
        className="px-4 py-2 bg-[var(--nova-surface)]/95 border-t border-b border-[var(--nova-accent-color,#881337)]/40 flex items-center justify-between text-xs z-20 backdrop-blur-[2px] shadow-lg animate-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none">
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
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer active:scale-[0.98]"
          title={t('common.cancel')}
          aria-label={t('common.cancel')}
        >
          <X className="w-3.5 h-3.5 text-[var(--nova-text-muted)]" />
        </button>
      </div>
    )}

    {/* SCHEDULED MESSAGES QUEUE BANNER */}
    {scheduledMessages.length > 0 && (
      <div data-testid="chat-scheduled-messages-banner"
        className="px-4 py-1.5 bg-[var(--nova-surface)]/95 backdrop-blur-[2px] border-t border-[var(--nova-accent-color,#881337)]/30 flex items-center justify-between text-xs z-20 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
        <div className="flex items-center gap-2 truncate">
          <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)] shrink-0 animate-pulse" />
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
            className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer text-xs"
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
