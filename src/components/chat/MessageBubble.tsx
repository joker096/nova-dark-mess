import React, { useRef, useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  IconArrowBackUp as Reply,
  IconArrowForward as ForwardIcon,
  IconChevronDown as ChevronDown,
  IconChevronLeft as ChevronLeft,
  IconChevronRight as ChevronRight,
  IconChevronUp as ChevronUp,
  IconCheck as Check,
  IconChecks as CheckCheck2,
  IconClock as Clock,
  IconCopy as Copy,
  IconDownload as Download,
  IconEye as Eye,
  IconFileText as FileText,
  IconFlag as Flag,
  IconHeart as Heart,
  IconLoader2 as Loader2,
  IconLock as Lock,
  IconMapPin as MapPin,
  IconMicrophone as Mic,
  IconDots as MoreHorizontal,
  IconPalette as Palette,
  IconPaperclip as Paperclip,
  IconPencil as Pencil,
  IconPhoto as ImageIcon,
  IconPin as Pin,
  IconPinnedOff as PinOff,
  IconRefresh as Refresh,
  IconSend as Send,
  IconShieldCheck as ShieldCheck,
  IconSparkles as Sparkles,
  IconSearch as Search,
  IconUserMinus as UserMinus,
  IconVolumeOff as VolumeX,
  IconX as X,
  IconLanguage as Language,
} from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import type { TFunction } from 'i18next';
import { hapticLight } from '../../lib/ui/haptics';
import { formatRelativeTime } from '../../lib/ui/relativeTime';
import { TOUCH_TARGET, ICON_SIZE } from '../../lib/ui/designTokens';
import { renderMarkdown } from '../../lib/markdown';
import { analyzeMessageForPhishing } from '../../lib/security/socialEngineering';
import { PhishingWarning } from '../FirstContactWarning';
import { LinkPreview, extractUrls } from '../LinkPreview';
import { ChatMessage, VoiceNoteData, DocumentAttachment, PollData, StickerData, LocationData, GiftData, CollectibleGiftData, ChecklistData, VideoNoteData, VideoMessageData } from '../../types/messenger';
import { GiftBubble } from './GiftBubble';
import { CollectibleGiftBubble } from './CollectibleGiftBubble';
import { VoiceBubble } from './VoiceBubble';
import { VideoBubble } from './VideoBubble';
import { VideoNoteBubble } from './VideoNoteBubble';
import { VideoMessageBubble } from './VideoMessageBubble';
import { ChatMediaGrid } from './ChatMediaGrid';
import { PollBubble } from './PollBubble';
import { LocationBubble } from './LocationBubble';
import { StickerMedia } from './StickerMedia';
import { ChatChecklist } from './ChatChecklist';
import { MessageHoverActions } from './MessageHoverActions';
import { BotPaymentSheet } from '../bots/BotPaymentSheet';
import { Avatar } from '../../lib/ui';
import { translateText, getUserPreferredLanguage } from '../../lib/translation/translate';
import { secureWipeMessage } from '../../lib/security/secureWipe';
import { markMessageViewed } from '../../lib/messaging/messageLifecycle';
import { dbInstance } from '../../lib/storage/db';
import { PREMIUM_THEMES, EMOJI_OPTIONS } from './constants';
import { ReactionBurst } from '../../lib/ui/ReactionBurst';

interface MessageBubbleProps {
  msg: ChatMessage;
  isMine: boolean;
  groupStart: boolean;
  profile: {
    name: string;
    avatar?: string;
  };
  account: {
    displayName: string;
    avatar?: string;
  };
  theme: typeof PREMIUM_THEMES.default;
  chatId: string;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: React.Dispatch<React.SetStateAction<string | null>>;
  highlightedMsgId: string | null;
  isSearchOpen: boolean;
  searchQuery: string;
  matchingMessages: ChatMessage[];
  activeMatchIndex: number;
  hasWordMatch: boolean;
  isCurrentSearchMatch: boolean;
  isForwardSelecting: boolean;
  forwardSelectedIds: Set<string>;
  editingMsgId: string | null;
  editingText: string;
  setEditingText: (text: string) => void;
  hoverActionsMsgId: string | null;
  setHoverActionsMsgId: React.Dispatch<React.SetStateAction<string | null>>;
  deletingMsgId: string | null;
  isDeleting: boolean;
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
  onOpenThread?: (msgId: string) => void;
  onRetrySend: (messageId: string) => void;
  onAddReaction: (messageId: string, emoji: string) => void;
  onDownloadDocument: (docName: string) => void;
  onSendVoiceNote: (note?: VoiceNoteData) => void;
  onCreatePoll: (poll: PollData) => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onRetractVote: (pollId: string) => void;
  onSendSticker: (sticker: StickerData) => void;
  onSendGif: (gifUrl: string, title?: string) => void;
  onSendLocation: (location: LocationData) => void;
  handleSendAttachmentFromModal: (payload: { text?: string; images?: string[]; document?: DocumentAttachment }) => void;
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
  onMarkViewed: (messageId: string) => void;
  t: TFunction;
}

export const MessageBubble: React.FC<MessageBubbleProps> = React.memo(({
  msg,
  isMine,
  groupStart,
  profile,
  account,
  theme,
  chatId,
  activeReactionMsgId,
  setActiveReactionMsgId,
  highlightedMsgId,
  isSearchOpen,
  searchQuery,
  matchingMessages,
  activeMatchIndex,
  hasWordMatch,
  isCurrentSearchMatch,
  isForwardSelecting,
  forwardSelectedIds,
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
  onUpdateChecklist,
  onSelectReaction,
  onToggleForwardSelect,
  onOpenGift,
  onOpenCollectibleGift,
  onPayInvoice,
  onBotCallback,
  onOpenWebApp,
  onJumpToMessage,
  onOpenThread,
  onRetrySend,
  onAddReaction,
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
  onMarkViewed,
  t,
}) => {
  const { t: tLocal } = useLanguage();

  const formatMsgTime = (msg: ChatMessage): string => {
    if (msg.createdAt) {
      return formatRelativeTime(msg.createdAt, tLocal);
    }
    // Fallback to existing time string for messages without createdAt
    return msg.time;
  };

  const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressFiredRef = useRef(false);
  const pickerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const longPressPosRef = useRef<{ x: number; y: number } | null>(null);
  const hoverActionsTriggerRefs = useRef(new Map<string, { current: HTMLButtonElement | null }>());
  const getHoverActionsTriggerRef = useCallback((messageId: string) => {
    let ref = hoverActionsTriggerRefs.current.get(messageId);
    if (!ref) {
      ref = { current: null };
      hoverActionsTriggerRefs.current.set(messageId, ref);
    }
    return ref;
  }, []);

  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipingMsgId, setSwipingMsgId] = useState<string | null>(null);

  // Burst plays only when this user adds their *first* reaction to the message,
  // not when the count changes or another participant reacts.
  const [reactionBurst, setReactionBurst] = useState<{ emoji: string; key: number } | null>(null);
  const prevMyReactionsRef = useRef<Set<string> | null>(null);
  const reactionBurstKeyRef = useRef(0);
  useEffect(() => {
    const current = new Set(
      (msg.reactions ?? []).filter((reaction) => reaction.fromMe).map((reaction) => reaction.emoji),
    );
    const previous = prevMyReactionsRef.current;
    prevMyReactionsRef.current = current;
    if (!previous) return undefined;
    const added = [...current].find((emoji) => !previous.has(emoji));
    if (!added) return undefined;
    setReactionBurst({ emoji: added, key: ++reactionBurstKeyRef.current });
    const timer = setTimeout(() => setReactionBurst(null), 520);
    return () => clearTimeout(timer);
  }, [msg.reactions]);
  const [viewOnceViewed, setViewOnceViewed] = useState(false);
  const [payInvoiceOpen, setPayInvoiceOpen] = useState(false);
  const [pendingInvoiceMsgId, setPendingInvoiceMsgId] = useState<string | null>(null);
  const swipeOffsetRef = useRef(0);
  const isDraggingRef = useRef(false);
  const swipeTriggeredRef = useRef(false);
  const swipingMsgIdRef = useRef<string | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });

  const isThisSwiping = swipingMsgId === msg.id;
  const currentOffset = isThisSwiping ? swipeOffset : 0;
  const isThresholdReached = currentOffset >= 42;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select, [role="button"]')) return;
    if (isForwardSelecting) {
      pointerStartPosRef.current = null;
      return;
    }
    if (swipingMsgIdRef.current && swipingMsgIdRef.current !== msg.id) {
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
      swipingMsgIdRef.current = null;
      setSwipingMsgId(null);
      isDraggingRef.current = false;
      swipeTriggeredRef.current = false;
    }
    pointerStartPosRef.current = { x: e.clientX, y: e.clientY };
    swipeOffsetRef.current = 0;
    swipeTriggeredRef.current = false;
    isDraggingRef.current = false;
    isLongPressFiredRef.current = false;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      void 0;
    }
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = setTimeout(() => {
      if (!isDraggingRef.current) {
        isLongPressFiredRef.current = true;
        longPressPosRef.current = pointerStartPosRef.current;
        setActiveReactionMsgId(msg.id);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(40);
        }
      }
    }, 400);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointerStartPosRef.current) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return;
    if (isForwardSelecting) return;
    const dx = e.clientX - pointerStartPosRef.current.x;
    const dy = e.clientY - pointerStartPosRef.current.y;
    if (dx > 8 && Math.abs(dx) > Math.abs(dy)) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      isDraggingRef.current = true;
      const maxOffset = 76;
      const dampedOffset = Math.min(maxOffset, Math.max(0, dx * 0.58));
      swipingMsgIdRef.current = msg.id;
      setSwipingMsgId(msg.id);
      swipeOffsetRef.current = dampedOffset;
      setSwipeOffset(dampedOffset);
      if (dampedOffset >= 42 && !swipeTriggeredRef.current) {
        swipeTriggeredRef.current = true;
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(35);
        }
      } else if (dampedOffset < 42 && swipeTriggeredRef.current) {
        swipeTriggeredRef.current = false;
      }
    } else if (Math.abs(dy) > 10 && !isDraggingRef.current) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    const fromInteractiveChild = e.target instanceof Element && e.target.closest('button, a, input, textarea, select, [role="button"]') !== null;
    pointerStartPosRef.current = null;
    if (isLongPressFiredRef.current) {
      isLongPressFiredRef.current = false;
      isDraggingRef.current = false;
      return;
    }
    const swipedMsgId = swipingMsgIdRef.current;
    const finalOffset = swipeOffsetRef.current;
    const wasDragging = isDraggingRef.current;
    if (wasDragging && swipedMsgId === msg.id) {
      const shouldReply = finalOffset >= 42 && !isForwardSelecting && !fromInteractiveChild;
      if (shouldReply) {
        onReplyMessage(msg);
        triggerPinnedToast(`Replying to ${msg.senderId === 'me' ? 'myself' : profile.name}`);
      }
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
      setTimeout(() => {
        swipingMsgIdRef.current = null;
        setSwipingMsgId(null);
      }, 250);
      isDraggingRef.current = false;
      return;
    }
    isDraggingRef.current = false;
    if (fromInteractiveChild) return;
    if (isForwardSelecting) {
      onToggleForwardSelect(msg.id);
      return;
    }
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev.id === msg.id && now - prev.time < 320) {
      onSelectReaction(msg.id, '❤️');
      lastTapRef.current = { id: '', time: 0 };
    } else {
      lastTapRef.current = { id: msg.id, time: now };
    }
  };

  const handlePointerCancel = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartPosRef.current = null;
    if (isDraggingRef.current) {
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
      swipingMsgIdRef.current = null;
      setSwipingMsgId(null);
      isDraggingRef.current = false;
    }
  };

  const handleViewOnceTap = () => {
    if (msg.viewOnce && !msg.viewed && !viewOnceViewed) {
      setViewOnceViewed(true);
      onMarkViewed?.(msg.id);
    }
  };

  const renderMessageStatus = (message: ChatMessage) => {
    const status = message.deliveryStatus ?? (message.isRead ? 'read' : 'sent');
    const isError = status === 'error';
    const isSending = status === 'queued';
    const isDelivered = status === 'delivered';
    const isRead = status === 'read';
    return (
      <span
        className="flex items-center gap-1.5 nova-caption font-mono select-none"
        title={
          isError
            ? t('common.failed')
            : isSending
            ? t('common.sending')
            : isRead || isDelivered
            ? t('common.read')
            : t('common.sent')
        }
      >
        {isError ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRetrySend(message.id);
            }}
            className="flex items-center gap-1 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-color,#ff5d2b)] transition cursor-pointer"
            title={t('common.retry')}
            aria-label={`${t('common.retry')}: ${message.text ?? ''}`}
          >
            <Refresh className="w-3 h-3" />
            <span className="nova-caption">{t('common.retry')}</span>
          </button>
        ) : isSending ? (
          <span className="inline-flex items-center text-[var(--nova-text-muted)] animate-in fade-in duration-150">
            <Clock className="w-3 h-3 animate-pulse" />
            <span className="nova-caption pl-0.5">{t('common.sending')}</span>
          </span>
        ) : (
          <>
            {isRead || isDelivered ? (
              <span
                className={`inline-flex items-center animate-in zoom-in-75 duration-200 font-bold ${isRead ? 'text-sky-400/90' : 'text-[var(--nova-text-secondary)]'}`}
                data-testid="status-checks"
              >
                <CheckCheck2 className="w-3.5 h-3.5 inline-block stroke-[2.5]" />
              </span>
            ) : (
              <span className="inline-flex items-center text-[var(--nova-text-secondary)] animate-in fade-in duration-150">
                <Check className="w-3.5 h-3.5 inline-block stroke-[2]" />
              </span>
            )}
          </>
        )}
      </span>
    );
  };

  const renderMessageMedia = (message: ChatMessage) => {
    const urls = message.images;
    if (!urls?.length) return null;
    const handleOpenLightbox = (u: string[], index: number) => {
      // This would need to be passed as a prop or use context
      console.log('Open lightbox', u, index);
    };
    return (
      <ChatMediaGrid
        urls={urls}
        onOpenLightbox={handleOpenLightbox}
        className="mb-2.5"
        msgId={message.id}
      />
    );
  };

  const highlightMatchedText = (
    text?: string,
    query?: string,
    isActiveMessageMatch?: boolean
  ): React.ReactNode => {
    if (!text) return null;
    if (!query || !query.trim()) return text;
    const q = query.trim().toLowerCase();
    const index = text.toLowerCase().indexOf(q);
    if (index === -1) return text;
    const before = text.substring(0, index);
    const match = text.substring(index, index + q.length);
    const after = text.substring(index + q.length);
    return (
      <>
        {before}
        <mark
          className={
            isActiveMessageMatch
              ? 'bg-gradient-to-r from-[var(--nova-accent-gradient-from)] to-[var(--nova-accent-gradient-to)] text-[var(--nova-on-accent)] font-bold rounded px-1.5 py-0.5 shadow-[0_0_14px_rgba(255,78,24,0.9)] ring-1 ring-[var(--nova-text-primary)] scale-105 inline-block transition-transform duration-200'
              : 'bg-[var(--nova-accent-color,#ff4e18)]/35 text-[var(--nova-text-primary)] font-semibold rounded px-1 py-0.5 border border-[var(--nova-accent-color,#ff4e18)]/40'
          }
        >
          {match}
        </mark>
        {highlightMatchedText(after, query, isActiveMessageMatch)}
      </>
    );
  };

  if (msg.system) {
    return (
      <div
        id={`msg-${msg.id}`}
        data-testid="system-message"
        className={`flex justify-center my-1 ${isDeleting ? 'msg-deleting' : ''}`}
      >
        <span className="px-2.5 py-1 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption text-[var(--nova-text-muted)] text-center max-w-[85%]">
          {msg.text}
        </span>
      </div>
    );
  }

  if (msg.deleted) {
    return (
      <div
        id={`msg-${msg.id}`}
        className={`flex flex-col relative transition-all duration-300 ${
          isMine ? 'items-end' : 'items-start'
        } ${isDeleting ? 'msg-deleting' : ''}`}
      >
        <div className="px-3.5 py-2 rounded-2xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] italic text-[0.8125rem] max-w-[80%]">
          {t('chat.messageDeleted', { defaultValue: 'This message was deleted' })}
          <span className="ml-2 nova-caption not-italic text-[var(--nova-text-muted)]">{formatMsgTime(msg)}</span>
        </div>
      </div>
    );
  }

  return (
    <>
    <div
      id={`msg-${msg.id}`}
      className={`flex flex-col relative transition-all duration-300 ${groupStart ? 'mt-2' : 'mt-0'} ${
        isMine ? 'items-end' : 'items-start'
      } ${isDeleting ? 'msg-deleting' : ''}`}
    >
      {groupStart && (
        <div className={`mb-1 flex items-center ${isMine ? 'justify-end' : 'justify-start'}`}>
          <Avatar
            name={isMine ? account.displayName : profile.name}
            src={isMine ? account.avatar : profile.avatar}
            size="sm"
          />
        </div>
      )}
      {isThisSwiping && currentOffset > 4 && (
        <div
          data-testid="swipe-reply-indicator"
          style={{
            opacity: Math.min(1, currentOffset / 28),
            transform: `translateY(-50%) scale(${Math.min(1.18, 0.6 + currentOffset / 52)})`,
          }}
          className={`absolute left-0 top-1/2 -translate-y-1/2 ${TOUCH_TARGET.base} rounded-full flex items-center justify-center transition-colors pointer-events-none z-0 ${
            isThresholdReached
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/50 ring-2 ring-[var(--nova-border-color)]'
              : 'bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]'
          }`}
        >
          <Reply
            className={`w-4 h-4 transition-transform duration-150 ${
              isThresholdReached ? 'rotate-[-12deg] scale-110' : ''
            }`}
          />
        </div>
      )}
      {isThisSwiping && isThresholdReached && (
        <div
          className="absolute right-0 top-1/2 -translate-y-1/2 -mr-10 w-64 bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-xl p-2 text-xs z-10 pointer-events-none animate-in fade-in slide-in-from-right-2 duration-100"
          style={{ opacity: Math.min(1, (currentOffset - 42) / 30) }}
        >
          <div className="flex items-center gap-1.5 text-[var(--nova-accent-color,#ff4e18)] font-bold mb-1">
            <Reply className="w-3 h-3" />
            <span>Replying to {msg.senderId === 'me' ? 'Yourself' : profile.name}</span>
          </div>
          <p className="text-[var(--nova-text-secondary)] truncate nova-caption">
            {msg.text || (msg.voiceNote ? t('voiceMessage', { defaultValue: `Voice message ${msg.voiceNote.duration}` }) : t('chat.photoAttachment'))}
          </p>
          <div className="mt-1 flex items-center gap-1 nova-caption text-[var(--nova-text-muted)]">
            <X className="w-3 h-3" />
            <span>{t('voiceMemo.releaseToCancel')}</span>
          </div>
        </div>
      )}
      {activeReactionMsgId === msg.id && (
        <>
          <div
            onClick={(e) => {
              e.stopPropagation();
              setActiveReactionMsgId(null);
            }}
            className="fixed inset-0 z-30"
          />
          <div
            onClick={(e) => e.stopPropagation()}
            className={`fixed z-40 flex max-w-[calc(100vw-1rem)] flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 px-2 py-1.5 no-scrollbar shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-2xl animate-in zoom-in-90 fade-in duration-150`}
            style={{ touchAction: 'pan-x' }}
          >
            {EMOJI_OPTIONS.map((emoji) => {
              const isSelected = msg.reactions?.some((r) => r.emoji === emoji && r.fromMe);
              return (
                <button
                  key={emoji}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onSelectReaction(msg.id, emoji)}
                  className={`shrink-0 text-xl p-1 rounded-full hover:scale-135 active:scale-95 transition-transform cursor-pointer relative group ${
                    isSelected ? 'bg-[var(--nova-overlay-strong)] scale-120' : 'hover:bg-[var(--nova-overlay-medium)]'
                  }`}
                  title={`React with ${emoji}`}
                >
                  <span className="select-none">{emoji}</span>
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] absolute -bottom-0.5 left-1/2 -translate-x-1/2 shadow-[0_0_6px_var(--nova-accent-color,#ff4e18)]" />
                  )}
                </button>
              );
            })}
            <div className="mx-0.5 h-4 w-[1px] shrink-0 bg-[var(--nova-overlay-strong)]" />
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onReplyMessage(msg);
                }}
                className="px-2 py-1 rounded-full bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-[var(--nova-text-primary)] flex items-center gap-1 nova-caption font-semibold transition cursor-pointer shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/40 active:scale-95"
                aria-label={t('common.reply')}
                title={t('common.reply')}
              >
                <Reply className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reply</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onPinMessage(msg.id);
                }}
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  msg.isPinned
                    ? 'text-[var(--nova-accent-color,#ff4e18)] bg-[var(--nova-accent-color,#ff4e18)]/20 hover:bg-[var(--nova-accent-color,#ff4e18)]/30'
                    : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
                }`}
                aria-label={msg.isPinned ? 'Unpin message' : 'Pin message'}
                title={msg.isPinned ? 'Unpin message' : 'Pin message'}
              >
                <Pin className={`w-3.5 h-3.5 ${msg.isPinned ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onCopyMessage(msg);
                }}
                className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                aria-label={t('common.copy')}
                title={t('common.copy')}
              >
                {copiedMsgId === msg.id ? (
                  <CheckCheck2 className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onTranslateMessage(msg);
                }}
                disabled={translatingMsgId === msg.id || !msg.text}
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  translatingMsgId === msg.id || !msg.text
                    ? 'text-[var(--nova-text-muted)] cursor-not-allowed opacity-50'
                    : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
                }`}
                aria-label={t('chat.translate', { defaultValue: 'Translate' })}
                title={t('chat.translate', { defaultValue: 'Translate' })}
              >
                {translatingMsgId === msg.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--nova-accent-color)]" />
                ) : (
                  <Language className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onStartForward(msg.id);
                }}
                className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                aria-label={t('a11y.forwardMessage')}
                title={t('a11y.forwardMessage')}
              >
                <ForwardIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
      {isCurrentSearchMatch && (
        <div
          className={`flex items-center gap-1 nova-caption font-bold text-[var(--nova-accent-color,#ff4e18)] mb-1 px-1 animate-in fade-in slide-in-from-top-1 ${
            isMine ? 'justify-end' : 'justify-start'
          }`}
        >
          <span className="bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] px-2 py-0.5 rounded-full shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/40 flex items-center gap-1 tracking-tight font-sans">
            <Search className="w-2.5 h-2.5" />
            Match {activeMatchIndex + 1} of {matchingMessages.length}
          </span>
        </div>
      )}
      {msg.expiresAt && (
        <div className={`nova-caption text-amber-400/80 mb-0.5 px-1 ${isMine ? 'text-right' : 'text-left'}`}>
          ⏱ disappears in {Math.max(0, Math.ceil((msg.expiresAt - Date.now()) / 1000))}s
        </div>
      )}
      {msg.viewOnce && (
        <div className={`nova-caption text-fuchsia-400/90 mb-0.5 px-1 ${isMine ? 'text-right' : 'text-left'}`}>
          👁 view once
        </div>
      )}
      <div className={`flex items-center max-w-full group/row relative ${isMine ? 'justify-end' : 'justify-start'}`}>
        <div
          data-testid={`bubble-${msg.id}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onContextMenu={(e) => {
            e.preventDefault();
            setActiveReactionMsgId(msg.id);
          }}
          style={{
            transform: isThisSwiping ? `translateX(${currentOffset}px)` : 'translateX(0px)',
            transition:
              isThisSwiping && isDraggingRef.current
                ? 'none'
                : 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)',
            touchAction: 'pan-y',
          }}
          className={`relative group touch-manipulation cursor-pointer transition-all duration-150 active:scale-[0.99] ${
            isCurrentSearchMatch
              ? 'ring-2 ring-[var(--nova-accent-color,#ff4e18)] shadow-[0_0_24px_rgba(255,78,24,0.6)] rounded-[20px]'
              : highlightedMsgId === msg.id
              ? 'shadow-[0_0_18px_rgba(255,78,24,0.28)] rounded-[20px]'
              : hasWordMatch
              ? 'ring-1 ring-[var(--nova-accent-color,#ff4e18)]/40 rounded-[20px]'
              : ''
          }`}
        >
          {msg.viewOnce && !msg.viewed && !viewOnceViewed && (
            <div
              onClick={handleViewOnceTap}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleViewOnceTap(); }}}
              tabIndex={0}
              role="button"
              aria-label={t('chat.viewOnce.tapToView', { defaultValue: 'Tap to view once' })}
              className="absolute inset-0 z-10 flex items-center justify-center rounded-[20px] rounded-br-[4px] bg-black/50 backdrop-blur-sm cursor-pointer transition-opacity duration-300"
              style={{ pointerEvents: 'auto' }}
            >
              <div className="text-center p-4">
                <Eye className="${ICON_SIZE.base} text-white/80 mx-auto mb-2" />
                <p className="text-white text-lg font-medium">{t('chat.viewOnce.tapToView', { defaultValue: 'Tap to view once' })}</p>
                <p className="text-white/60 text-sm mt-1">{t('chat.viewOnce.disappearsAfterView', { defaultValue: 'Disappears after viewing' })}</p>
              </div>
              <div className="absolute inset-0 filter blur-[20px] pointer-events-none" aria-hidden="true" />
            </div>
          )}
          <div
            className={`absolute -top-3 ${isMine ? 'left-2' : 'right-2'} z-20 hidden sm:flex items-center gap-0.5 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/95 px-1 py-0.5 shadow-md backdrop-blur-sm opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 transition-opacity`}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              title={t('a11y.replyToMessage')}
              aria-label={t('a11y.replyToMessage')}
              className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onReplyMessage(msg);
              }}
            >
              <Reply className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t('a11y.forwardMessage')}
              aria-label={t('a11y.forwardMessage')}
              className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onStartForward(msg.id);
              }}
            >
              <ForwardIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              ref={(el) => {
                getHoverActionsTriggerRef(msg.id).current = el;
              }}
              title={t('common.more')}
              aria-label={t('chat.messageActions.title', { defaultValue: 'Message actions' })}
              aria-haspopup="menu"
              aria-expanded={hoverActionsMsgId === msg.id}
              className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setHoverActionsMsgId((prev) => (prev === msg.id ? null : msg.id));
              }}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
          <MessageHoverActions
            msg={{
              id: msg.id,
              text: msg.text,
              isPinned: msg.isPinned,
              replyTo: msg.replyTo,
              isSaved: false,
            }}
            isMine={isMine}
            onReply={() => onReplyMessage(msg)}
            onForward={() => onStartForward(msg.id)}
            onPin={() => onPinMessage(msg.id)}
            onCopy={() => onCopyMessage(msg)}
            onEdit={() => onStartEdit(msg)}
            onDelete={() => onDeleteMessage(msg.id, true)}
            onReaction={() => setActiveReactionMsgId(msg.id)}
            onBlock={() => {
              if (!isMine) {
                triggerPinnedToast('User blocked');
              }
            }}
            onSave={() => {
              triggerPinnedToast('Message saved');
            }}
            onReport={() => triggerPinnedToast('Message reported')}
            hasThread={false}
            onOpenThread={() => onOpenThread?.(msg.id)}
            triggerRef={getHoverActionsTriggerRef(msg.id)}
            isOpen={hoverActionsMsgId === msg.id}
            onClose={() => setHoverActionsMsgId(null)}
          />
          {isForwardSelecting && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className={`absolute top-2 ${isMine ? 'right-2' : 'left-2'} z-30 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-150 ${
                forwardSelectedIds.has(msg.id)
                  ? 'bg-[var(--nova-accent-color,#ff4e18)] scale-100'
                  : 'bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)] scale-95'
              }`}
            >
              {forwardSelectedIds.has(msg.id) ? (
                <Check className="w-4 h-4 text-[var(--nova-text-primary)] stroke-[3]" />
              ) : (
                <div className="w-4 h-4 rounded-full border-2 border-[var(--nova-border-strong)]" />
              )}
            </div>
          )}
          {msg.isPinned && (
            <div
              className={`flex items-center gap-1 nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)] mb-1 px-1 ${
                isMine ? 'justify-end' : 'justify-start'
              }`}
            >
              <Pin className="w-2.5 h-2.5 fill-current" />
              <span>{t('common.pinned')}</span>
              {msg.pinnedNote && (
                <span className="opacity-90 font-normal">
                  • {highlightMatchedText(msg.pinnedNote, searchQuery, isCurrentSearchMatch)}
                </span>
              )}
            </div>
          )}
          {isMine ? (
            msg.collectibleGift ? (
              <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} rounded-[20px] rounded-br-[4px] p-2.5 max-w-full shadow-xl ${theme.shadow}`}>
                <CollectibleGiftBubble
                  gift={{
                    id: msg.id,
                    seriesId: msg.collectibleGift.seriesId,
                    serialNumber: msg.collectibleGift.serialNumber,
                    code: msg.collectibleGift.code || '',
                    plan: msg.collectibleGift.plan,
                    claimedBy: msg.collectibleGift.status === 'claimed' ? 'me' : undefined,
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
                  isMine
                />
                <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-1.5 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                  {renderMessageStatus(msg)}
                </div>
              </div>
            ) : msg.gift ? (
              <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} rounded-[20px] rounded-br-[4px] p-2.5 max-w-full shadow-xl ${theme.shadow}`}>
                <GiftBubble
                  gift={msg.gift}
                  isMine
                  busy={false}
                />
                <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-1.5 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                  {renderMessageStatus(msg)}
                </div>
              </div>
            ) : msg.invoice ? (
              <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} rounded-[20px] rounded-br-[4px] p-3 max-w-full shadow-xl ${theme.shadow}`}>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="${TOUCH_TARGET.base} rounded-xl bg-orange-500/10 flex items-center justify-center">
                    <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-[var(--nova-text-primary)]">{msg.invoice.title}</div>
                    <div className="text-xs text-[var(--nova-text-tertiary)]">{msg.invoice.description}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between p-2 bg-[var(--nova-overlay-weak)] rounded-lg border border-[var(--nova-border-subtle)]/50 mb-3">
                  <span className="text-xs text-[var(--nova-text-secondary)]">Сумма</span>
                  <span className="text-sm font-bold text-[var(--nova-text-primary)]">
                    {(msg.invoice.totalAmount / 100).toFixed(2)} {msg.invoice.currency}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingInvoiceMsgId(msg.id);
                    setPayInvoiceOpen(true);
                  }}
                  disabled={!msg.botId}
                  className="w-full py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Оплатить
                </button>
                <div className="flex items-center justify-end nova-caption text-[var(--nova-text-secondary)] mt-1.5 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                  {renderMessageStatus(msg)}
                </div>
              </div>
            ) : msg.sticker ? (
              <div className="relative group/sticker flex flex-col items-end my-1">
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/40 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/60 max-w-xs flex items-center justify-between gap-2"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-bold nova-caption text-[var(--nova-text-primary)] truncate">
                        {msg.replyTo.senderName}
                      </div>
                      <p className="nova-caption truncate text-[var(--nova-text-secondary)] font-normal">
                        {msg.replyTo.text}
                      </p>
                    </div>
                    {onOpenThread && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenThread(msg.replyTo!.id);
                        }}
                        className="flex items-center gap-1 px-2 py-1 nova-caption font-medium text-[var(--nova-accent-color)] hover:text-white hover:bg-[var(--nova-accent-color)]/20 rounded-lg transition shrink-0"
                        aria-label={t('chat.viewThread', { defaultValue: 'View thread' })}
                        title={t('chat.viewThread', { defaultValue: 'View thread' })}
                      >
                        <Reply className="w-3 h-3" />
                        <span className="hidden sm:inline">{t('chat.viewThread', { defaultValue: 'View thread' })}</span>
                      </button>
                    )}
                  </div>
                )}
                <div style={{ width: 120, height: 120 }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
                  <StickerMedia
                    sticker={msg.sticker}
                    className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                    emojiClassName="text-3xl"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md nova-caption text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
                  <span className="font-mono">{formatMsgTime(msg)}</span>
                  {msg.isRead ? (
                    <CheckCheck2 className="w-3.5 h-3.5 inline text-sky-400 stroke-[2.5]" />
                  ) : (
                    <Check className="w-3.5 h-3.5 inline text-[var(--nova-text-secondary)] stroke-[2]" />
                  )}
                </div>
              </div>
            ) : msg.poll ? (
              <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} text-[var(--nova-text-primary)] rounded-[20px] rounded-br-[4px] p-4 max-w-full sm:max-w-md shadow-xl ${theme.shadow}`}>
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-2.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/30 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/50"
                  >
                    <div className="font-bold nova-caption text-[var(--nova-text-primary)] truncate">
                      {msg.replyTo.senderName}
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                <PollBubble
                  poll={msg.poll}
                  onVote={onVotePoll}
                  onRetractVote={onRetractVote}
                />
                <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-2 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                  {msg.isRead ? (
                    <CheckCheck2 className="w-3.5 h-3.5 text-sky-400 stroke-[2.5]" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[var(--nova-text-secondary)] stroke-[2]" />
                  )}
                </div>
              </div>
            ) : msg.checklist ? (
              <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} text-[var(--nova-text-primary)] rounded-[20px] rounded-br-[4px] p-4 max-w-full sm:max-w-md shadow-xl ${theme.shadow}`}>
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-2.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/30 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/50"
                  >
                    <div className="font-bold nova-caption text-[var(--nova-text-primary)] truncate">
                      {msg.replyTo.senderName}
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                <ChatChecklist
                  checklist={msg.checklist}
                  editable={msg.senderId === 'me'}
                  onToggle={(itemId, checked) => {
                    if (msg.checklist) {
                      const updatedChecklist = {
                        ...msg.checklist,
                        items: msg.checklist.items.map((item) =>
                          item.id === itemId ? { ...item, checked } : item,
                        ),
                      };
                      onUpdateChecklist?.(msg.id, updatedChecklist);
                    }
                  }}
                />
                <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-2 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                  {msg.isRead ? (
                    <CheckCheck2 className="w-3.5 h-3.5 text-sky-400 stroke-[2.5]" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[var(--nova-text-secondary)] stroke-[2]" />
                  )}
                </div>
              </div>
            ) : msg.location ? (
              <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} text-[var(--nova-text-primary)] rounded-[20px] rounded-br-[4px] p-3 max-w-full sm:max-w-sm shadow-xl ${theme.shadow}`}>
                <LocationBubble location={msg.location} />
                <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-2 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                  {msg.isRead ? (
                    <CheckCheck2 className="w-3.5 h-3.5 text-sky-400 stroke-[2.5]" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[var(--nova-text-secondary)] stroke-[2]" />
                  )}
                </div>
              </div>
            ) : msg.voiceNote ? (
              <VoiceBubble
                msg={msg}
                isMe={true}
                onReplyMessage={onReplyMessage}
                onJumpToMessage={onJumpToMessage}
                onRetrySend={onRetrySend}
                t={t}
                theme={theme}
              />
            ) : msg.videoNote ? (
              <VideoNoteBubble
                msg={msg}
                isMe={true}
                onReplyMessage={onReplyMessage}
                onJumpToMessage={onJumpToMessage}
                onRetrySend={onRetrySend}
                t={t}
                theme={theme}
              />
            ) : msg.videoMessage ? (
              <VideoMessageBubble
                msg={msg}
                isMe={true}
                onReplyMessage={onReplyMessage}
                onJumpToMessage={onJumpToMessage}
                onRetrySend={onRetrySend}
                t={t}
                theme={theme}
                onAddReaction={onAddReaction}
              />
            ) : msg.document ? (
              <div className={`bg-gradient-to-r ${theme.grad} text-[var(--nova-on-accent)] rounded-[20px] rounded-br-[4px] px-3.5 py-2.5 max-w-[82%] shadow-lg ${theme.shadow} text-[0.8125rem] leading-relaxed`}>
                {msg.forwardedFrom && (
                  <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] nova-caption text-[var(--nova-text-secondary)]">
                    <ForwardIcon className="w-2.5 h-2.5 text-[var(--nova-text-secondary)]" />
                    <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
                  </div>
                )}
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/35"
                    title={t('chat.replyingTo')}
                  >
                    <div className="font-bold nova-caption text-[var(--nova-text-primary)] flex items-center gap-1">
                      <Reply className="w-2.5 h-2.5" />
                      <span>{msg.replyTo.senderName}</span>
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                {renderMessageMedia(msg)}
                {(() => {
                  const doc = msg.document as DocumentAttachment | undefined;
                  if (!doc) return null;
                  return (
                    <div className="flex items-center gap-3 p-3 bg-black/25 rounded-2xl border border-[var(--nova-border-subtle)] mb-2">
                      <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--nova-text-primary)]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{doc.name}</p>
                        <p className="nova-caption text-[var(--nova-text-secondary)] mt-0.5">{doc.size}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDownloadDocument(doc.name)}
                        className="p-1.5 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] transition cursor-pointer active:scale-95"
                        title={t('a11y.downloadDocument')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })()}
                {editingMsgId === msg.id ? (
                  <div className="flex w-full min-w-0 max-w-full flex-col gap-2">
                    <textarea
rows={Math.min(3, Math.max(1, editingText.split('\n').length))}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          onSaveEdit();
                        }
                        if (e.key === 'Escape') onCancelEdit();
                      }}
                      className="w-full min-w-0 resize-none break-words rounded-lg bg-black/25 px-2 py-1.5 nova-caption leading-relaxed text-[var(--nova-text-primary)] outline-none focus:outline-none focus:ring-0 max-h-48 overflow-y-auto"
                      autoFocus
                    />
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveEdit();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-[var(--nova-text-primary)] nova-caption font-semibold transition-all active:scale-95 shadow-sm shadow-[var(--nova-accent-color,#ff4e18)]/30"
                      >
                        {t('common.save')}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCancelEdit();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] nova-caption font-semibold transition-all active:scale-95"
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 select-text"
                    onContextMenu={(e) => {
                      const selection = window.getSelection();
                      if (selection && selection.toString().trim()) {
                        e.preventDefault();
                        const range = selection.getRangeAt(0);
                        const rect = range.getBoundingClientRect();
                        // Text selection would be handled by parent
                      }
                    }}
                  >
                    {isSearchOpen && searchQuery.trim().length > 0
                      ? highlightMatchedText(msg.text ?? '', searchQuery, isCurrentSearchMatch)
                      : renderMarkdown({ text: msg.text ?? '' })}
                    {msg.editedAt && (
                      <span className="ml-1.5 nova-caption italic text-[var(--nova-text-secondary)]">
                        {t('chat.edited')}
                      </span>
                    )}
                    {translationResult?.msgId === msg.id && translationResult.translatedText && (
                      <div className="mt-2 p-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)]/10 border border-[var(--nova-accent-color,#ff4e18)]/30 animate-in fade-in slide-in-from-top-1">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Language className="w-3 h-3 text-[var(--nova-accent-color,#ff4e18)]" />
                          <span className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)]">
                            {t('chat.translation', { defaultValue: 'Translation' })}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTranslationResult(null);
                              triggerPinnedToast('Translation dismissed');
                            }}
                            className="ml-auto p-0.5 text-[var(--nova-text-secondary)] hover:text-white rounded transition cursor-pointer"
                            title={t('common.dismiss', { defaultValue: 'Dismiss' })}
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
                    {!isMine && msg.text && !msg.system && !dismissedPhishingWarnings.has(msg.id) && (() => {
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
                <div className="flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-secondary)] mt-1.5 font-medium select-none">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onReplyMessage(msg);
                      }}
                      className="min-h-6 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--nova-overlay-medium)] cursor-pointer transition active:scale-90"
                      title={t('common.reply')}
                    >
                      <Reply className="w-2.5 h-2.5" />
                      <span className="nova-caption">Reply</span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartEdit(msg);
                      }}
                      className="min-h-6 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--nova-overlay-medium)] cursor-pointer transition active:scale-90"
                      title={t('chat.messageActions.edit')}
                    >
                      <Pencil className="w-2.5 h-2.5" />
                      <span className="nova-caption">{t('chat.messageActions.edit')}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="nova-caption text-[var(--nova-text-secondary)] font-mono">{formatMsgTime(msg)}</span>
                    {renderMessageStatus(msg)}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`bg-gradient-to-r ${theme.grad} text-[var(--nova-on-accent)] rounded-[20px] rounded-br-[4px] px-4 py-2.5 max-w-[82%] shadow-lg ${theme.shadow} text-[0.8125rem] leading-relaxed`}>
                {msg.forwardedFrom && (
                  <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] nova-caption text-[var(--nova-text-secondary)]">
                    <ForwardIcon className="w-2.5 h-2.5 text-[var(--nova-text-secondary)]" />
                    <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
                  </div>
                )}
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-black/25 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/35"
                    title={t('chat.replyingTo')}
                  >
                    <div className="font-bold nova-caption text-[var(--nova-text-primary)] flex items-center gap-1">
                      <Reply className="w-2.5 h-2.5" />
                      <span>{msg.replyTo.senderName}</span>
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                {renderMessageMedia(msg)}
                    {(() => {
                      const doc = msg.document as DocumentAttachment | undefined;
                      if (!doc) return null;
                      return (
                        <div className="flex items-center gap-3 p-3 bg-black/25 rounded-2xl border border-[var(--nova-border-subtle)] mb-2">
                      <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--nova-text-primary)]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{doc.name}</p>
                        <p className="nova-caption text-[var(--nova-text-secondary)] mt-0.5">{doc.size}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDownloadDocument(doc.name)}
                        className="p-1.5 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] transition cursor-pointer active:scale-95"
                        title={t('a11y.downloadDocument')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })()}
                {editingMsgId === msg.id ? (
                  <div className="flex w-full min-w-0 max-w-full flex-col gap-2">
                    <textarea
rows={Math.min(3, Math.max(1, editingText.split('\n').length))}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          onSaveEdit();
                        }
                        if (e.key === 'Escape') onCancelEdit();
                      }}
                      className="w-full min-w-0 resize-none break-words rounded-lg bg-black/25 px-2 py-1.5 nova-caption leading-relaxed text-[var(--nova-text-primary)] outline-none focus:outline-none focus:ring-0 max-h-48 overflow-y-auto"
                      autoFocus
                    />
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveEdit();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-[var(--nova-text-primary)] nova-caption font-semibold transition-all active:scale-95 shadow-sm shadow-[var(--nova-accent-color,#ff4e18)]/30"
                      >
                        {t('common.save')}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCancelEdit();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] nova-caption font-semibold transition-all active:scale-95"
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 select-text"
                    onContextMenu={(e) => {
                      const selection = window.getSelection();
                      if (selection && selection.toString().trim()) {
                        e.preventDefault();
                        const range = selection.getRangeAt(0);
                        const rect = range.getBoundingClientRect();
                        // Text selection would be handled by parent
                      }
                    }}
                  >
                    {isSearchOpen && searchQuery.trim().length > 0
                      ? highlightMatchedText(msg.text ?? '', searchQuery, isCurrentSearchMatch)
                      : renderMarkdown({ text: msg.text ?? '' })}
                    {msg.editedAt && (
                      <span className="ml-1.5 nova-caption italic text-[var(--nova-text-secondary)]">
                        {t('chat.edited')}
                      </span>
                    )}
                    {translationResult?.msgId === msg.id && translationResult.translatedText && (
                      <div className="mt-2 p-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)]/10 border border-[var(--nova-accent-color,#ff4e18)]/30 animate-in fade-in slide-in-from-top-1">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Language className="w-3 h-3 text-[var(--nova-accent-color,#ff4e18)]" />
                          <span className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)]">
                            {t('chat.translation', { defaultValue: 'Translation' })}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTranslationResult(null);
                              triggerPinnedToast('Translation dismissed');
                            }}
                            className="ml-auto p-0.5 text-[var(--nova-text-secondary)] hover:text-white rounded transition cursor-pointer"
                            title={t('common.dismiss', { defaultValue: 'Dismiss' })}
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
                    {!isMine && msg.text && !msg.system && !dismissedPhishingWarnings.has(msg.id) && (() => {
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
                <div className="flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-secondary)] mt-1.5 font-medium select-none">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onReplyMessage(msg);
                      }}
                      className="min-h-6 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--nova-overlay-medium)] cursor-pointer transition active:scale-90"
                      title={t('common.reply')}
                    >
                      <Reply className="w-2.5 h-2.5" />
                      <span className="nova-caption">Reply</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="nova-caption text-[var(--nova-text-secondary)] font-mono">{formatMsgTime(msg)}</span>
                    {renderMessageStatus(msg)}
                  </div>
                </div>
              </div>
            )
          ) : (
            msg.collectibleGift ? (
              <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-2.5 max-w-full shadow-xl shadow-black/40">
                <CollectibleGiftBubble
                  gift={{
                    id: msg.id,
                    seriesId: msg.collectibleGift.seriesId,
                    serialNumber: msg.collectibleGift.serialNumber,
                    code: msg.collectibleGift.code || '',
                    plan: msg.collectibleGift.plan,
                    claimedBy: msg.collectibleGift.status === 'claimed' ? 'other' : undefined,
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
                  isMine={false}
                  onOpen={msg.collectibleGift.status === 'unclaimed' && msg.collectibleGift.code ? () => void onOpenCollectibleGift(msg) : undefined}
                />
                <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-1.5 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                </div>
              </div>
            ) : msg.gift ? (
              <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-2.5 max-w-full shadow-xl shadow-black/40">
                <GiftBubble
                  gift={msg.gift}
                  isMine={false}
                  busy={false}
                  onOpen={() => void onOpenGift(msg)}
                />
                <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-1.5 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                </div>
              </div>
              ) : msg.invoice ? (
                <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-3 max-w-full shadow-xl shadow-black/40">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="${TOUCH_TARGET.base} rounded-xl bg-orange-500/10 flex items-center justify-center">
                    <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-[var(--nova-text-primary)]">{msg.invoice.title}</div>
                    <div className="text-xs text-[var(--nova-text-tertiary)]">{msg.invoice.description}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between p-2 bg-[var(--nova-overlay-weak)] rounded-lg border border-[var(--nova-border-subtle)]/50 mb-3">
                  <span className="text-xs text-[var(--nova-text-secondary)]">Сумма</span>
                  <span className="text-sm font-bold text-[var(--nova-text-primary)]">
                    {(msg.invoice.totalAmount / 100).toFixed(2)} {msg.invoice.currency}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingInvoiceMsgId(msg.id);
                    setPayInvoiceOpen(true);
                  }}
                  disabled={!msg.botId}
                  className="w-full py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Оплатить
                </button>
                <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-1.5 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                </div>
              </div>
            ) : msg.sticker ? (
              <div className="relative group/sticker flex flex-col items-start my-1">
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-medium)] border-l-2 border-[var(--nova-accent-color)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)] max-w-xs"
                  >
                    <div className="font-bold nova-caption text-[var(--nova-accent-color)] truncate">
                      {msg.replyTo.senderName}
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                <div style={{ width: 120, height: 120 }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
                  <StickerMedia
                    sticker={msg.sticker}
                    className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                    emojiClassName="text-3xl"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md nova-caption text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
                  <span className="font-mono">{formatMsgTime(msg)}</span>
                </div>
              </div>
            ) : msg.poll ? (
              <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-4 max-w-full sm:max-w-md shadow-xl shadow-black/40">
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-2.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)]"
                  >
                    <div className="font-bold nova-caption text-[var(--nova-accent-color)] truncate">
                      {msg.replyTo.senderName}
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                <PollBubble
                  poll={msg.poll}
                  onVote={onVotePoll}
                  onRetractVote={onRetractVote}
                />
                <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-2 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                </div>
              </div>
            ) : msg.location ? (
              <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-3 max-w-full sm:max-w-sm shadow-xl shadow-black/40">
                <LocationBubble location={msg.location} />
                <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-2 font-mono">
                  <span>{formatMsgTime(msg)}</span>
                </div>
              </div>
            ) : (
              <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] rounded-[20px] rounded-tl-[4px] p-3.5 max-w-full shadow-md shadow-black/40 text-[0.8125rem] leading-relaxed">
                {msg.forwardedFrom && (
                  <div className="mb-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color,#ff4e18)]/70 nova-caption text-[var(--nova-text-muted)]">
                    <ForwardIcon className="w-2.5 h-2.5 text-[var(--nova-accent-color,#ff4e18)]/70" />
                    <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
                  </div>
                )}
                {msg.replyTo && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToMessage(msg.replyTo!.id);
                    }}
                    className="mb-2 pl-2.5 pr-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color,#ff4e18)] text-xs cursor-pointer select-none transition hover:bg-[var(--nova-overlay-medium)]"
                    title={t('chat.replyingTo')}
                  >
                    <div className="font-bold nova-caption text-[var(--nova-accent-color,#ff4e18)] flex items-center gap-1">
                      <Reply className="w-2.5 h-2.5" />
                      <span>{msg.replyTo.senderName}</span>
                    </div>
                    <p className="nova-caption truncate text-[var(--nova-text-secondary)] mt-0.5 font-normal">
                      {msg.replyTo.text}
                    </p>
                  </div>
                )}
                {renderMessageMedia(msg)}
                {msg.voiceNote && (
                  <VoiceBubble
                    msg={msg}
                    isMe={false}
                    onReplyMessage={onReplyMessage}
                    onJumpToMessage={onJumpToMessage}
                    activeReactionMsgId={activeReactionMsgId}
                    setActiveReactionMsgId={setActiveReactionMsgId}
                    t={t}
                    theme={theme}
                  />
                )}
                {msg.videoNote && (
                  <VideoNoteBubble
                    msg={msg}
                    isMe={false}
                    onReplyMessage={onReplyMessage}
                    onJumpToMessage={onJumpToMessage}
                    activeReactionMsgId={activeReactionMsgId}
                    setActiveReactionMsgId={setActiveReactionMsgId}
                    t={t}
                    theme={theme}
                  />
                )}
                {msg.videoMessage && (
                  <VideoMessageBubble
                    msg={msg}
                    isMe={false}
                    onReplyMessage={onReplyMessage}
                    onJumpToMessage={onJumpToMessage}
                    activeReactionMsgId={activeReactionMsgId}
                    setActiveReactionMsgId={setActiveReactionMsgId}
                    t={t}
                    theme={theme}
                    onAddReaction={onAddReaction}
                  />
                )}
                {(() => {
                  const doc = msg.document;
                  if (!doc) return null;
                  return (
                    <div className="flex items-center gap-3 p-3 bg-[var(--nova-overlay-weak)] rounded-2xl border border-[var(--nova-border-subtle)] mb-2">
                      <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--nova-accent-color,#ff4e18)]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{doc.name}</p>
                        <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">{doc.size}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDownloadDocument(doc.name)}
                        className="p-1.5 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:scale-95"
                        title={t('a11y.downloadDocument')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })()}
                {msg.text && (
                  <div className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                    {isSearchOpen && searchQuery.trim().length > 0
                      ? highlightMatchedText(msg.text ?? '', searchQuery, isCurrentSearchMatch)
                      : renderMarkdown({ text: msg.text ?? '' })}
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
                      onClick={(e) => {
                        e.stopPropagation();
                        onReplyMessage(msg);
                      }}
                      className="min-h-6 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text)] flex items-center gap-1 py-0.5 px-1.5 rounded-md hover:bg-[var(--nova-overlay-weak)] cursor-pointer transition active:scale-90"
                      title={t('chat.replyToMessage')}
                    >
                      <Reply className="w-3 h-3" />
                      <span className="nova-caption font-semibold">Reply</span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveReactionMsgId((curr) => (curr === msg.id ? null : msg.id));
                      }}
                      className="min-w-6 min-h-6 text-[var(--nova-text-muted)] hover:text-rose-400 p-1 rounded-md hover:bg-[var(--nova-overlay-weak)] transition active:scale-90 cursor-pointer"
                      title={t('a11y.addReaction')}
                    >
                      <Heart className="w-3 h-3" />
                    </button>
                  </div>
                  <span>{formatMsgTime(msg)}</span>
                </div>
              </div>
            )
          )}
          {msg.reactions && msg.reactions.length > 0 && (
            <div
              className={`flex items-center gap-1.5 -mt-2.5 relative z-10 animate-in zoom-in-90 fade-in duration-150 ${
                isMine ? 'justify-end pr-2' : 'justify-start pl-2'
              }`}
            >
              {msg.reactions.map((r, i) => (
                <button
                  key={i}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectReaction(msg.id, r.emoji);
                  }}
                  className={`relative flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs transition-all duration-200 cursor-pointer active:scale-90 shadow-lg ${
                    r.fromMe
                      ? 'bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color,#ff4e18)]/70 text-[var(--nova-text-primary)] font-bold ring-1 ring-[var(--nova-accent-color,#ff4e18)]/40 shadow-[var(--nova-accent-color,#ff4e18)]/25'
                      : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-high)]'
                  }`}
                >
                  {reactionBurst?.emoji === r.emoji && <ReactionBurst key={reactionBurst.key} />}
                  <span>{r.emoji}</span>
                  <span className="nova-caption opacity-75">{r.count}</span>
                </button>
              ))}
            </div>
          )}
          {msg.botKeyboard && msg.botKeyboard.length > 0 && msg.botId && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => {}}
                className="text-[var(--nova-text-muted)]"
              >
                Bot keyboard placeholder
              </button>
            </div>
          )}
        </div>
      </div>
    </div>

    {payInvoiceOpen && pendingInvoiceMsgId === msg.id && msg.invoice && msg.botId && (
      <BotPaymentSheet
        isOpen={payInvoiceOpen}
        onClose={() => {
          setPayInvoiceOpen(false);
          setPendingInvoiceMsgId(null);
        }}
        onPaymentComplete={(amount, currency) => {
          setPayInvoiceOpen(false);
          setPendingInvoiceMsgId(null);
          onPayInvoice(msg);
        }}
        invoice={{
          title: msg.invoice.title,
          description: msg.invoice.description,
          currency: msg.invoice.currency,
          totalAmount: msg.invoice.totalAmount,
          payload: msg.invoice.payload,
          botName: msg.senderName ?? '',
        }}
      />
    )}
    </>
  );
});

export default MessageBubble;