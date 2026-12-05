import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { VirtualizedList } from '../VirtualizedList';
import { MessageBubble } from './MessageBubble';
import { ChatMessage, ChecklistData } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';
import type { TFunction } from 'i18next';
import { formatDateSeparator, ChatRenderItem } from './constants';
import { markMessageViewed } from '../../lib/messaging/messageLifecycle';

interface ChatMessageListProps {
  messages: ChatMessage[];
  isSearchOpen: boolean;
  searchQuery: string;
  matchingMessages: ChatMessage[];
  activeMatchIndex: number;
  searchFilterMode: 'context' | 'filtered';
  messagesViewportHeight: number;
  messagesScrollRef: React.RefObject<HTMLDivElement>;
  setMessagesViewportHeight: (height: number) => void;
  firstUnreadId: string | null;
  profile: { name: string; avatar?: string };
  account: { displayName: string; avatar?: string };
  chatId: string;
  theme: { label: string; grad: string; shadow: string; border: string };
  isTyping: boolean;
  isDeleting: boolean;
  deletingMsgId: string | null;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: React.Dispatch<React.SetStateAction<string | null>>;
  highlightedMsgId: string | null;
  setHighlightedMsgId: (id: string | null) => void;
  forwardedSelectedIds: Set<string>;
  isForwardSelecting: boolean;
  editingMsgId: string | null;
  editingText: string;
  setEditingText: (text: string) => void;
  hoverActionsMsgId: string | null;
  setHoverActionsMsgId: React.Dispatch<React.SetStateAction<string | null>>;
  copiedMsgId: string | null;
  translatingMsgId: string | null;
  translationResult: { msgId: string; translatedText: string } | null;
  setTranslationResult: React.Dispatch<React.SetStateAction<{ msgId: string; translatedText: string } | null>>;
  dismissedPhishingWarnings: Set<string>;
  setDismissedPhishingWarnings: React.Dispatch<React.SetStateAction<Set<string>>>;
  isContactVerified: boolean;
  chatItem: { id: string } | undefined;
  peerFingerprint: string | null;
  onReplyMessage: (msg: ChatMessage) => void;
  onStartForward: (msgId: string) => void;
  onPinMessage: (msgId: string) => void;
  onCopyMessage: (msg: ChatMessage) => void;
  onTranslateMessage: (msg: ChatMessage) => void;
  onStartEdit: (msg: ChatMessage) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onDeleteMessage: (msgId: string, forEveryone: boolean) => void;
  onUpdateChecklist: (messageId: string, checklist: ChecklistData) => void;
  onSelectReaction: (msgId: string, emoji: string) => void;
  onToggleForwardSelect: (msgId: string) => void;
  onOpenGift: (message: ChatMessage) => void;
  onOpenCollectibleGift: (message: ChatMessage) => void;
  onPayInvoice: (message: ChatMessage) => void;
  onBotCallback: (botId: string, messageId: string, callbackData: string) => boolean;
  onOpenWebApp: (bId: string, webAppUrl: string) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend: (messageId: string) => void;
  onDownloadDocument: (docName: string) => void;
  onSendVoiceNote: (note?: any) => void;
  onCreatePoll: (poll: any) => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onRetractVote: (pollId: string) => void;
  onSendSticker: (sticker: any) => void;
  onSendGif: (gifUrl: string, title?: string) => void;
  onSendLocation: (location: any) => void;
  handleSendAttachmentFromModal: (payload: any) => void;
  openSendOptions: (anchor: HTMLElement | null) => void;
  sendSilently: boolean;
  setSendSilently: (value: boolean) => void;
  viewOnceMode: boolean;
  setViewOnceMode: (value: boolean) => void;
  disappearAfter: number;
  setDisappearAfter: (value: number) => void;
  triggerPinnedToast: (text: string) => void;
  playSound: (type: string) => void;
  vibrate: () => void;
  announce: (text: string, priority: 'polite' | 'assertive') => void;
  t: TFunction;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = React.memo(({
  messages,
  isSearchOpen,
  searchQuery,
  matchingMessages,
  activeMatchIndex,
  searchFilterMode,
  messagesViewportHeight,
  messagesScrollRef,
  setMessagesViewportHeight,
  firstUnreadId,
  profile,
  account,
  chatId,
  theme,
  isTyping,
  isDeleting,
  deletingMsgId,
  activeReactionMsgId,
  setActiveReactionMsgId,
  highlightedMsgId,
  setHighlightedMsgId,
  forwardedSelectedIds,
  isForwardSelecting,
  editingMsgId,
  editingText,
  setEditingText,
  hoverActionsMsgId,
  setHoverActionsMsgId,
  copiedMsgId,
  translatingMsgId,
  translationResult,
  setTranslationResult,
  dismissedPhishingWarnings,
  setDismissedPhishingWarnings,
  isContactVerified,
  chatItem,
  peerFingerprint,
  onReplyMessage,
  onStartForward,
  onPinMessage,
  onCopyMessage,
  onTranslateMessage,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDeleteMessage,
  onUpdateChecklist,
  onSelectReaction,
  onToggleForwardSelect,
  onOpenGift,
  onOpenCollectibleGift,
  onPayInvoice,
  onBotCallback,
  onOpenWebApp,
  onJumpToMessage,
  onRetrySend,
  onDownloadDocument,
  onSendVoiceNote,
  onCreatePoll,
  onVotePoll,
  onRetractVote,
  onSendSticker,
  onSendGif,
  onSendLocation,
  handleSendAttachmentFromModal,
  openSendOptions,
  sendSilently,
  setSendSilently,
  viewOnceMode,
  setViewOnceMode,
  disappearAfter,
  setDisappearAfter,
  triggerPinnedToast,
  playSound,
  vibrate,
  announce,
  t,
}) => {
  const { t: tLocal } = useLanguage();

  const displayedMessages =
    isSearchOpen && searchQuery.trim() && searchFilterMode === 'filtered'
      ? matchingMessages
      : messages;

  const renderedMessages = useMemo<ChatRenderItem[]>(() => {
    const list = displayedMessages;
    const items: ChatRenderItem[] = [];
    let prevSender: string | null = null;
    let prevDateKey: string | null = null;
    let unreadDividerShown = !firstUnreadId;

    for (const msg of list) {
      const ts = msg.createdAt ?? Date.parse(msg.time);
      const dateKey = Number.isFinite(ts) ? `${new Date(ts).getFullYear()}-${new Date(ts).getMonth()}-${new Date(ts).getDate()}` : null;

      if (dateKey && dateKey !== prevDateKey) {
        items.push({ type: 'date', label: formatDateSeparator(ts, tLocal), msg: { ...msg, text: '', senderId: 'system', time: '' }, groupStart: false } as any);
        prevDateKey = dateKey;
      }

      if (firstUnreadId && !unreadDividerShown && msg.id === firstUnreadId) {
        items.push({ type: 'unread', label: tLocal('common.unread') });
        unreadDividerShown = true;
      }

      const groupStart = prevSender !== msg.senderId;
      items.push({ type: 'message', msg, groupStart });
      prevSender = msg.senderId;
    }

    return items;
  }, [displayedMessages, tLocal, firstUnreadId]);

  useEffect(() => {
    const node = messagesScrollRef.current;
    if (!node) return;
    setMessagesViewportHeight(node.clientHeight);
    const ro = new ResizeObserver(() => {
      setMessagesViewportHeight(node.clientHeight);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [setMessagesViewportHeight]);

  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    const node = event.currentTarget;
    const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
  }, []);

  const getItemKey = useCallback((item: ChatRenderItem) => {
    if (item.type === 'date') return `date-${item.label}`;
    if (item.type === 'unread') return 'unread';
    return `msg-${item.msg.id}`;
  }, []);

  const handleMarkViewed = useCallback((messageId: string) => {
    markMessageViewed(messages, messageId);
  }, [messages]);

  const renderItem = useCallback((item: ChatRenderItem, _idx: number) => {
    if (item.type === 'date') {
      return (
        <div className="flex justify-center my-3">
          <span className="px-2.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption font-semibold text-[var(--nova-text-muted)]">
            {item.label}
          </span>
        </div>
      );
    }

    if (item.type === 'unread') {
      return (
        <div data-testid="unread-divider" className="flex items-center gap-3 my-2">
          <div className="flex-1 h-px bg-[var(--nova-accent-color,#ff4e18)]/50" />
          <span className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)] tracking-wide uppercase">
            {item.label}
          </span>
          <div className="flex-1 h-px bg-[var(--nova-accent-color,#ff4e18)]/50" />
        </div>
      );
    }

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
      matchingMessages.some((m) => m.id === msg.id);

    return (
      <MessageBubble
        msg={msg}
        isMine={isMine}
        groupStart={item.groupStart}
        profile={profile}
        account={account}
        theme={theme}
        chatId={chatId}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
        highlightedMsgId={highlightedMsgId}
        isSearchOpen={isSearchOpen}
        searchQuery={searchQuery}
        matchingMessages={matchingMessages}
        activeMatchIndex={activeMatchIndex}
        hasWordMatch={hasWordMatch}
        isCurrentSearchMatch={isCurrentSearchMatch}
        isForwardSelecting={isForwardSelecting}
        forwardSelectedIds={forwardedSelectedIds}
        editingMsgId={editingMsgId}
        editingText={editingText}
        setEditingText={setEditingText}
        hoverActionsMsgId={hoverActionsMsgId}
        setHoverActionsMsgId={setHoverActionsMsgId}
        deletingMsgId={deletingMsgId}
        isDeleting={isDeleting}
        copiedMsgId={copiedMsgId}
        translatingMsgId={translatingMsgId}
        translationResult={translationResult}
        setTranslationResult={setTranslationResult}
        dismissedPhishingWarnings={dismissedPhishingWarnings}
        setDismissedPhishingWarnings={setDismissedPhishingWarnings}
        isContactVerified={isContactVerified}
        chatItem={chatItem}
        peerFingerprint={peerFingerprint}
        onReplyMessage={onReplyMessage}
        onStartForward={onStartForward}
        onPinMessage={onPinMessage}
        onCopyMessage={onCopyMessage}
        onTranslateMessage={onTranslateMessage}
        onStartEdit={onStartEdit}
        onCancelEdit={onCancelEdit}
        onSaveEdit={onSaveEdit}
        onDeleteMessage={onDeleteMessage}
        onUpdateChecklist={onUpdateChecklist}
        onSelectReaction={onSelectReaction}
        onToggleForwardSelect={onToggleForwardSelect}
        onOpenGift={onOpenGift}
        onOpenCollectibleGift={onOpenCollectibleGift}
        onPayInvoice={onPayInvoice}
        onBotCallback={onBotCallback}
        onOpenWebApp={onOpenWebApp}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        onAddReaction={onSelectReaction}
        onDownloadDocument={onDownloadDocument}
        onSendVoiceNote={onSendVoiceNote}
        onCreatePoll={onCreatePoll}
        onVotePoll={onVotePoll}
        onRetractVote={onRetractVote}
        onSendSticker={onSendSticker}
        onSendGif={onSendGif}
        onSendLocation={onSendLocation}
        onMarkViewed={handleMarkViewed}
        handleSendAttachmentFromModal={handleSendAttachmentFromModal}
        openSendOptions={openSendOptions}
        sendSilently={sendSilently}
        setSendSilently={setSendSilently}
        viewOnceMode={viewOnceMode}
        setViewOnceMode={setViewOnceMode}
        disappearAfter={disappearAfter}
        setDisappearAfter={setDisappearAfter}
        triggerPinnedToast={triggerPinnedToast}
        playSound={playSound}
        vibrate={vibrate}
        announce={announce}
        t={t}
      />
    );
  }, [
    activeReactionMsgId,
    setActiveReactionMsgId,
    highlightedMsgId,
    isSearchOpen,
    searchQuery,
    matchingMessages,
    activeMatchIndex,
    isForwardSelecting,
    forwardedSelectedIds,
    editingMsgId,
    editingText,
    setEditingText,
    hoverActionsMsgId,
    setHoverActionsMsgId,
    deletingMsgId,
    isDeleting,
    copiedMsgId,
    translatingMsgId,
    translationResult,
    setTranslationResult,
    dismissedPhishingWarnings,
    setDismissedPhishingWarnings,
    isContactVerified,
    chatItem,
    peerFingerprint,
    onReplyMessage,
    onStartForward,
    onPinMessage,
    onCopyMessage,
    onTranslateMessage,
    onStartEdit,
    onCancelEdit,
    onSaveEdit,
    onDeleteMessage,
    onSelectReaction,
    onToggleForwardSelect,
    onOpenGift,
    onOpenCollectibleGift,
    onBotCallback,
    onOpenWebApp,
    onJumpToMessage,
    onRetrySend,
    onDownloadDocument,
    onSendVoiceNote,
    onCreatePoll,
    onVotePoll,
    onRetractVote,
    onSendSticker,
    onSendGif,
    onSendLocation,
    handleSendAttachmentFromModal,
    openSendOptions,
    sendSilently,
    setSendSilently,
    viewOnceMode,
    setViewOnceMode,
    disappearAfter,
    setDisappearAfter,
    triggerPinnedToast,
    playSound,
    vibrate,
    announce,
    t,
  ]);

  const [focusedMessageIndex, setFocusedMessageIndex] = useState(-1);

  return (
    <VirtualizedList
      items={renderedMessages}
      itemHeight={72}
      height={messagesViewportHeight}
      containerRef={messagesScrollRef}
      onScroll={handleScroll}
      onClick={() => setActiveReactionMsgId(null)}
      onKeyDown={(e, idx) => {
        // Enter/Space to open context menu for focused message
        if ((e.key === 'Enter' || e.key === ' ') && idx >= 0) {
          e.preventDefault();
          const item = renderedMessages[idx];
          if (item && item.type === 'message') {
            setActiveReactionMsgId(item.msg.id);
          }
        }
      }}
      className="flex-1 px-4 py-2 space-y-3 no-scrollbar"
      role="log"
      aria-live="polite"
      aria-label={t('a11y.messageList', { defaultValue: 'Messages' })}
      getItemKey={getItemKey}
      renderItem={renderItem}
      keyboardNavigation
      focusedIndex={focusedMessageIndex}
      onFocusedIndexChange={setFocusedMessageIndex}
    />
  );
});

export default ChatMessageList;