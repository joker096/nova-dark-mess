import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  FileText,
  Forward,
  Heart,
  Languages,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  Reply,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar, NovaIconButton, NovaMenu, NovaTooltip } from '../../lib/ui';
import { useLanguage } from '../../context/LanguageContext';
import { renderMarkdown } from '../../lib/markdown';
import type { AccountProfile } from '../../lib/account/account';
import type { ChatMessage, DocumentAttachment } from '../../types/messenger';
import { AudioWaveformPlayer } from '../AudioWaveformPlayer';
import { LinkPreview, extractLinkPreviewUrls } from '../LinkPreview';
import { VirtualizedList } from '../VirtualizedList';
import { MessageInlineKeyboard } from '../MessageInlineKeyboard';
import { ChatMessageStateRow } from './ChatMessageStateRow';
import { ChatTimelineDivider } from './ChatTimelineDivider';
import { LocationBubble } from './LocationBubble';
import { MessageEditForm } from './MessageEditForm';
import { MessageMedia } from './MessageMedia';
import { MessageReactionActions } from './MessageReactionActions';
import { MessageReplyPreview } from './MessageReplyPreview';
import { MessageStatus } from './MessageStatus';
import { ChatTypingIndicator } from './ChatTypingIndicator';
import { MessageTextHighlight } from './MessageTextHighlight';
import { PollBubble } from './PollBubble';
import { StickerMedia } from './StickerMedia';
import { REACTION_EMOJI_OPTIONS } from './constants';
import type { ChatRenderItem } from './types';

interface ChatMessageListProps {
  account: AccountProfile;
  profile: { name: string; avatar: string };
  messages: ChatMessage[];
  renderedMessages: ChatRenderItem[];
  messagesListWrapperRef: React.RefObject<HTMLDivElement | null>;
  messagesScrollRef: React.RefObject<HTMLDivElement | null>;
  messagesViewportHeight: number;
  setShowScrollToBottom: React.Dispatch<React.SetStateAction<boolean>>;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: React.Dispatch<React.SetStateAction<string | null>>;
  highlightedMsgId: string | null;
  isSearchOpen: boolean;
  searchQuery: string;
  matchingMessages: ChatMessage[];
  activeMatchIndex: number;
  matchingMessageIds: Set<string>;
  swipingMsgId: string | null;
  swipeOffset: number;
  deletingMsgId: string | null;
  isDraggingRef: React.RefObject<boolean>;
  pickerPosition: { top?: number; bottom?: number; left: number } | null;
  pickerTriggerRef: React.RefObject<HTMLButtonElement | null>;
  onOpenReactionMenu: (messageId: string, x: number, y: number) => void;
  copiedMsgId: string | null;
  translatingMsgId: string | null;
  translationResult: { msgId: string; translatedText: string } | null;
  setTranslationResult: React.Dispatch<
    React.SetStateAction<{ msgId: string; translatedText: string } | null>
  >;
  editingMsgId: string | null;
  editingText: string;
  setEditingText: React.Dispatch<React.SetStateAction<string>>;
  isForwardSelecting: boolean;
  forwardSelectedIds: Set<string>;
  stickerPx: number;
  isTyping: boolean;
  typingActivity: 'typing' | 'recording';
  handlePointerDown: (e: React.PointerEvent, msgId: string) => void;
  handlePointerMove: (e: React.PointerEvent, msg: ChatMessage) => void;
  handlePointerUp: (e: React.PointerEvent, msg: ChatMessage) => void;
  handlePointerCancel: () => void;
  handleSelectReaction: (msgId: string, emoji: string) => void;
  handleReplyMessage: (msg: ChatMessage) => void;
  handleTogglePinMessage: (msgId: string) => void;
  handlePinMessage: (msgId: string) => void;
  handleCopyMessage: (msg: ChatMessage) => void;
  handleTranslateMessage: (msg: ChatMessage) => void;
  handleStartForward: (msgId: string) => void;
  handleStartEdit: (msg: ChatMessage) => void;
  handleDeleteMessage: (msgId: string, forEveryone?: boolean) => void;
  handleJumpToMessage: (msgId: string) => void;
  handleVotePoll: (pollId: string, optionId: string) => void;
  handleRetractVote: (pollId: string) => void;
  handleDownloadDocument: (attachment: DocumentAttachment) => void;
  handleBotCallback: (botId: string, messageId: string, callbackData: string) => void;
  handleOpenWebApp: (botId: string, webAppUrl: string) => Promise<void>;
  handleRetrySend: (messageId: string) => void;
  handleSaveEdit: () => void;
  handleCancelEdit: () => void;
  setActiveThreadRootId: (id: string | null) => void;
  setMediaLightbox: React.Dispatch<React.SetStateAction<{ urls: string[]; index: number } | null>>;
  setTextSelection: React.Dispatch<
    React.SetStateAction<{
      messageId: string;
      text: string;
      position: { x: number; y: number };
    } | null>
  >;
  triggerPinnedToast: (text: string) => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  account,
  profile,
  messages,
  renderedMessages,
  messagesListWrapperRef,
  messagesScrollRef,
  messagesViewportHeight,
  setShowScrollToBottom,
  activeReactionMsgId,
  setActiveReactionMsgId,
  highlightedMsgId,
  isSearchOpen,
  searchQuery,
  matchingMessages,
  activeMatchIndex,
  matchingMessageIds,
  swipingMsgId,
  swipeOffset,
  deletingMsgId,
  isDraggingRef,
  pickerPosition,
  pickerTriggerRef,
  onOpenReactionMenu,
  copiedMsgId,
  translatingMsgId,
  translationResult,
  setTranslationResult,
  editingMsgId,
  editingText,
  setEditingText,
  isForwardSelecting,
  forwardSelectedIds,
  stickerPx,
  isTyping,
  typingActivity,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handlePointerCancel,
  handleSelectReaction,
  handleReplyMessage,
  handleTogglePinMessage,
  handlePinMessage,
  handleCopyMessage,
  handleTranslateMessage,
  handleStartForward,
  handleStartEdit,
  handleDeleteMessage,
  handleJumpToMessage,
  handleVotePoll,
  handleRetractVote,
  handleDownloadDocument,
  handleBotCallback,
  handleOpenWebApp,
  handleRetrySend,
  handleSaveEdit,
  handleCancelEdit,
  setActiveThreadRootId,
  setMediaLightbox,
  setTextSelection,
  triggerPinnedToast,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const reactionTriggerRefs = React.useRef(new Map<string, HTMLButtonElement>());
  const previousReactionMessageIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const previousMessageId = previousReactionMessageIdRef.current;
    if (previousMessageId && !activeReactionMsgId) {
      reactionTriggerRefs.current.get(previousMessageId)?.focus({ preventScroll: true });
    }
    previousReactionMessageIdRef.current = activeReactionMsgId;
  }, [activeReactionMsgId]);
  const swipeSettleTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 560, damping: 44, mass: 0.48 };

  return (
    <>
      {/* Messages Scroll Area (virtualized) */}
      <div ref={messagesListWrapperRef} className="flex-1 flex flex-col min-h-0 relative z-10">
        {messages.length === 0 ? (
          <div
            data-testid="chat-empty-state"
            className="flex flex-1 flex-col items-center justify-center gap-3 px-8 py-10 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl border border-[var(--nova-accent-color,#881337)]/20 bg-[var(--nova-accent-color,#881337)]/10 shadow-sm">
              <MessageCircle className="h-7 w-7 text-[var(--nova-accent-color,#881337)]" />
            </div>
            <div className="max-w-[260px] space-y-1.5">
              <h2 className="text-sm font-semibold text-[var(--nova-text-primary)]">{t('chat.noMessages')}</h2>
              <p className="text-xs leading-relaxed text-[var(--nova-text-muted)]">{t('chat.startConversation')}</p>
            </div>
          </div>
        ) : (
          <VirtualizedList
            items={renderedMessages}
            ariaLabel={t('chat.messageList')}
            itemHeight={72}
            followBottom={!searchQuery.trim()}
          height={messagesViewportHeight}
          containerRef={messagesScrollRef}
          onScroll={(event) => {
            const node = event.currentTarget;
            const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
            setShowScrollToBottom(distanceFromBottom > 120);
          }}
          onClick={() => setActiveReactionMsgId(null)}
          className="flex-1 px-4 pt-2 pb-0 space-y-3 no-scrollbar"
          getItemKey={(it) =>
            it.type === 'date'
              ? `date-${it.label}`
              : it.type === 'unread'
                ? 'unread'
                : `msg-${it.msg.id}`
          }
          renderItem={(item, _idx) => {
          if (item.type === 'date') return <ChatTimelineDivider kind="date" label={item.label} />;

          if (item.type === 'unread') return <ChatTimelineDivider kind="unread" label={item.label} />;

          const msg = item.msg;
          const isMine = msg.senderId === 'me';
          const isPickerOpen = activeReactionMsgId === msg.id;
          const isHighlighted = highlightedMsgId === msg.id;
          const isCurrentSearchMatch =
            isSearchOpen &&
            searchQuery.trim().length > 0 &&
            matchingMessages[activeMatchIndex]?.id === msg.id;
          const hasWordMatch =
            isSearchOpen &&
            searchQuery.trim().length > 0 &&
            matchingMessageIds.has(msg.id);

          const isThisSwiping = swipingMsgId === msg.id;
          const currentOffset = isThisSwiping ? swipeOffset : 0;
          const isThresholdReached = currentOffset >= 42;
          const isDeleting = deletingMsgId === msg.id;

          if (msg.system || msg.deleted) {
            return (
              <ChatMessageStateRow
                message={msg}
                isDeleting={isDeleting}
                deletedLabel={t('chat.messageDeleted', 'This message was deleted')}
              />
            );
          }

          return (
            <div
              id={`msg-${msg.id}`}
              className={`flex flex-col relative transition-all duration-300 ${item.groupStart ? 'mt-2' : 'mt-0'} ${
                isMine ? 'items-end' : 'items-start'
              } ${isDeleting ? 'msg-deleting' : ''}`}
            >
              {/* Sender avatar at the start of a message group, so the other
                  person's picture is visible in the conversation itself. */}
              {item.groupStart && (
                <div className={`mb-1 flex items-center ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <Avatar
                    name={isMine ? account.displayName : profile.name}
                    src={isMine ? account.avatar : profile.avatar}
                    size="sm"
                  />
                </div>
              )}

              {/* Swipe-to-reply background indicator icon */}
              {isThisSwiping && currentOffset > 4 && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 z-0 pointer-events-none">
                  <motion.div
                    data-testid="swipe-reply-indicator"
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.72 }}
                    animate={{
                      opacity: Math.min(1, currentOffset / 28),
                      scale: Math.min(1.18, 0.6 + currentOffset / 52),
                    }}
                    transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 620, damping: 34 }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isThresholdReached
                        ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color,#881337)]/50 ring-2 ring-[var(--nova-border-color)]'
                        : 'bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]'
                    }`}
                    data-threshold={isThresholdReached ? 'reached' : 'pending'}
                  >
                    <Reply
                      className={`w-4 h-4 transition-transform duration-150 motion-reduce:transition-none ${
                        isThresholdReached ? 'rotate-[-12deg] scale-110' : ''
                      }`}
                    />
                  </motion.div>
                </div>
              )}

              {/* Live Reply Preview during swipe (Telegram-style) */}
              {isThisSwiping && isThresholdReached && (
                <div
                  className="absolute right-0 top-1/2 -translate-y-1/2 -mr-10 w-64 bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-accent-color,#881337)]/40 rounded-xl p-2 text-xs z-10 pointer-events-none animate-in fade-in slide-in-from-right-2 duration-100"
                  style={{ opacity: Math.min(1, (currentOffset - 42) / 30) }}
                >
                  <div className="flex items-center gap-1.5 text-[var(--nova-accent-color,#881337)] font-bold mb-1">
                    <Reply className="w-3 h-3" />
                    <span>{t('chat.replyingTo')} {msg.senderId === 'me' ? t('chat.yourself') : profile.name}</span>
                  </div>
                  <p className="text-[var(--nova-text-secondary)] truncate text-[12px]">
                    {msg.text || (msg.voiceNote ? t('voiceMessage', { duration: msg.voiceNote.duration }) : t('chat.photoAttachment'))}
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--nova-text-muted)]">
                    <X className="w-3 h-3" />
                    <span>{t('voiceMemo.releaseToCancel')}</span>
                  </div>
                </div>
              )}

              {/* Context Floating Reaction & Actions Picker Capsule */}
              <AnimatePresence initial={false}>
                {isPickerOpen && (
                  <MessageReactionActions
                  message={msg}
                  returnFocusTo={reactionTriggerRefs.current.get(msg.id) ?? null}
                  emojis={REACTION_EMOJI_OPTIONS}
                  position={pickerPosition ?? {}}
                  copied={copiedMsgId === msg.id}
                  translating={translatingMsgId === msg.id}
                  translate={t}
                  onDismiss={() => setActiveReactionMsgId(null)}
                  onSelectReaction={handleSelectReaction}
                  onReply={handleReplyMessage}
                  onTogglePin={handleTogglePinMessage}
                  onCopy={handleCopyMessage}
                  onTranslate={handleTranslateMessage}
                    onForward={handleStartForward}
                  />
                )}
              </AnimatePresence>

              {/* Active Search Match Indicator Badge */}
              {isCurrentSearchMatch && (
                <div
                  className={`flex items-center gap-1 text-[11px] font-bold text-[var(--nova-accent-color,#881337)] mb-1 px-1 animate-in fade-in slide-in-from-top-1 ${
                    isMine ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] px-2 py-0.5 rounded-full shadow-md shadow-[var(--nova-accent-color,#881337)]/40 flex items-center gap-1 tracking-tight font-sans">
                    <Search className="w-2.5 h-2.5" />
                    Match {activeMatchIndex + 1} of {matchingMessages.length}
                  </span>
                </div>
              )}

              {msg.expiresAt && (
                <div className={`text-[10px] text-amber-400/80 mb-0.5 px-1 ${isMine ? 'text-right' : 'text-left'}`}>
                  ⏱ disappears in {Math.max(0, Math.ceil((msg.expiresAt - Date.now()) / 1000))}s
                </div>
              )}
              {msg.viewOnce && (
                <div className={`text-[10px] text-[var(--nova-accent-text)] mb-0.5 px-1 ${isMine ? 'text-right' : 'text-left'}`}>
                  👁 view once
                </div>
              )}
              <div className={`flex items-center max-w-full group/row relative ${isMine ? 'justify-end' : 'justify-start'}`}>
                {/* Message Bubble Container with Touch and Pointer Handlers */}
                <button
                  ref={(node) => {
                    if (node) reactionTriggerRefs.current.set(msg.id, node);
                    else reactionTriggerRefs.current.delete(msg.id);
                  }}
                  type="button"
                  aria-label={`${t('chat.chatActions')} ${msg.time} ${msg.id.slice(-4)}`}
                  aria-haspopup="dialog"
                  aria-expanded={isPickerOpen}
                  aria-controls={`message-reaction-actions-${msg.id}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    const rect = event.currentTarget.getBoundingClientRect();
                    onOpenReactionMenu(
                      msg.id,
                      rect.left + rect.width / 2,
                      rect.top + rect.height / 2,
                    );
                  }}
                  className={`absolute top-1 z-30 flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] opacity-0 pointer-events-none focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] ${isMine ? 'left-0' : 'right-0'}`}
                  data-testid={`message-actions-trigger-${msg.id}`}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                <motion.div
                  data-testid={`bubble-${msg.id}`}
                  data-swipe-motion={prefersReducedMotion ? 'reduced' : 'spring'}
                  data-swipe-phase={isThisSwiping ? (isDraggingRef.current ? 'dragging' : 'settling') : 'idle'}
                  onPointerDown={(e) => handlePointerDown(e, msg.id)}
                  onPointerMove={(e) => handlePointerMove(e, msg)}
                  onPointerUp={(e) => handlePointerUp(e, msg)}
                  onPointerCancel={handlePointerCancel}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setActiveReactionMsgId(msg.id);
                  }}
                  animate={{ x: currentOffset }}
                  transition={
                    isThisSwiping && isDraggingRef.current
                      ? { duration: 0 }
                      : swipeSettleTransition
                  }
                  style={{ touchAction: 'pan-y' }}
                  className={`relative group touch-manipulation cursor-pointer transition-all duration-150 active:scale-[0.99] ${
                    isCurrentSearchMatch
                      ? 'ring-2 ring-[var(--nova-accent-color,#881337)] shadow-[0_0_24px_color-mix(in_srgb,var(--nova-accent-color,#881337)_55%,transparent)] rounded-[24px]'
                      : isHighlighted
                      ? 'shadow-[0_0_18px_color-mix(in_srgb,var(--nova-accent-color,#881337)_24%,transparent)] rounded-[24px]'
                      : hasWordMatch
                      ? 'ring-1 ring-[var(--nova-accent-color,#881337)]/40 rounded-[24px]'
                      : ''
                  }`}
                >
                  {/* Quick Action Pill on hover (Desktop) attached directly to the message bubble */}
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    data-testid="message-quick-actions"
                    className={`absolute -top-3.5 ${isMine ? 'left-3' : 'right-3'} z-20 hidden sm:flex items-center gap-1 bg-[var(--nova-surface)]/95 border border-[var(--nova-border-color)] backdrop-blur-[2px] rounded-[10px] px-2 py-0.5 shadow-lg shadow-black/45 opacity-0 transition-all duration-150 scale-95 select-none hidden`}
                  >
                    <NovaTooltip label={t('common.customReaction')}>
                      <NovaIconButton
                        ref={pickerTriggerRef}
                        label={t('common.customReaction')}
                        icon={<Heart className="fill-[#b77a4b]/45" />}
                        size={32}
                        className="text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/15"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveReactionMsgId((curr) => (curr === msg.id ? null : msg.id));
                        }}
                      />
                    </NovaTooltip>
                    <NovaTooltip label={t('common.reply')}>
                      <NovaIconButton
                        label={t('common.reply')}
                        icon={<Reply />}
                        size={32}
                        className="text-[var(--nova-accent-color,#881337)]"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReplyMessage(msg);
                        }}
                      />
                    </NovaTooltip>
                    <NovaTooltip label={t('common.forward')}>
                      <NovaIconButton
                        label={t('common.forward')}
                        icon={<Forward />}
                        size={32}
                        className="text-[var(--nova-accent-color,#881337)]"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartForward(msg.id);
                        }}
                      />
                    </NovaTooltip>
                    <NovaTooltip label={msg.isPinned ? t('chat.messageActions.unpin') : t('chat.messageActions.pin')}>
                      <NovaIconButton
                        label={msg.isPinned ? t('chat.messageActions.unpin') : t('chat.messageActions.pin')}
                        icon={<Pin />}
                        size={32}
                        active={msg.isPinned}
                        className="text-[var(--nova-accent-color,#881337)]"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePinMessage(msg.id);
                        }}
                      />
                    </NovaTooltip>
                    <div className="w-[1px] h-4 bg-[var(--nova-overlay-medium)]" />
                    <NovaMenu
                      label={t('common.more')}
                      trigger={
                        <NovaIconButton
                          label={t('common.more')}
                          icon={<MoreHorizontal />}
                          size={32}
                          onPointerDown={(e) => e.stopPropagation()}
                        />
                      }
                      items={[
                        ...(msg.text
                          ? [
                              {
                                key: 'copy',
                                label: t('chat.messageActions.copy'),
                                icon: <Copy />,
                                shortcut: 'mod+c',
                                onSelect: () => handleCopyMessage(msg),
                              },
                            ]
                          : []),
                        ...(isMine && msg.text
                          ? [
                              {
                                key: 'edit',
                                label: t('chat.messageActions.edit'),
                                icon: <Pencil />,
                                onSelect: () => handleStartEdit(msg),
                              },
                            ]
                          : []),
                        ...(messages.some((m) => m.replyTo?.id === msg.id)
                          ? [
                              {
                                key: 'thread',
                                label: 'Thread',
                                icon: <Reply />,
                                onSelect: () => setActiveThreadRootId(msg.id),
                              },
                            ]
                          : []),
                        ...(isMine
                          ? [
                              {
                                key: 'delete',
                                label: t('chat.messageActions.delete'),
                                icon: <Trash2 />,
                                danger: true,
                                separatorBefore: true,
                                onSelect: () => handleDeleteMessage(msg.id),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </div>
                  {/* Forward Selection Checkmark Overlay */}
                  {isForwardSelecting && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className={`absolute top-2 ${isMine ? 'right-2' : 'left-2'} z-30 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-150 ${
                        forwardSelectedIds.has(msg.id)
                          ? 'bg-[var(--nova-accent-color,#881337)] scale-100'
                          : 'bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)] scale-95'
                      }`}
                    >
                      {forwardSelectedIds.has(msg.id) ? (
                        <Check className="w-4 h-4 text-[var(--nova-text-primary)] stroke-[3]" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-[var(--border-strong)]" />
                      )}
                    </div>
                  )}
                  {/* Pinned Message Indicator Badge on the bubble */}
                  {msg.isPinned && (
                    <div
                      className={`flex items-center gap-1 text-[11px] font-semibold text-[var(--nova-accent-color,#881337)] mb-1 px-1 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <Pin className="w-2.5 h-2.5 fill-current" />
                      <span>{t('common.pinned')}</span>
                      {msg.pinnedNote && (
                        <span className="opacity-90 font-normal">
                          • <MessageTextHighlight text={msg.pinnedNote} query={searchQuery} isActiveMessageMatch={isCurrentSearchMatch} />
                        </span>
                      )}
                    </div>
                  )}

                  {isMine ? (
                    msg.sticker ? (
                      <div className="relative group/sticker flex flex-col items-end my-1">
                        {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="outgoing-compact" onJump={handleJumpToMessage} />}
                        <div style={{ width: stickerPx, height: stickerPx }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
                          <StickerMedia
                            sticker={msg.sticker}
                            className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                            emojiClassName="text-5xl"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[11px] text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
                          <span className="font-mono">{msg.time}</span>
                          {msg.isRead ? (
                            <CheckCheck className="w-3.5 h-3.5 inline text-[var(--nova-accent-text,var(--nova-accent-color))] stroke-[2.5]" />
                          ) : (
                            <Check className="w-3.5 h-3.5 inline text-[var(--nova-text-secondary)] stroke-[2]" />
                          )}
                        </div>
                      </div>
                    ) : msg.poll ? (
                      <div className={`bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] text-[var(--text-on-accent)] rounded-[var(--radius-bubble)] rounded-br-[var(--radius-bubble-tail)] p-4 max-w-[82%] shadow-[0_4px_16px_rgba(0,0,0,0.25)] border border-[var(--bubble-out-border)]`}>
                        {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="outgoing" onJump={handleJumpToMessage} />}
                        <PollBubble
                          poll={msg.poll}
                          onVote={handleVotePoll}
                          onRetractVote={handleRetractVote}
                        />
                        <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--nova-text-secondary)] mt-2 font-mono">
                          <span>{msg.time}</span>

                          {msg.isRead ? (
                            <CheckCheck className="w-3.5 h-3.5 text-[var(--nova-accent-text,var(--nova-accent-color))] stroke-[2.5]" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-[var(--nova-text-secondary)] stroke-[2]" />
                          )}
                        </div>
                      </div>
                      ) : msg.location ? (
                        <div className={`bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] text-[var(--text-on-accent)] rounded-[var(--radius-bubble)] rounded-br-[var(--radius-bubble-tail)] p-3 max-w-[82%] shadow-[0_4px_16px_rgba(0,0,0,0.25)] border border-[var(--bubble-out-border)]`}>
                        <LocationBubble location={msg.location} />
                        <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--nova-text-secondary)] mt-2 font-mono">
                          <span>{msg.time}</span>
                          {msg.isRead ? (
                            <CheckCheck className="w-3.5 h-3.5 text-[var(--nova-accent-text,var(--nova-accent-color))] stroke-[2.5]" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-[var(--nova-text-secondary)] stroke-[2]" />
                          )}
                        </div>
                      </div>
                      ) : msg.voiceNote ? (
                        <div className={`bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] text-[var(--text-on-accent)] rounded-[var(--radius-bubble)] rounded-br-[var(--radius-bubble-tail)] p-3 max-w-[82%] shadow-[0_4px_16px_rgba(0,0,0,0.25)] border border-[var(--bubble-out-border)]`}>
                        {msg.forwardedFrom && (
                          <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-accent-color,#881337)]/70 text-[11px] text-[var(--nova-text-secondary)]">
                            <Forward className="w-2.5 h-2.5 text-[var(--nova-accent-color,#881337)]/70" />
                            <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
                          </div>
                        )}
                        {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="outgoing-with-icon" onJump={handleJumpToMessage} title={t("chat.replyingTo")} />}
                        <AudioWaveformPlayer
                          voiceNote={msg.voiceNote}
                          isMe={true}
                          accentColor="var(--nova-accent-color,#881337)"
                        />
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--nova-text-secondary)] mt-1.5 font-medium select-none">
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReplyMessage(msg);
                            }}
                            className="min-h-10 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--nova-overlay-medium)] cursor-pointer transition active:scale-90"
                            title={t('common.reply')}
                          >
                            <Reply className="w-2.5 h-2.5" />
                            <span className="text-[11px]">{t('common.reply')}</span>
                          </button>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] text-[var(--nova-text-secondary)] font-mono">{msg.time}</span>
                              <MessageStatus message={msg} translate={t} onRetry={handleRetrySend} />
                            </div>
                        </div>
                      </div>
                    ) : (
                      <div className={`nova-message-bubble-out bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] text-[var(--text-on-accent)] rounded-[var(--radius-bubble)] rounded-br-[var(--radius-bubble-tail)] px-4 py-3 max-w-[82%] shadow-[0_4px_16px_rgba(0,0,0,0.25)] border border-[var(--bubble-out-border)] text-[15px] leading-relaxed select-text`}>
                        {msg.forwardedFrom && (
                          <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--border-strong)] text-[11px] text-[var(--nova-text-secondary)]">
                            <Forward className="w-2.5 h-2.5 text-[var(--nova-text-secondary)]" />
                            <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
                          </div>
                        )}
                        {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="outgoing-with-icon" onJump={handleJumpToMessage} title={t("chat.replyingTo")} />}
                        <MessageMedia messageId={msg.id} urls={msg.images} onOpen={(urls, index) => setMediaLightbox({ urls: [...urls], index })} />
                        {msg.document && (
                          <div className="flex items-center gap-3 p-3 bg-black/25 rounded-2xl border border-[var(--nova-border-subtle)] mb-2">
                            <div className="w-10 h-10 rounded-xl bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-[var(--nova-text-primary)]" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{msg.document.name}</p>
                              <p className="text-[11px] text-[var(--nova-text-secondary)] mt-0.5">{msg.document.size}</p>
                            </div>
                            <button
                              type="button"
                              data-testid={`message-download-outgoing-${msg.id}`}
                              aria-label={t('chat.downloadDocument')}
                              onClick={() => handleDownloadDocument(msg.document!)}
                              className="h-11 w-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                              title={t('chat.downloadDocument')}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        {editingMsgId === msg.id ? (
<MessageEditForm value={editingText} translate={t} onChange={setEditingText} onSave={handleSaveEdit} onCancel={handleCancelEdit} />
                        ) : (
                          <div
                            className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 select-text"
                            onContextMenu={(e) => {
                              const selection = window.getSelection();
                              if (selection && selection.toString().trim()) {
                                e.preventDefault();
                                const range = selection.getRangeAt(0);
                                const rect = range.getBoundingClientRect();
                                setTextSelection({
                                  messageId: msg.id,
                                  text: selection.toString(),
                                  position: { x: rect.left + rect.width / 2, y: rect.top },
                                });
                              }
                            }}
                          >
                            {isSearchOpen && searchQuery.trim().length > 0
                              ? <MessageTextHighlight text={msg.text} query={searchQuery} isActiveMessageMatch={isCurrentSearchMatch} />
                              : renderMarkdown({ text: msg.text })}
                            {msg.editedAt && (
                              <span className="ml-1.5 text-[10px] italic text-[var(--nova-text-secondary)]">
                                {t('chat.edited')}
                              </span>
                            )}

                            {/* Translation Result */}
                            {translationResult?.msgId === msg.id && translationResult.translatedText && (
                              <div className="mt-2 p-2 rounded-xl bg-[var(--nova-accent-color,#881337)]/10 border border-[var(--nova-accent-color,#881337)]/30 animate-in fade-in slide-in-from-top-1">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Languages className="w-3 h-3 text-[var(--nova-accent-color,#881337)]" />
                                  <span className="text-[11px] font-semibold text-[var(--nova-accent-color,#881337)]">
                                    {t('chat.translation', 'Translation')}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTranslationResult(null);
                                      triggerPinnedToast('Translation dismissed');
                                    }}
                                    data-testid={`message-translation-dismiss-${msg.id}`}
                                    aria-label={t('common.dismiss', 'Dismiss')}
                                    className="ml-auto h-11 w-11 min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--fixed-white-100)] rounded transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                                    title={t('common.dismiss', 'Dismiss')}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                                <p className="text-[12px] text-[var(--nova-text-primary)]">{translationResult.translatedText}</p>
                              </div>
                            )}

                            {/* Link Previews */}
                            {msg.text && (() => {
                              const urls = extractLinkPreviewUrls(msg.text);
                              if (urls.length > 0) {
                                return (
                                  <div className="mt-2 flex flex-col gap-1.5" role="list" aria-label={t('chat.linkPreviews')}>
                                    {urls.slice(0, 3).map((url) => (
                                        <LinkPreview key={url} url={url} />
                                    ))}
                                  </div>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--nova-text-secondary)] mt-1.5 font-medium select-none">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              data-testid={`message-reply-outgoing-${msg.id}`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReplyMessage(msg);
                              }}
                              aria-label={t('common.reply')}
                              className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] gap-1 px-1.5 py-1 rounded hover:bg-[var(--nova-overlay-medium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                              title={t('common.reply')}
                            >
                              <Reply className="w-2.5 h-2.5" />
                              <span className="sr-only sm:not-sr-only text-[11px]">{t('common.reply')}</span>
                            </button>
                            <button
                              type="button"
                              data-testid={`message-edit-outgoing-${msg.id}`}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEdit(msg);
                              }}
                              aria-label={t('chat.messageActions.edit')}
                              className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] gap-1 px-1.5 py-1 rounded hover:bg-[var(--nova-overlay-medium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                              title={t('chat.messageActions.edit')}
                            >
                              <Pencil className="w-2.5 h-2.5" />
                              <span className="sr-only sm:not-sr-only text-[11px]">{t('chat.messageActions.edit')}</span>
                            </button>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                            <span className="shrink-0 whitespace-nowrap text-[11px] text-[var(--nova-text-secondary)] font-mono">{msg.time}</span>
                            <MessageStatus message={msg} translate={t} onRetry={handleRetrySend} />
                          </div>
                        </div>
                      </div>
                    )
                  ) : (
                    msg.sticker ? (
                      <div className="relative group/sticker flex flex-col items-start my-1">
                        {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="incoming-compact" onJump={handleJumpToMessage} />}
                        <div style={{ width: stickerPx, height: stickerPx }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
                          <StickerMedia
                            sticker={msg.sticker}
                            className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                            emojiClassName="text-5xl"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[11px] text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
                          <span className="font-mono">{msg.time}</span>
                        </div>
                      </div>
                    ) : msg.poll ? (
                      <div className="bg-[var(--bubble-in-bg)] text-[var(--bubble-in-text)] rounded-[var(--radius-bubble)] rounded-tl-[var(--radius-bubble-tail)] p-4 max-w-[82%] shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
                        {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="incoming-compact" onJump={handleJumpToMessage} />}
                        <PollBubble
                          poll={msg.poll}
                          onVote={handleVotePoll}
                          onRetractVote={handleRetractVote}
                        />
                        <div className="flex items-center justify-end text-[11px] text-[var(--nova-text-muted)] mt-2 font-mono">
                          <span>{msg.time}</span>
                        </div>
                      </div>
                    ) : msg.location ? (

                      <div className="bg-[var(--bubble-in-bg)] text-[var(--bubble-in-text)] rounded-[var(--radius-bubble)] rounded-tl-[var(--radius-bubble-tail)] p-3 max-w-[82%] shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
                        <LocationBubble location={msg.location} />
                        <div className="flex items-center justify-end text-[11px] text-[var(--nova-text-muted)] mt-2 font-mono">
                          <span>{msg.time}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="nova-message-bubble-in bg-[var(--bubble-in-bg)] text-[var(--bubble-in-text)] rounded-[var(--radius-bubble)] rounded-tl-[var(--radius-bubble-tail)] p-3 max-w-[82%] shadow-[0_2px_8px_rgba(0,0,0,0.15)] text-[15px] leading-relaxed select-text">
                      {msg.forwardedFrom && (
                        <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color,#881337)]/70 text-[11px] text-[var(--nova-text-muted)]">
                          <Forward className="w-2.5 h-2.5 text-[var(--nova-accent-color,#881337)]/70" />
                          <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
                        </div>
                      )}
                      {msg.replyTo && <MessageReplyPreview reply={msg.replyTo} variant="incoming-compact" onJump={handleJumpToMessage} title={t("chat.replyingTo")} />}
                      <MessageMedia messageId={msg.id} urls={msg.images} onOpen={(urls, index) => setMediaLightbox({ urls: [...urls], index })} />

                      {msg.voiceNote && (
                        <div className="mb-1">
                          <AudioWaveformPlayer
                            voiceNote={msg.voiceNote}
                            isMe={false}
                            accentColor="var(--nova-accent-color,#881337)"
                          />
                        </div>
                      )}

                      {msg.document && (
                        <div className="flex items-center gap-3 p-3 bg-[var(--nova-overlay-weak)] rounded-2xl border border-[var(--nova-border-subtle)] mb-2">
                          <div className="w-10 h-10 rounded-xl bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-[var(--nova-accent-color,#881337)]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{msg.document.name}</p>
                            <p className="text-[11px] text-[var(--nova-text-muted)] mt-0.5">{msg.document.size}</p>
                          </div>
                          <button
                            type="button"
                            data-testid={`message-download-incoming-${msg.id}`}
                            aria-label={t('chat.downloadDocument')}
                            onClick={() => handleDownloadDocument(msg.document!)}
                            className="h-11 w-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                            title={t('chat.downloadDocument')}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {msg.text && (
                        <div className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                          {isSearchOpen && searchQuery.trim().length > 0
                            ? <MessageTextHighlight text={msg.text} query={searchQuery} isActiveMessageMatch={isCurrentSearchMatch} />
                            : renderMarkdown({ text: msg.text })}
                          {msg.editedAt && (
                            <span className="ml-1.5 text-[10px] italic text-[var(--nova-text-muted)]">{t('chat.edited')}</span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--nova-text-muted)] mt-1.5 font-medium select-none">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-testid={`message-reply-incoming-${msg.id}`}
                            aria-label={t('common.reply')}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReplyMessage(msg);
                            }}
                            className="min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--nova-accent-color,#881337)] hover:text-[var(--nova-accent-text)] gap-1 py-1 px-1.5 rounded-md hover:bg-[var(--nova-overlay-weak)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                            title={t('common.reply')}
                          >
                            <Reply className="w-3 h-3" />
                            <span className="text-[11px] font-semibold">{t('common.reply')}</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`message-custom-reaction-${msg.id}`}
                            aria-label={t('common.customReaction')}
                            onPointerDown={(e) => e.stopPropagation()}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveReactionMsgId((curr) => (curr === msg.id ? null : msg.id));
                            }}
                            className="h-11 w-11 min-h-11 min-w-11 inline-flex items-center justify-center text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color)] p-1 rounded-md hover:bg-[var(--nova-overlay-weak)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer"
                            title={t('common.customReaction')}
                          >
                            <Heart className="w-3 h-3" />
                          </button>
                        </div>
                        <span>{msg.time}</span>
                      </div>
                    </div>
                  ))}

                  {/* Selected Emoji Reactions Display at Bottom of Bubble */}
                  {msg.reactions && msg.reactions.length > 0 && (
                    <div
                      className={`flex items-center gap-1.5 -mt-2.5 relative z-10 animate-in zoom-in-90 fade-in duration-150 ${
                        isMine ? 'justify-end pr-2' : 'justify-start pl-2'
                      }`}
                    >
                      {msg.reactions.map((r, i) => (
                        <button
                          key={i}
                          type="button"
                          data-testid={`message-reaction-chip-${msg.id}-${i}`}
                          aria-pressed={r.fromMe}
                          aria-label={`${r.emoji}, ${r.count}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectReaction(msg.id, r.emoji);
                          }}
                          className={`flex min-h-11 items-center justify-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer shadow-lg ${
                            r.fromMe
                              ? 'bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color,#881337)]/70 text-[var(--nova-text-primary)] font-bold ring-1 ring-[var(--nova-accent-color,#881337)]/40 shadow-[var(--nova-accent-color,#881337)]/25'
                              : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-high)]'
                          }`}
                        >
                          <span>{r.emoji}</span>
                          <span className="text-[11px] opacity-75">{r.count}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Bot inline keyboard (docs/bots-roadmap.md §B2) — rendered from the message itself. */}
                  {msg.botKeyboard && msg.botKeyboard.length > 0 && msg.botId && (
                    <MessageInlineKeyboard
                      keyboard={msg.botKeyboard}
                      botId={msg.botId}
                      messageId={msg.id}
                      onCallback={handleBotCallback}
                      onOpenWebApp={handleOpenWebApp}
                    />
                  )}
                </motion.div>
              </div>
            </div>
          );
          }}
          />
        )}

        <ChatTypingIndicator
          visible={isTyping}
          isRecording={typingActivity === 'recording'}
          typingLabel={t('chat.isTyping', { name: profile.name })}
          recordingLabel={t('chat.isRecordingAudio', { name: profile.name })}
        />
      </div>
    </>
  );
};
