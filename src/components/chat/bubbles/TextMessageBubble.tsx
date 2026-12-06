import React from 'react';
import { IconMessageForward as Forward, IconMessageReply as Reply, IconCheck as Check, IconPencil as Pencil, IconLanguage as Language, IconX as X, IconFileText as FileText, IconDownload as Download } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface TextMessageBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend: (msgId: string) => void;
  onStartEdit: (msg: ChatMessage) => void;
  onAddReaction: (msgId: string, emoji: string) => void;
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

export const TextMessageBubble: React.FC<TextMessageBubbleProps> = ({
  msg,
  isMe,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  onStartEdit,
  onAddReaction,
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
    <div className={`bg-gradient-to-r ${theme.grad} ${theme.text} ${bubbleRadius} px-4 py-2.5 max-w-[82%] sm:max-w-lg shadow-lg ${theme.shadow} text-[0.9375rem] leading-relaxed`}>
      {msg.forwardedFrom && (
        <div className={`mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] nova-caption ${theme.textMuted}`}>
          <Forward className="w-2.5 h-2.5" />
          <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
        </div>
      )}
      {msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onJumpToMessage(msg.replyTo!.id); }}
          className="mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/35"
          title={t('chat.replyingTo')}
        >
          <div className={`font-bold text-[0.75rem] ${theme.text} flex items-center gap-1`}>
            <Reply className="w-2.5 h-2.5" />
            <span>{msg.replyTo.senderName}</span>
          </div>
          <p className={`text-[0.8125rem] truncate ${theme.textMuted} mt-0.5 font-normal`}>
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
        <div
          className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_h1]:text-[1.0625rem] [&_h1]:leading-snug [&_h2]:text-[1rem] [&_h2]:leading-snug [&_h3]:text-[0.9375rem] [&_h3]:leading-snug select-text"
          onContextMenu={(e) => {
            const selection = window.getSelection();
            if (selection && selection.toString().trim()) {
              e.preventDefault();
              const range = selection.getRangeAt(0);
              const rect = range.getBoundingClientRect();
              // Text selection handled by parent
            }
          }}
        >
          {isSearchOpen && searchQuery.trim().length > 0
            ? highlightMatchedText(msg.text ?? '', searchQuery, isCurrentSearchMatch)
            : renderMarkdown({ text: msg.text ?? '' })}
          {msg.editedAt && (
            <span className={`ml-1.5 nova-caption italic ${theme.textMuted}`}>
              {t('chat.edited')}
            </span>
          )}

          {translationResult?.msgId === msg.id && translationResult.translatedText && (
            <div className="mt-2 p-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)]/10 border border-[var(--nova-accent-color,#ff4e18)]/30 animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center gap-1.5 mb-1">
                <svg className="w-3 h-3 text-[var(--nova-accent-color,#ff4e18)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <span className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)]">
                  {t('chat.translation', 'Translation')}
                </span>
                <button
                  type="button"
                  onClick={() => setTranslationResult(null)}
                  className={`ml-auto p-0.5 ${theme.textMuted} ${theme.textHover} rounded transition cursor-pointer`}
                  title={t('common.dismiss', 'Dismiss')}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs text-[var(--nova-text-primary)]">{translationResult.translatedText}</p>
            </div>
          )}

          {msg.text && (() => {
            const urls = extractUrls(msg.text);
            if (urls.length > 0) {
              return (
                <div className="mt-2 flex flex-col gap-1.5" role="list" aria-label={t('a11y.linkPreviews')}>
                  {urls.slice(0, 3).map((url) => (
                    <LinkPreview key={url} url={url} />
                  ))}
                </div>
              );
            }
            return null;
          })()}

          {!isMe && msg.text && !msg.system && !dismissedPhishingWarnings.has(msg.id) && (() => {
            const analysis = analyzeMessageForPhishing(msg.text, chatItem?.id || '', isContactVerified);
            if (analysis.isSuspicious) {
              return (
                <PhishingWarning
                  key={`phish-${msg.id}`}
                  analysis={analysis}
                  onDismiss={() => setDismissedPhishingWarnings(prev => new Set(prev).add(msg.id))}
                  className="mt-2 mx-1"
                />
              );
            }
            return null;
          })()}
        </div>
      )}
      <div className={`flex items-center justify-between gap-2 nova-caption ${theme.textMuted} mt-1.5 font-medium select-none`}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onReplyMessage(msg); }}
            className={`min-h-7 ${theme.textMuted} ${theme.textHover} flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/20 cursor-pointer transition active:scale-90`}
            title={t('common.reply')}
          >
            <Reply className="w-2.5 h-2.5" />
            <span className="nova-caption">{t('common.reply')}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onStartEdit(msg); }}
            className={`min-h-7 ${theme.textMuted} ${theme.textHover} flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/20 cursor-pointer transition active:scale-90`}
            title={t('chat.messageActions.edit')}
          >
            <Pencil className="w-2.5 h-2.5" />
            <span className="nova-caption">{t('chat.messageActions.edit')}</span>
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`nova-caption ${theme.textMuted}`}>{msg.time}</span>
          {renderMessageStatus(msg)}
        </div>
      </div>
    </div>
  );
};

const renderMessageStatus = (msg: ChatMessage) => {
  if (msg.senderId !== 'me') return null;
  if (msg.isRead) {
    return (
      <svg className="w-3.5 h-3.5 inline text-sky-400 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.82 8.18l-4.6 4.6a.5.5 0 01-.7 0l-2.3-2.3a.5.5 0 01.7-.7L12 10.29l4.12-4.12a.5.5 0 01.7.7z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.18 15.82l4.6-4.6a.5.5 0 01.7 0l2.3 2.3a.5.5 0 01-.7.7L12 13.71l-4.12 4.12a.5.5 0 01-.7-.7z" />
      </svg>
    );
  }
  return (
    <svg className="w-3.5 h-3.5 inline stroke-[2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.82 8.18l-4.6 4.6a.5.5 0 01-.7 0l-2.3-2.3a.5.5 0 01.7-.7L12 10.29l4.12-4.12a.5.5 0 01.7.7z" />
    </svg>
  );
};