import React from 'react';
import { IconMessageForward as Forward, IconMessageReply as Reply, IconHeart as Heart, IconFileText as FileText, IconDownload as Download } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface IncomingMessageBubbleProps {
  msg: ChatMessage;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend: (msgId: string) => void;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: (msgId: string | null) => void;
  isSearchOpen: boolean;
  searchQuery: string;
  isCurrentSearchMatch: boolean;
  translationResult: { msgId: string; translatedText: string } | null;
  setTranslationResult: (result: { msgId: string; translatedText: string } | null) => void;
  dismissedPhishingWarnings: Set<string>;
  setDismissedPhishingWarnings: React.Dispatch<React.SetStateAction<Set<string>>>;
  analyzeMessageForPhishing: (text: string, chatId: string, isVerified: boolean) => any;
  isContactVerified: boolean;
  chatItem: { id: string } | undefined;
  triggerPinnedToast: (text: string) => void;
  t: TFunction<'translation', undefined>;
  theme: any;
  bubbleRadius: string;
  highlightMatchedText: (text: string, query: string, isMatch: boolean) => React.ReactNode;
  renderMarkdown: (props: { text: string }) => React.ReactNode;
  renderMessageMedia: (msg: ChatMessage) => React.ReactNode;
  extractUrls: (text: string) => string[];
  LinkPreview: React.FC<{ url: string }>;
  PhishingWarning: React.FC<{ analysis: any; onDismiss: () => void; className?: string }>;
}

export const IncomingMessageBubble: React.FC<IncomingMessageBubbleProps> = ({
  msg,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  activeReactionMsgId,
  setActiveReactionMsgId,
  isSearchOpen,
  searchQuery,
  isCurrentSearchMatch,
  translationResult,
  setTranslationResult,
  dismissedPhishingWarnings,
  setDismissedPhishingWarnings,
  analyzeMessageForPhishing,
  isContactVerified,
  chatItem,
  triggerPinnedToast,
  t,
  theme,
  bubbleRadius,
  highlightMatchedText,
  renderMarkdown,
  renderMessageMedia,
  extractUrls,
  LinkPreview,
  PhishingWarning,
}) => {
  return (
    <div className={`bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] ${bubbleRadius} p-3.5 max-w-full sm:max-w-lg shadow-md shadow-black/40 text-[0.9375rem] leading-relaxed`}>
      {msg.forwardedFrom && (
        <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color,#ff4e18)]/70 nova-caption text-[var(--nova-text-muted)]">
          <Forward className="w-2.5 h-2.5 text-[var(--nova-accent-color,#ff4e18)]/70" />
          <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
        </div>
      )}
      {msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onJumpToMessage(msg.replyTo!.id); }}
          className="mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color,#ff4e18)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)]"
          title={t('chat.replyingTo')}
        >
          <div className="font-bold text-[0.75rem] text-[var(--nova-accent-color,#ff4e18)] flex items-center gap-1">
            <Reply className="w-2.5 h-2.5" />
            <span>{msg.replyTo.senderName}</span>
          </div>
          <p className="text-[0.8125rem] truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
            {msg.replyTo.text}
          </p>
        </div>
      )}
      {renderMessageMedia(msg)}

      {msg.document && (
        <div className="mb-2 flex items-center gap-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] p-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--nova-overlay-medium)]">
            <FileText className="h-5 w-5 text-[var(--nova-accent-color,#ff4e18)]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--nova-text-primary)]">{msg.document.name}</p>
            <p className="mt-0.5 nova-caption text-[var(--nova-text-muted)]">{msg.document.size}</p>
          </div>
          <button
            type="button"
            onClick={() => { /* handleDownloadDocument */ }}
            className="rounded-md p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] active:scale-95 cursor-pointer"
            title={t('a11y.downloadDocument')}
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {msg.text && (
        <div className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_h1]:text-[1.0625rem] [&_h1]:leading-snug [&_h2]:text-[1rem] [&_h2]:leading-snug [&_h3]:text-[0.9375rem] [&_h3]:leading-snug">
          {isSearchOpen && searchQuery.trim().length > 0
            ? highlightMatchedText(msg.text, searchQuery, isCurrentSearchMatch)
            : renderMarkdown({ text: msg.text })}
          {msg.editedAt && (
            <span className="ml-1.5 nova-caption italic text-[var(--nova-text-muted)]">{t('chat.edited')}</span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-1 nova-caption text-[var(--nova-text-muted)] mt-1.5 font-medium select-none">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onReplyMessage(msg); }}
            className="min-h-6 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text)] flex items-center gap-1 py-0.5 px-1.5 rounded-md hover:bg-[var(--nova-overlay-weak)] cursor-pointer transition active:scale-90"
            title={t('chat.replyToMessage')}
          >
            <Reply className="w-3 h-3" />
            <span className="nova-caption font-semibold">{t('common.reply')}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(e) => { e.stopPropagation(); setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id); }}
            className="min-w-6 min-h-6 text-[var(--nova-text-muted)] hover:text-rose-400 p-1 rounded-md hover:bg-[var(--nova-overlay-weak)] transition active:scale-90 cursor-pointer"
            title={t('a11y.addReaction')}
          >
            <Heart className="w-3 h-3" />
          </button>
        </div>
        <span>{msg.time}</span>
      </div>
    </div>
  );
};