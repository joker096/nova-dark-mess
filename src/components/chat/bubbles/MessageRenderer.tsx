import React from 'react';
import { TextMessageBubble } from './TextMessageBubble';
import { IncomingMessageBubble } from './IncomingMessageBubble';
import { CollectibleGiftBubble } from './CollectibleGiftBubble';
import { GiftBubble } from './GiftBubble';
import { InvoiceBubble } from './InvoiceBubble';
import { StickerBubble } from './StickerBubble';
import { PollBubble } from './PollBubble';
import { LocationBubble } from './LocationBubble';
import { VideoMessageBubble } from './VideoMessageBubble';
import { VideoNoteBubble } from './VideoNoteBubble';
import { VoiceBubble } from './VoiceBubble';
import { AttachmentBubble } from '../AttachmentBubble';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface MessageRendererProps {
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
  stickerPx: number;
  highlightMatchedText: (text: string, query: string, isMatch: boolean) => React.ReactNode;
  renderMarkdown: (props: { text: string }) => React.ReactNode;
  renderMessageMedia: (msg: ChatMessage) => React.ReactNode;
  extractUrls: (text: string) => string[];
  LinkPreview: React.FC<{ url: string }>;
  PhishingWarning: React.FC<{ analysis: any; onDismiss: () => void; className?: string }>;
}

export const MessageRenderer: React.FC<MessageRendererProps> = ({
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
  stickerPx,
  highlightMatchedText,
  renderMarkdown,
  renderMessageMedia,
  extractUrls,
  LinkPreview,
  PhishingWarning,
}) => {
  if (msg.collectibleGift) {
    return (
      <CollectibleGiftBubble
        gift={{
          id: msg.id,
          seriesId: msg.collectibleGift.seriesId,
          serialNumber: String(msg.collectibleGift.serialNumber),
          code: msg.collectibleGift.code || '',
          plan: msg.collectibleGift.plan,
          claimedBy: msg.collectibleGift.status === 'claimed' ? (isMe ? 'me' : 'other') : undefined,
          claimedAt: msg.collectibleGift.claimedAt,
          createdAt: msg.createdAt || Date.now(),
          signature: '',
          edition: 1,
          issuedAt: msg.createdAt || Date.now(),
        }}
        series={{
          id: msg.collectibleGift.seriesId,
          name: msg.collectibleGift.seriesName,
          description: '',
          icon: '',
          occasion: msg.collectibleGift.occasion,
          rarity: msg.collectibleGift.rarity,
          totalSupply: 0,
          claimedCount: 0,
          creatorFingerprint: '',
          creatorPublicKey: '',
          signature: '',
          plan: msg.collectibleGift.plan,
          createdAt: msg.createdAt || Date.now(),
          edition: 1,
        }}
        isMine={isMe}
        onOpen={msg.collectibleGift.status === 'unclaimed' && msg.collectibleGift.code ? () => { /* handleOpenCollectibleGift */ } : undefined}
        t={t}
      />
    );
  }

  if (msg.gift) {
    return (
      <GiftBubble
        gift={{
          ...msg.gift,
          code: msg.gift.code || '',
          occasion: msg.gift.occasion || 'just-because',
        }}
        isMine={isMe}
        busy={false}
        onOpen={msg.gift.status === 'unclaimed' && msg.gift.code ? () => { /* handleOpenGift */ } : undefined}
        t={t}
      />
    );
  }

  if (msg.invoice) {
    return (
      <AttachmentBubble
        msg={msg}
        isMine={isMe}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
        timeLabel={msg.time}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        maxWidth="max-w-[min(85%,24rem)]"
        padding="p-3"
      >
        <InvoiceBubble
          invoice={{
            title: msg.invoice.title,
            description: msg.invoice.description,
            totalAmount: msg.invoice.totalAmount,
            currency: msg.invoice.currency,
            payload: msg.invoice.payload,
            botName: msg.senderName ?? '',
          }}
          onPay={() => { /* handlePayInvoice */ }}
          disabled={!msg.botId}
          t={t}
        />
      </AttachmentBubble>
    );
  }

  if (msg.sticker) {
    return (
      <StickerBubble
        msg={msg}
        isMe={isMe}
        stickerPx={stickerPx}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
      />
    );
  }

  if (msg.poll) {
    return (
      <AttachmentBubble
        msg={msg}
        isMine={isMe}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
        timeLabel={msg.time}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        maxWidth="max-w-[min(92%,28rem)]"
        padding="p-3.5"
      >
        <PollBubble
          poll={msg.poll}
          onVote={() => { /* handleVotePoll */ }}
          onRetractVote={() => { /* handleRetractVote */ }}
          t={t}
        />
      </AttachmentBubble>
    );
  }

  if (msg.location) {
    return (
      <AttachmentBubble
        msg={msg}
        isMine={isMe}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
        timeLabel={msg.time}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        maxWidth="max-w-[min(85%,22rem)]"
        padding="p-3"
      >
        <LocationBubble location={msg.location} t={t} />
      </AttachmentBubble>
    );
  }

  if (msg.videoMessage) {
    return (
      <VideoMessageBubble
        msg={msg}
        isMe={isMe}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
        onAddReaction={onAddReaction}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
      />
    );
  }

  if (msg.videoNote) {
    return (
      <VideoNoteBubble
        msg={msg}
        isMe={isMe}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
      />
    );
  }

  if (msg.voiceNote) {
    return (
      <VoiceBubble
        msg={msg}
        isMe={isMe}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
      />
    );
  }

  if (isMe) {
    return (
      <TextMessageBubble
        msg={msg}
        isMe={isMe}
        onReplyMessage={onReplyMessage}
        onJumpToMessage={onJumpToMessage}
        onRetrySend={onRetrySend}
        onStartEdit={onStartEdit}
        onAddReaction={onAddReaction}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
        isSearchOpen={isSearchOpen}
        searchQuery={searchQuery}
        isCurrentSearchMatch={isCurrentSearchMatch}
        translationResult={translationResult}
        setTranslationResult={setTranslationResult}
        dismissedPhishingWarnings={dismissedPhishingWarnings}
        setDismissedPhishingWarnings={setDismissedPhishingWarnings}
        analyzeMessageForPhishing={analyzeMessageForPhishing}
        isContactVerified={isContactVerified}
        chatItem={chatItem}
        triggerPinnedToast={triggerPinnedToast}
        t={t}
        theme={theme}
        bubbleRadius={bubbleRadius}
        highlightMatchedText={highlightMatchedText}
        renderMarkdown={renderMarkdown}
        renderMessageMedia={renderMessageMedia}
        extractUrls={extractUrls}
        LinkPreview={LinkPreview}
        PhishingWarning={PhishingWarning}
      />
    );
  }

  return (
    <IncomingMessageBubble
      msg={msg}
      onReplyMessage={onReplyMessage}
      onJumpToMessage={onJumpToMessage}
      onRetrySend={onRetrySend}
      activeReactionMsgId={activeReactionMsgId}
      setActiveReactionMsgId={setActiveReactionMsgId}
      isSearchOpen={isSearchOpen}
      searchQuery={searchQuery}
      isCurrentSearchMatch={isCurrentSearchMatch}
      translationResult={translationResult}
      setTranslationResult={setTranslationResult}
      dismissedPhishingWarnings={dismissedPhishingWarnings}
      setDismissedPhishingWarnings={setDismissedPhishingWarnings}
      analyzeMessageForPhishing={analyzeMessageForPhishing}
      isContactVerified={isContactVerified}
      chatItem={chatItem}
      triggerPinnedToast={triggerPinnedToast}
      t={t}
      theme={theme}
      bubbleRadius={bubbleRadius}
      highlightMatchedText={highlightMatchedText}
      renderMarkdown={renderMarkdown}
      renderMessageMedia={renderMessageMedia}
      extractUrls={extractUrls}
      LinkPreview={LinkPreview}
      PhishingWarning={PhishingWarning}
    />
  );
};