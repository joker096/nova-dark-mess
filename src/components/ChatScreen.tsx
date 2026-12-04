import React, { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback, useOptimistic, startTransition } from 'react';
import {
  createPortal } from 'react-dom';
import { useWheelScroll } from '../lib/ui/useWheelScroll';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { useLiveRegion } from '../lib/accessibility';
import { useNativeNotifications, notifyUnreadCountChanged } from '../hooks/useTauriTray';
import { IconArrowBackUp as Reply, IconArrowForward as Forward, IconArrowLeft as ArrowLeft, IconBell as Bell, IconCamera as Camera, IconChartBar as BarChart2, IconCheck as Check, IconChecks as CheckCheck2, IconChevronDown as ChevronDown, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconChevronUp as ChevronUp, IconClock as Clock, IconCopy as Copy, IconDots as MoreHorizontal, IconDownload as Download, IconEye as Eye, IconFileText as FileText, IconFlag as Flag, IconGift as Gift, IconHeart as Heart, IconLanguage as Language, IconLoader2 as Loader2, IconLock as Lock, IconMapPin as MapPin, IconMicrophone as Mic, IconMoodSmile as MoodSmile, IconPalette as Palette, IconPaperclip as Paperclip, IconPencil as Pencil, IconPhoto as ImageIcon, IconPhone as Phone, IconPin as Pin, IconPinnedOff as PinOff, IconRefresh as Refresh, IconRobot as Bot, IconRotate as Rotate, IconSearch as Search, IconSend as Send, IconShieldCheck as ShieldCheck, IconShieldExclamation as ShieldExclamation, IconSparkles as Sparkles, IconUserMinus as UserMinus, IconUsers as Users, IconVideo as Video, IconVolumeOff as VolumeX, IconX as X, IconAward } from '@tabler/icons-react';
import {
  CONVERSATION_HISTORIES,
  appendConversationHistory,
  CONTACT_PROFILES,
  KATIE_SHARED_MEDIA,
  MOCK_CHATS,
  loadCreatedGroups,
  registerCreatedGroups,
  saveCreatedGroups} from '../data/mockMessengerData';
import { LinkPreview, extractUrls } from './LinkPreview';
import { ChatMessage, VoiceNoteData, VideoNoteData, DocumentAttachment, PollData, StickerData, LocationData, GiftData, GiftPlanId, CollectibleGiftData } from '../types/messenger';
import {
  encodeGiftMessage,
  markGiftMessage,
  decodeGiftMessage,
  decodeGiftClaimed,
  getGiftPlan,
  decodeCollectibleGiftMessage,
} from '../lib/gifts';
import { purchasePremiumGiftCode, activatePremiumLicense } from '../lib/premium';
import { translateText, getUserPreferredLanguage } from '../lib/translation/translate';
import type { BotCommand, BotMessageEdit, BotOutgoingMessage } from '../lib/bots/types';
import { BotSession } from '../lib/bots/session';
import { identityPrivateKeys } from '../lib/crypto/identity';
import { bufferToBase64 } from '../lib/crypto/aes';
import { ChatMediaGrid } from './chat/ChatMediaGrid';

import { ChatThemePicker } from './chat/ChatThemePicker';
import MediaLightbox from './chat/MediaLightbox';

import {
  loadBotGroupPeers,
  registerBotGroupPeer,
  syncBotGroupPeers,
  unregisterBotGroupPeer} from '../lib/bots/groupPeers';
import type { MessageSink } from '../lib/bots/runtime';
import { HttpMessageSink } from '../lib/bots/httpSink';
import { BOT_REPORT_REASONS, recordBotReport, type BotReportReason } from '../lib/bots/reports';


import { VirtualizedList } from './VirtualizedList';
import { LazyMedia } from './LazyMedia';
import { MessageInlineKeyboard } from './MessageInlineKeyboard';
import { CommandMenu } from './chat/CommandMenu';
import { ChatTextInput, type ChatTextInputHandle } from './chat/ChatTextInput';
import { ChatHeader } from './chat/ChatHeader';
import { FirstContactWarning, PhishingWarning } from './FirstContactWarning';
import { analyzeMessageForPhishing } from '../lib/security/socialEngineering';
import { PollBubble } from './chat/PollBubble';
import { LocationBubble } from './chat/LocationBubble';
import { VideoMessageBubble } from './chat/VideoMessageBubble';
import { VideoNoteBubble } from './chat/VideoNoteBubble';
import { AttachmentBubble } from './chat/AttachmentBubble';
import { StickerMedia } from './chat/StickerMedia';
import { StickerPickerDrawer } from './chat/StickerPickerDrawer';
import { CollectibleGiftBubble } from './chat/CollectibleGiftBubble';
import ReactionPicker from './chat/ReactionPicker';
import { ReactionNotificationsPanel } from './notifications';
import { LocationPickerModal } from './LocationPickerModal';
import { MessageHoverActions } from './chat/MessageHoverActions';
import { getOccasionEffect } from './chat/OccasionEffect';
import { COMPOSER_BUTTON, COMPOSER_ZINDEX } from '../lib/ui/composerSizes';
import { haptics } from '../lib/ui/haptics';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';

// Heavy components - lazy loaded to reduce ChatScreen chunk size
const VoiceMemoInput = React.lazy(() => import('./VoiceMemoInput').then(m => ({ default: m.VoiceMemoInput })));
const VideoMemoInput = React.lazy(() => import('./VideoMemoInput').then(m => ({ default: m.VideoMemoInput })));
const VideoMessageInput = React.lazy(() => import('./VideoMessageInput').then(m => ({ default: m.VideoMessageInput })));
const PhotoEditor = React.lazy(() => import('./PhotoEditor').then(m => ({ default: m.PhotoEditor })));
const AIAssistant = React.lazy(() => import('./AIAssistant').then(m => ({ default: m.AIAssistant })));
const FileSelectionModal = React.lazy(() => import('./FileSelectionModal').then(m => ({ default: m.FileSelectionModal })));
const PollCreateModal = React.lazy(() => import('./PollCreateModal').then(m => ({ default: m.PollCreateModal })));
const MiniAppIframe = React.lazy(() => import('./MiniAppIframe').then(m => ({ default: m.MiniAppIframe })));
const StickerPickerDrawer = React.lazy(() => import('./chat/StickerPickerDrawer').then(m => ({ default: m.StickerPickerDrawer })));
const GiftPickerModal = React.lazy(() => import('./chat/GiftPickerModal').then(m => ({ default: m.GiftPickerModal })));
const CollectibleGiftPicker = React.lazy(() => import('./chat/CollectibleGiftPicker').then(m => ({ default: m.CollectibleGiftPicker })));

// Per-chat reading position kept for the session so returning to a chat (back
// navigation, tab switch, deep link) restores the message the user was reading.
const CHAT_SCROLL_STORAGE_KEY = (chatId: string) => `nova:chat-scroll:${chatId}`;
const OccasionEffect = React.lazy(() => import('./chat/OccasionEffect').then(m => ({ default: m.OccasionEffect })));
const LocationPickerModal = React.lazy(() => import('./LocationPickerModal').then(m => ({ default: m.LocationPickerModal })));
const SharedMediaSection = React.lazy(() => import('./SharedMediaSection').then(m => ({ default: m.SharedMediaSection })));
const ChatMediaGrid = React.lazy(() => import('./chat/ChatMediaGrid').then(m => ({ default: m.ChatMediaGrid })));
const VoiceBubble = React.lazy(() => import('./chat/VoiceBubble').then(m => ({ default: m.VoiceBubble })));
const GiftBubble = React.lazy(() => import('./chat/GiftBubble').then(m => ({ default: m.GiftBubble })));
const BotPaymentSheet = React.lazy(() => import('./bots/BotPaymentSheet').then(m => ({ default: m.BotPaymentSheet })));
const DoodleBackground = React.lazy(() => import('./DoodleBackground').then(m => ({ default: m.DoodleBackground })));
const PollBubble = React.lazy(() => import('./chat/PollBubble').then(m => ({ default: m.PollBubble })));
const StickerMedia = React.lazy(() => import('./chat/StickerMedia').then(m => ({ default: m.StickerMedia })));
const CollectibleGiftBubble = React.lazy(() => import('./chat/CollectibleGiftBubble').then(m => ({ default: m.CollectibleGiftBubble })));
const ReactionPicker = React.lazy(() => import('./chat/ReactionPicker').then(m => ({ default: m.ReactionPicker })));
const ReactionNotificationsPanel = React.lazy(() => import('./notifications').then(m => ({ default: m.ReactionNotificationsPanel })));
const MessageHoverActions = React.lazy(() => import('./chat/MessageHoverActions').then(m => ({ default: m.MessageHoverActions })));

// Lazy-loaded modals/overlays - only loaded when needed (heaviest components)
const VideoCallOverlay = React.lazy(() => import('./VideoCallOverlay').then(m => ({ default: m.VideoCallOverlay })));
const GroupVideoCallOverlay = React.lazy(() => import('./GroupVideoCallOverlay').then(m => ({ default: m.GroupVideoCallOverlay })));
const WallpaperSettingsModal = React.lazy(() => import('./WallpaperSettingsModal').then(m => ({ default: m.WallpaperSettingsModal })));
const ScheduleMessageModal = React.lazy(() => import('./ScheduleMessageModal').then(m => ({ default: m.ScheduleMessageModal })));
import {
  isNotificationsEnabled,
  setNotificationsEnabledForChannel} from '../lib/social/channelSubscriptions';
import { renderMarkdown } from '../lib/markdown';
import { suggestSmartReplies } from '../lib/chat/smartReplies';
import {
  getSavedMessages,
  saveMessage,
  unsaveMessage,
  isSaved,
} from '../lib/messaging/savedMessages';
import { markMessageViewed } from '../lib/messaging/messageLifecycle';
import { ACCENT_COLORS, applyAccentColor } from '../lib/ui/appearance';
import { useSettings } from '../context/SettingsContext';
import { Avatar } from '../lib/ui';
import { useAccount } from '../hooks/useAccount';
import {
  MEDIA_PREFERENCES_EVENT,
  loadMediaPreferences,
  resolveStickerSize,
  type MediaPreferences} from '../lib/ui/mediaPreferences';
import { secureWipeMessage } from '../lib/security/secureWipe';
import { getDraft, setDraft, clearDraft } from '../lib/messaging/drafts';
import { dbInstance } from '../lib/storage/db';
import {
  WALLPAPER_OPTIONS,
  WALLPAPER_STORAGE_KEY,
  WALLPAPER_INTENSITY_KEY,
  WallpaperId} from '../data/wallpapers';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';
import { usePremium } from '../hooks/usePremium';
import { P2PMediaCall, MediaCallMode, MediaCallStatus } from '../lib/p2p/mediaCall';
import { GroupCallManager, GroupCallStatus } from '../lib/p2p/groupCall';
import { P2PSignalingClient } from '../lib/p2p/signaling';
import { resolveSignalingUrl, resolveTurnServers } from '../lib/p2p/signalingConfig';
import { loadPrivacyPrefs } from '../lib/network/privacyMode';
import { GroupChatManager, type GroupPayload } from '../lib/p2p/groupManager';
import { wrapGroupPayload } from '../lib/p2p/groupWire';
import { RoomDataChannel, isRoomChannelSupported } from '../lib/p2p/roomChannel';
import type { FileTransferMessage } from '../lib/p2p/fileTransfer';
import { getOrCreateGroupInvite, regenerateGroupInviteToken, buildGroupInviteLink } from '../lib/social/groupInvites';
import { setContactBlocked } from '../lib/social/socialPrivacy';
import {
  getGroupMembership,
  loadJoinRequests,
  setGroupMembership,
  setJoinRequestStatus,
  upsertJoinRequest,
  type GroupJoinRequest,
  type GroupMembership} from '../lib/social/groupJoinRequests';
import {
  ensureGroupRoles,
  getMemberRole,
  isGroupAdmin,
  loadGroupRoles,
  mergeGroupRoles,
  removeMemberRole,
  setMemberRole,
  type GroupRoles} from '../lib/social/groupRoles';
import { FileTransferManager } from '../lib/p2p/fileTransfer';
import { ReceiptManager, type ReceiptSignal } from '../lib/p2p/receipts';
import { enqueueJoinPayload, JOIN_REQUESTS_CHANGED_EVENT } from '../lib/social/joinRequestRelay';
import { getThreadMessages, getReplyCount, hasReplies } from '../lib/messaging/threads';
import { editMessage } from '../lib/messaging/messageLifecycle';
import { markChatRead } from '../lib/messaging/unread';
import { playSound, vibrate } from '../lib/notifications/sounds';
import { useToast } from '../lib/ui/NovaToast';
import type { PeerKeyChange } from '../lib/security/peerKeyJournal';

interface ChatScreenProps {
  chatId: string;
  onBack: () => void;
  onOpenProfile: () => void;
  /**
   * Id of the bot this chat is with, if any. Used to render the bot badge
   * and the slash-command menu (docs/bots-roadmap.md §B2).
   */
  botId?: string;
  /** Commands advertised by the bot in this chat, if any. */
  botCommands?: BotCommand[];
  /** Pending /start payload from a nova://bot/<id>?start=… deep link. */
  pendingBotStart?: { chatId: string; payload: string } | null;
  /** Called once the pending /start payload has been sent. */
  onBotStartSent?: () => void;
  /**
   * Bot callback dispatcher wired by App.tsx (bots Phase B2/B4). Returns
   * true when the update was dispatched to an installed bot runtime.
   */
  onBotCallback?: (botId: string, chatId: string, messageId: string, callbackData: string) => boolean;
  /**
   * Accessor to the app-wide BotSession, so the chat can deliver incoming
   * messages to the bot runtime (docs/bots-roadmap.md §B1/B4).
   */
  getBotSession?: () => BotSession;
  /** Optional app-wide signaling client reused for call control. */
  sharedCallSignaling?: P2PSignalingClient | null;
  /** Incoming call that arrived while this chat was not mounted. */
  pendingIncomingCall?: {
    chatId: string;
    callId: string;
    mode: 'voice' | 'video';
    from: string;
  } | null;
  onPendingIncomingCallConsumed?: () => void;
  /** Thread root message ID for desktop thread sidebar integration. */
  threadRootId?: string | null;
  /** Callback when thread root changes (open/close thread). */
  onThreadRootChange?: (threadRootId: string | null) => void;
  /** Callback to request scrolling to a message in the thread. */
  onScrollToThreadMessage?: (msgId: string) => void;
}

export type RepeatFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

interface ScheduledMessageItem {
  id: string;
  text?: string;
  voiceNote?: VoiceNoteData;
  targetTimestamp: number;
  formattedTime: string;
  repeat?: RepeatFrequency; // 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
}

const EMOJI_OPTIONS = ['❤️', '👍', '🔥', '😂', '😱', '👏', '🥰', '🎉'];
const QUICK_SEARCH_CHIPS = ["Harry's", 'Sunday', 'hang out', 'Rebecca', 'photos', 'dinner', 'voice', 'remember'];
export const isVideoMediaUrl = (url: string) =>
  /^data:video\//i.test(url) || /\.(mp4|webm|mov|m4v|ogv)(?:$|[?#])/i.test(url);

// Premium outgoing bubble themes (additive — default theme keeps the current design untouched)
const PREMIUM_THEMES: Record<
  string,
  { label: string; grad: string; shadow: string; border: string; text: string; textMuted: string; textHover: string }
> = {
  default: { label: 'Default', grad: 'from-[var(--nova-chat-theme-default-from)] to-[var(--nova-chat-theme-default-to)]', shadow: 'shadow-[var(--nova-chat-theme-default-to)]/25', border: 'border-[var(--nova-chat-theme-default-to)]/45', text: 'text-[var(--nova-chat-theme-default-text)]', textMuted: 'text-[var(--nova-chat-theme-default-text)]/80', textHover: 'hover:text-[var(--nova-chat-theme-default-text)]' },
  sapphire: { label: 'Sapphire', grad: 'from-[var(--nova-chat-theme-sapphire-from)] to-[var(--nova-chat-theme-sapphire-to)]', shadow: 'shadow-[var(--nova-chat-theme-sapphire-to)]/25', border: 'border-[var(--nova-chat-theme-sapphire-to)]/60', text: 'text-[var(--nova-chat-theme-sapphire-text)]', textMuted: 'text-[var(--nova-chat-theme-sapphire-text)]/80', textHover: 'hover:text-[var(--nova-chat-theme-sapphire-text)]' },
  amethyst: { label: 'Amethyst', grad: 'from-[var(--nova-chat-theme-amethyst-from)] to-[var(--nova-chat-theme-amethyst-to)]', shadow: 'shadow-[var(--nova-chat-theme-amethyst-to)]/25', border: 'border-[var(--nova-chat-theme-amethyst-to)]/60', text: 'text-[var(--nova-chat-theme-amethyst-text)]', textMuted: 'text-[var(--nova-chat-theme-amethyst-text)]/80', textHover: 'hover:text-[var(--nova-chat-theme-amethyst-text)]' },
  emerald: { label: 'Emerald', grad: 'from-[var(--nova-chat-theme-emerald-from)] to-[var(--nova-chat-theme-emerald-to)]', shadow: 'shadow-[var(--nova-chat-theme-emerald-to)]/25', border: 'border-[var(--nova-chat-theme-emerald-to)]/60', text: 'text-[var(--nova-chat-theme-emerald-text)]', textMuted: 'text-[var(--nova-chat-theme-emerald-text)]/80', textHover: 'hover:text-[var(--nova-chat-theme-emerald-text)]' },
};

/** Wire format for everything that travels over the chat's DataChannel. */
type RoomEnvelope =
  | { v: 1; kind: 'group'; payload: GroupPayload }
  | { v: 1; kind: 'file'; message: FileTransferMessage };

/**
 * Bot output is broadcast to every mounted ChatScreen (desktop and mobile are
 * both in the tree); each instance keeps only events for its own chatId.
 */
const BOT_UI_EVENTS = {
  message: 'nova:bot:message',
  edit: 'nova:bot:edit',
  delete: 'nova:bot:delete',
  typing: 'nova:bot:typing',
} as const;

export const ChatScreen: React.FC<ChatScreenProps> = ({
  chatId,
  onBack,
  onOpenProfile,
  botId,
  botCommands,
  pendingBotStart,
  onBotStartSent,
  onBotCallback,
  getBotSession,
  sharedCallSignaling,
  pendingIncomingCall,
  onPendingIncomingCallConsumed,
  threadRootId,
  onThreadRootChange,
  onScrollToThreadMessage: _onScrollToThreadMessage,
}) => {
  const { t } = useLanguage();
  const { announce } = useLiveRegion();
  const { encryptAndSendMessage, checkPeerKey, identity, isDemoPeer, p2pManager, setPeerFingerprint } = useSecurity();
  const { checkout, canUse, refresh: refreshPremium } = usePremium();
  const { account } = useAccount();
  const { state: settingsState, updateAppSetting } = useSettings();
  const chatItem = MOCK_CHATS.find((item) => item.id === chatId);
  const isGroupChat = chatItem?.type === 'group';
  const groupMembersKey = (isGroupChat ? chatItem?.members ?? [] : []).join('|');
  const localFingerprint = identity?.fingerprint ?? 'nova_pk_local_group';

  // Track window focus and chat visibility for native notifications
  const [isWindowFocused, setIsWindowFocused] = useState(true);
  const [isChatActive, setIsChatActive] = useState(true);
  const { notifyNewMessage, notifyMention } = useNativeNotifications();
  const { show: showToast } = useToast();

  // Track window focus
  useEffect(() => {
    const onFocus = () => setIsWindowFocused(true);
    const onBlur = () => setIsWindowFocused(false);
    const onVisibilityChange = () => setIsWindowFocused(!document.hidden);
    
    window.addEventListener('focus', onFocus);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Listen for open-reaction-notifications event
  useEffect(() => {
    const handleOpen = () => setIsReactionNotificationsOpen(true);
    window.addEventListener('open-reaction-notifications', handleOpen);
    return () => window.removeEventListener('open-reaction-notifications', handleOpen);
  }, []);

  // Listen for open-ai-assistant event
  useEffect(() => {
    const handleOpen = () => {
      setShowAIAssistant(true);
      // Update chat context for AI
      const messages = (CONVERSATION_HISTORIES[chatId] || []).slice(-20);
      setAiChatContext(messages.map(m => `${m.senderId === 'me' ? 'You' : 'Other'}: ${m.text || m.voiceNote ? '[voice]' : m.videoNote ? '[video]' : ''}`).join('\n'));
    };
    window.addEventListener('open-ai-assistant', handleOpen);
    return () => window.removeEventListener('open-ai-assistant', handleOpen);
  }, [chatId]);

  // Track if this chat is the active one
  useEffect(() => {
    const currentScreen = document.body.getAttribute('data-current-screen');
    const activeChatId = document.body.getAttribute('data-active-chat-id');
    setIsChatActive(currentScreen === 'chat' && activeChatId === chatId);
  }, [chatId]);

  const initialMessages = (CONVERSATION_HISTORIES[chatId] || CONVERSATION_HISTORIES['katie']).map((msg, idx) => {
    if (idx === 1) {
      return {
        ...msg,
        reactions: [
          { emoji: '🔥', count: 2, fromMe: false },
          { emoji: '❤️', count: 1, fromMe: true },
        ],
      };
    }
    return msg;
  });

  // Base messages state (confirmed messages)
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);

  // useOptimistic for message sending - combines base messages with optimistic updates
  const [optimisticMessages, addOptimisticMessage] = useOptimistic(
    messages,
    (currentMessages: ChatMessage[], action: { type: 'add'; message: ChatMessage } | { type: 'confirm'; messageId: string } | { type: 'error'; messageId: string; error: Error } | { type: 'markAsRead'; messageIds: string[] } | { type: 'remove'; messageIds: string[] }) => {
      if (action.type === 'add') {
        return [...currentMessages, { ...action.message, deliveryStatus: 'queued' as const }];
      }
      if (action.type === 'confirm') {
        return currentMessages.map((m) =>
          m.id === action.messageId ? { ...m, deliveryStatus: 'sent' as const } : m
        );
      }
      if (action.type === 'error') {
        return currentMessages.map((m) =>
          m.id === action.messageId ? { ...m, deliveryStatus: 'error' as const, error: action.error.message } : m
        );
      }
      if (action.type === 'markAsRead') {
        const idSet = new Set(action.messageIds);
        return currentMessages.map((m) =>
          idSet.has(m.id) ? { ...m, isRead: true } : m
        );
      }
      if (action.type === 'remove') {
        const idSet = new Set(action.messageIds);
        return currentMessages.filter((m) => !idSet.has(m.id));
      }
      return currentMessages;
    }
  );

  // Helper to confirm optimistic message
  const confirmOptimisticMessage = useCallback((messageId: string) => {
    addOptimisticMessage({ type: 'confirm', messageId });
  }, [addOptimisticMessage]);

  // Helper to mark optimistic message as error
  const errorOptimisticMessage = useCallback((messageId: string, error?: Error) => {
    addOptimisticMessage({ type: 'error', messageId, error: error ?? new Error('Send failed') });
  }, [addOptimisticMessage]);

  // Track which view-once messages have been viewed locally
  const [viewedViewOnceIds, setViewedViewOnceIds] = useState<Set<string>>(new Set());

  // Mark a view-once message as viewed (triggers wipe)
  const handleMarkViewed = useCallback((messageId: string) => {
    setMessages((prev) => markMessageViewed(prev, messageId));
    setViewedViewOnceIds((prev) => new Set(prev).add(messageId));
  }, []);

  // Base merged messages (without reactions) for early useEffects
  const baseMergedMessages = useMemo(() => optimisticMessages, [optimisticMessages]);
  const [_botTyping, setBotTyping] = useState(false);

  // Wire the bot session's MessageSink into this chat so bot outgoing
  // messages are rendered in the transcript (docs/bots-roadmap.md §B4).
  // Local (L1) bots use a local sink that renders into the transcript.
  // L2/L3 bots (manifest.gatewayUrl set via NovaFather /setgateway) use an
  // HttpMessageSink that forwards send/edit/del/answerCallback to the bot's
  // gateway over HTTP.
  useEffect(() => {
    if (!getBotSession || !botId) return;
    const session = getBotSession();
    const bot = session.listBots().find((b) => b.manifest.id === botId);
    const gatewayUrl = bot?.manifest.gatewayUrl;
    const sink: MessageSink = gatewayUrl
      ? new HttpMessageSink({ gatewayUrl })
      : {
          send: async (msg) => {
            window.dispatchEvent(new CustomEvent(BOT_UI_EVENTS.message, { detail: msg }));
          },
          sendTyping: async (targetChatId, isTyping) => {
            window.dispatchEvent(
              new CustomEvent(BOT_UI_EVENTS.typing, { detail: { chatId: targetChatId, isTyping } }),
            );
          },
          edit: async (edit) => {
            window.dispatchEvent(new CustomEvent(BOT_UI_EVENTS.edit, { detail: edit }));
            return true;
          },
          del: async (targetChatId, messageId) => {
            window.dispatchEvent(
              new CustomEvent(BOT_UI_EVENTS.delete, { detail: { chatId: targetChatId, messageId } }),
            );
            return true;
          },
          answerCallback: async () => {},
          sendInvoice: async () => {},
          answerPreCheckoutQuery: async () => {},
        };
    session.setMessageSink(sink);
     
  }, [getBotSession, chatId, botId]);

  // Local bot output is broadcast; only the instance owning this chat applies it.
  useEffect(() => {
    const onMessage = (event: Event) => {
      const msg = (event as CustomEvent<BotOutgoingMessage>).detail;
      if (msg.chat.id !== chatId) return;
      setMessages((prev) => [
        ...prev,
        {
          id: msg.messageId,
          senderId: 'other',
          text: msg.text,
          time: new Date(msg.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          createdAt: msg.timestamp,
          isRead: true,
          botId,
          botKeyboard: msg.keyboard,
          system: false,
        } as ChatMessage,
      ]);
        playSound('incoming');
        vibrate();
        // Announce bot message for screen readers
        announce(`${botId}: ${msg.text.length > 100 ? msg.text.slice(0, 100) + '…' : msg.text}`, 'polite');
        setTimeout(() => setBotTyping(false), 800);
      };
    const onEdit = (event: Event) => {
      const edit = (event as CustomEvent<BotMessageEdit>).detail;
      if (edit.chat.id !== chatId) return;
      setMessages((prev) =>
        prev.map((message) =>
          message.id === edit.messageId && message.botId === botId
            ? { ...message, text: edit.text, editedAt: Date.now() }
            : message,
        ),
      );
    };
    const onDelete = (event: Event) => {
      const detail = (event as CustomEvent<{ chatId: string; messageId: string }>).detail;
      if (detail.chatId !== chatId) return;
      setMessages((prev) =>
        prev.map((message) =>
          message.id === detail.messageId && message.botId === botId
            ? { ...message, deleted: true, deletedForEveryone: true }
            : message,
        ),
      );
    };
    const onTyping = (event: Event) => {
      const detail = (event as CustomEvent<{ chatId: string; isTyping: boolean }>).detail;
      if (detail.chatId === chatId) setBotTyping(detail.isTyping);
    };
    window.addEventListener(BOT_UI_EVENTS.message, onMessage);
    window.addEventListener(BOT_UI_EVENTS.edit, onEdit);
    window.addEventListener(BOT_UI_EVENTS.delete, onDelete);
    window.addEventListener(BOT_UI_EVENTS.typing, onTyping);
    return () => {
      window.removeEventListener(BOT_UI_EVENTS.message, onMessage);
      window.removeEventListener(BOT_UI_EVENTS.edit, onEdit);
      window.removeEventListener(BOT_UI_EVENTS.delete, onDelete);
      window.removeEventListener(BOT_UI_EVENTS.typing, onTyping);
    };
  }, [chatId, botId]);
  const [fileTransfer, setFileTransfer] = useState<{
    id: string;
    fileName: string;
    bytes: number;
    total: number;
    direction: 'send' | 'receive';
  } | null>(null);
  const completedTransfersRef = useRef<Set<string>>(new Set());
  const expiredCleanupRef = useRef<WeakSet<ChatMessage>>(new WeakSet());
  const [isGroupMembersOpen, setIsGroupMembersOpen] = useState(false);
  const [groupMembers, setGroupMembers] = useState<string[]>(
    chatItem?.type === 'group' ? chatItem.members ?? [] : [],
  );
  const [newMemberFingerprint, setNewMemberFingerprint] = useState('');
  const [groupInvite, setGroupInvite] = useState<{ token: string; link: string } | null>(null);
  const [groupRoles, setGroupRoles] = useState<GroupRoles>({});
  const [joinRequests, setJoinRequests] = useState<GroupJoinRequest[]>(() =>
    chatItem?.type === 'group' ? loadJoinRequests(chatId) : [],
  );
  const [membershipStatus, setMembershipStatus] = useState<GroupMembership | null>(() =>
    chatItem?.type === 'group' ? getGroupMembership(chatId) : null,
  );
  const [pinnedToast, setPinnedToast] = useState<string | null>(null);
  const joinRequestSentRef = useRef<string | null>(null);
  const triggerPinnedToast = useCallback((text: string) => {
    setPinnedToast(text);
    setTimeout(() => setPinnedToast(null), 2200);
  }, []);
  const pendingJoinRequests = joinRequests.filter((request) => request.status === 'pending');
  const updateMembership = (status: GroupMembership) => {
    setGroupMembership(chatId, status);
    setMembershipStatus(status);
  };
  const currentUserIsGroupAdmin = isGroupAdmin(groupRoles, localFingerprint);
  const roomChannelRef = useRef<RoomDataChannel | null>(null);
  const groupManagerRef = useRef<GroupChatManager | null>(null);
  const fileManagerRef = useRef<FileTransferManager | null>(null);
  // Bots added to this group as P2P participants: group frames must be
  // addressed to them directly because the room broadcast only reaches
  // WebRTC room peers (docs/bots-roadmap.md B4).
  const botGroupPeersRef = useRef<string[]>(loadBotGroupPeers(chatId));
  // Drop uninstalled bots and members who left from the direct-delivery list.
  useEffect(() => {
    const bots = getBotSession?.().listBots() ?? [];
    botGroupPeersRef.current = syncBotGroupPeers(chatId, groupMembers, bots);
  }, [chatId, groupMembers, getBotSession]);
  const fingerprintSetRef = useRef<Set<string>>(new Set());
  const [roomPeerCount, setRoomPeerCount] = useState(0);
  const messagesRef = useRef(messages);
  const [peerKeyChanges, setPeerKeyChanges] = useState<PeerKeyChange[]>([]);
  const [peerFingerprint, setLocalPeerFingerprint] = useState<string | null>(null);
  const [isContactVerified, _setIsContactVerified] = useState(false);
  const [_phishingAnalyses, _setPhishingAnalyses] = useState<Record<string, ReturnType<typeof analyzeMessageForPhishing>>>({});
  const [dismissedPhishingWarnings, setDismissedPhishingWarnings] = useState<Set<string>>(new Set());
  const [isDemo, setIsDemo] = useState<boolean | null>(() => {
    if (!identity || chatItem?.type !== 'direct') return null;
    return isDemoPeer(chatId);
  });
  const [loadedMessagesChatId, setLoadedMessagesChatId] = useState(chatId);

  /** Mini App currently opened from a `web_app` button (Phase B7). */
  const [openMiniApp, setOpenMiniApp] = useState<{ botId: string; webAppUrl: string; secret: string } | null>(null);

  /** Bot payment sheet state. */
  const [payInvoiceOpen, setPayInvoiceOpen] = useState(false);
  const [pendingInvoiceMsgId, setPendingInvoiceMsgId] = useState<string | null>(null);

  /** Open a bot's Mini App from an inline `web_app` button. */
  const handleOpenWebApp = useCallback(async (bId: string, webAppUrl: string) => {
    if (!getBotSession) return;
    const secret = await getBotSession().getWebAppSecret(bId);
    if (!secret) return;
    setOpenMiniApp({ botId: bId, webAppUrl, secret });
  }, [getBotSession]);

  /** Handle inline_query from a Mini App (Phase B7). */
  const handleMiniAppInlineQuery = useCallback((query: string) => {
    setOpenMiniApp(null);
    if (getBotSession) {
      const session = getBotSession();
      void session.deliverUpdate(openMiniApp!.botId, {
        type: 'inline_query',
        payload: {
          id: `iq_${Date.now()}`,
          chat: { id: chatId, kind: 'direct' },
          query,
          offset: '',
          from: 'me',
          timestamp: Date.now(),
        },
      });
    }
  }, [getBotSession, openMiniApp, chatId]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  /** Applies a gift claim on both the live transcript and the stored history. */
  const markGiftClaimed = useCallback(
    (messageId: string) => {
      const claim = (gift: GiftData): GiftData => ({
        ...gift,
        status: 'claimed',
        claimedAt: Date.now(),
        code: undefined,
      });
      setMessages((prev) =>
        prev.map((message) =>
          message.id === messageId && message.gift
            ? { ...message, gift: claim(message.gift) }
            : message,
        ),
      );
      const history = CONVERSATION_HISTORIES[chatId];
      if (history) {
        const index = history.findIndex((message) => message.id === messageId);
        if (index >= 0 && history[index].gift) {
          history[index] = { ...history[index], gift: claim(history[index].gift!) };
        }
      }
    },
    [chatId],
  );

  const appendSystemMessage = (text: string) => {
    const message = {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderId: 'other' as const,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      system: true,
    };
    setMessages((prev) => [...prev, message]);
    appendConversationHistory(chatId, [message]);
  };

  const sendEnvelope = useCallback((envelope: RoomEnvelope): boolean => {
    const channel = roomChannelRef.current;
    if (!channel?.isConnected()) return false;
    return channel.send(JSON.stringify(envelope)) > 0;
  }, []);

  const groupManager = useMemo(
    () =>
      new GroupChatManager({
        groupId: chatId,
        localFingerprint,
        members: isGroupChat ? groupMembersKey.split('|').filter(Boolean) : [],
        sendToPeer: async (peer, payload) => {
          const toBot = Boolean(peer) && botGroupPeersRef.current.includes(peer);
          if (toBot) {
            // A bot receives the same versioned group envelope over the 1:1
            // P2P session, encrypted as any other message. A bot is not in the
            // room, so a failure must be reported rather than parked in the
            // join outbox: the sender-key distributor retries it on next send.
            let failure: unknown;
            try {
              const wire = wrapGroupPayload(payload);
              const delivered = p2pManager ? await p2pManager.sendMessage(peer, wire) : false;
              if (delivered) return;
            } catch (error) {
              failure = error;
            }
            throw failure instanceof Error
              ? failure
              : new Error(`Group frame not delivered to bot ${peer}`);
          } else if (sendEnvelope({ v: 1, kind: 'group', payload })) {
            return;
          }
          // Join traffic must survive a closed group: park it in the on-device
          // outbox so the session relay delivers it once a peer is around.
          if (enqueueJoinPayload(payload)) return;
          // No DataChannel peer yet: keep the local pipeline exercised.
          await groupManagerRef.current?.handleIncoming(localFingerprint, payload);
        },
        onMessage: (sender, text) => {
          // Skip the local echo: the UI appends our own messages immediately.
          if (sender === localFingerprint) return;
          playSound('incoming');
          vibrate();
          setMessages((prev) => [
            ...prev,
            {
              id: 'm-' + Date.now(),
              senderId: 'other',
              text,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isRead: true,
            },
          ]);
          // Deliver the incoming message to the bot runtime, if this is a bot chat.
          if (botId && getBotSession) {
            void getBotSession().deliverMessage(botId, {
              type: 'message',
              payload: {
                messageId: 'm-' + Date.now(),
                chat: { id: chatId, kind: 'direct' },
                text,
                isCommand: text.startsWith('/'),
                command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
                mentionsBot: false,
                from: 'other',
                timestamp: Date.now(),
              },
            });
          }
        },
        onRoles: (_sender, roles) => {
          setGroupRoles((current) => mergeGroupRoles(chatId, current, roles));
        },
        onJoinRequest: (_sender, request) => {
          if (request.fingerprint === localFingerprint) return;
          setJoinRequests(upsertJoinRequest(chatId, request));
          const who = request.name || request.fingerprint;
          appendSystemMessage(t('chat.systemJoinRequested', { member: who }));
          triggerPinnedToast(t('chat.joinRequestReceived', { member: who }));
        },
        onJoinResponse: (_sender, response) => {
          if (response.fingerprint !== localFingerprint) return;
          if (response.approved) {
            updateMembership('member');
            setGroupRoles(setMemberRole(chatId, localFingerprint, 'member'));
            setJoinRequests(setJoinRequestStatus(chatId, localFingerprint, 'approved'));
            appendSystemMessage(t('chat.systemJoinApprovedMe'));
            triggerPinnedToast(t('chat.joinRequestApproved'));
            return;
          }
          updateMembership('rejected');
          setJoinRequests(setJoinRequestStatus(chatId, localFingerprint, 'rejected'));
          appendSystemMessage(t('chat.systemJoinRejectedMe'));
          triggerPinnedToast(t('chat.joinRequestDeclined'));
        },
        onError: (error) => {
          triggerPinnedToast(`${t('chat.groupMessageFailed')}: ${error.message}`);
        },
      }),
    [chatId, groupMembersKey, isGroupChat, localFingerprint, sendEnvelope, p2pManager, t],
  );
  groupManagerRef.current = groupManager;



  // The demo shell has no remote transport, so files travel through a local
  // loopback that still runs the real chunking, acknowledgement and SHA-256
  // verification pipeline. Progress and completion feed the chat UI.
  const fileTransferManager = useMemo(() => {
    const manager: FileTransferManager = new FileTransferManager({
      sendToPeer: async (peerFingerprint, message) => {
        if (!p2pManager) {
          // Нет P2P-менеджера: локальный loopback (тестовое окружение / офлайн).
          await manager.handleIncoming('nova_local_delivery', message);
          return;
        }
        try {
          // Реальная P2P-доставка чанков файла (шифруется как ratchet-сообщение).
          await p2pManager.sendMessage(peerFingerprint, JSON.stringify(message));
        } catch {
          // P2P недоступен: локальный loopback как fallback.
          await manager.handleIncoming('nova_local_delivery', message);
        }
      },
      onProgress: (progress) => {
        setFileTransfer({
          id: progress.transferId,
          fileName: progress.fileName,
          bytes: progress.bytesTransferred,
          total: progress.totalBytes,
          direction: manager.getOutgoing(progress.transferId) ? 'send' : 'receive',
        });
      },
      onComplete: (result) => {
        if (completedTransfersRef.current.has(result.transferId)) return;
        completedTransfersRef.current.add(result.transferId);
        setFileTransfer((current) =>
          current?.id === result.transferId ? null : current,
        );
        triggerPinnedToast(`${t('chat.fileVerified')} · ${result.fileName}`);
      },
      onError: (error, transferId) => {
        setFileTransfer((current) =>
          !transferId || current?.id === transferId ? null : current,
        );
        triggerPinnedToast(`${t('chat.fileTransferFailed')}: ${error.message}`);
      },
    });
    return manager;
  }, [sendEnvelope, p2pManager, t]);
  fileManagerRef.current = fileTransferManager;

  useEffect(() => {
    if (!isRoomChannelSupported()) return;

    const channel = new RoomDataChannel({
      room: `chat_${chatId}`,
      selfId: `${localFingerprint}:${crypto.randomUUID()}`,
      onMessage: (peerId, data) => {
        if (typeof data !== 'string') return;
        try {
          const envelope = JSON.parse(data) as RoomEnvelope;
          if (envelope?.v !== 1) return;
          if (envelope.kind === 'file') {
            void fileManagerRef.current?.handleIncoming(peerId, envelope.message);
          } else if (envelope.kind === 'group') {
            void groupManagerRef.current?.handleIncoming(peerId, envelope.payload);
          }
        } catch {
          /* malformed peer payload: ignore */
        }
      },
      onPeerCountChange: setRoomPeerCount,
    });

    roomChannelRef.current = channel;
    channel.start();

    return () => {
      channel.dispose();
      if (roomChannelRef.current === channel) roomChannelRef.current = null;
      setRoomPeerCount(0);
    };
  }, [chatId, localFingerprint]);
  useEffect(() => {
    const item = MOCK_CHATS.find((chat) => chat.id === chatId);
    setGroupMembers(item?.type === 'group' ? item.members ?? [] : []);
    setIsGroupMembersOpen(false);
    setGroupInvite(item?.type === 'group' ? getOrCreateGroupInvite(chatId) : null);
    setJoinRequests(item?.type === 'group' ? loadJoinRequests(chatId) : []);
    if (item?.type !== 'group') {
      setGroupRoles({});
      return;
    }
    const stored = loadGroupRoles(chatId);
    if (stored[localFingerprint]) {
      // Already a known member on this device: whatever the invite flow thought, the roster wins.
      setGroupMembership(chatId, 'member');
      setMembershipStatus('member');
      setGroupRoles(stored);
      return;
    }
    // A device that arrived through an invite link has no role until an admin approves it:
    // never seed it as admin, or every invitee could edit the roster.
    setMembershipStatus(getGroupMembership(chatId));
    setGroupRoles(getGroupMembership(chatId) ? stored : ensureGroupRoles(chatId, localFingerprint));
  }, [chatId, localFingerprint]);

  // Ask the admins for membership. With a peer in the room the request rides
  // the DataChannel; otherwise it waits in the relay outbox, so closing the
  // group right after accepting the invite does not lose the request.
  useEffect(() => {
    if (chatItem?.type !== 'group') return;
    if (membershipStatus !== 'pending') return;
    if (joinRequestSentRef.current === chatId) return;
    joinRequestSentRef.current = chatId;
    setJoinRequests(upsertJoinRequest(chatId, { fingerprint: localFingerprint }));
    void groupManager.requestToJoin();
    appendSystemMessage(t('chat.joinRequestWaiting'));
    triggerPinnedToast(t('chat.joinRequestSent'));
  }, [appendSystemMessage, chatId, chatItem, groupManager, localFingerprint, membershipStatus, roomPeerCount, t]);

  // Relay traffic applied while this chat was closed (or in another tab) can
  // land here too: keep the request book and membership in sync.
  useEffect(() => {
    if (chatItem?.type !== 'group') return;
    const onJoinTraffic = (event: Event) => {
      const detail = (event as CustomEvent<{ groupId?: string }>).detail;
      if (detail?.groupId && detail.groupId !== chatId) return;
      setJoinRequests(loadJoinRequests(chatId));
      const membership = getGroupMembership(chatId);
      if (!membership) return;
      setMembershipStatus(membership);
      if (membership === 'member') {
        setGroupRoles(setMemberRole(chatId, localFingerprint, 'member'));
      }
    };
    window.addEventListener(JOIN_REQUESTS_CHANGED_EVENT, onJoinTraffic);
    return () => window.removeEventListener(JOIN_REQUESTS_CHANGED_EVENT, onJoinTraffic);
  }, [chatId, chatItem, localFingerprint]);

  const handleAskToJoinAgain = () => {
    updateMembership('pending');
    setJoinRequests(upsertJoinRequest(chatId, { fingerprint: localFingerprint }));
    joinRequestSentRef.current = null;
  };

  const handleCopyGroupInvite = async () => {
    if (!groupInvite) return;
    try {
      await navigator.clipboard?.writeText(groupInvite.link);
      triggerPinnedToast(t('chat.inviteCopied'));
    } catch {
      triggerPinnedToast(t('chat.inviteCopyFailed'));
    }
  };

  const handleRegenerateGroupInvite = () => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    const token = regenerateGroupInviteToken(chatId);
    setGroupInvite({ token, link: buildGroupInviteLink(chatId, token) });
    triggerPinnedToast(t('chat.inviteRegenerated'));
  };

  const persistGroupMembers = (members: string[]) => {
    const item = MOCK_CHATS.find((chat) => chat.id === chatId);
    if (item?.type === 'group') item.members = members;

    const created = loadCreatedGroups();
    if (created.some((group) => group.id === chatId)) {
      saveCreatedGroups(
        created.map((group) => (group.id === chatId ? { ...group, members } : group)),
      );
    }
  };

  const handleAddGroupMember = async () => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    const member = newMemberFingerprint.trim();
    if (!member || groupMembers.includes(member)) return;
    botGroupPeersRef.current = registerBotGroupPeer(
      chatId,
      member,
      getBotSession?.().listBots() ?? [],
    );
    await groupManager.addMember(member);
    const nextRoles = setMemberRole(chatId, member, 'member');
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    appendSystemMessage(t('chat.systemMemberAdded', { member }));
    const members = groupManager.getMembers();
    setGroupMembers(members);
    persistGroupMembers(members);
    setNewMemberFingerprint('');
    triggerPinnedToast(t('chat.memberAdded'));
  };

  const handleApproveJoinRequest = async (member: string) => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    botGroupPeersRef.current = registerBotGroupPeer(
      chatId,
      member,
      getBotSession?.().listBots() ?? [],
    );
    await groupManager.addMember(member);
    const nextRoles = setMemberRole(chatId, member, 'member');
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    void groupManager.respondToJoin(member, true);
    setJoinRequests(setJoinRequestStatus(chatId, member, 'approved'));
    appendSystemMessage(t('chat.systemJoinApproved', { member }));
    const members = groupManager.getMembers();
    setGroupMembers(members);
    persistGroupMembers(members);
    triggerPinnedToast(t('chat.joinRequestApproved'));
  };

  const handleRejectJoinRequest = (member: string) => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    void groupManager.respondToJoin(member, false);
    setJoinRequests(setJoinRequestStatus(chatId, member, 'rejected'));
    appendSystemMessage(t('chat.systemJoinRejected', { member }));
  };

  const handleRemoveGroupMember = async (member: string) => {
    if (!currentUserIsGroupAdmin) {
      triggerPinnedToast(t('chat.adminOnly'));
      return;
    }
    botGroupPeersRef.current = unregisterBotGroupPeer(chatId, member);
    await groupManager.removeMember(member);
    const members = groupManager.getMembers();
    setGroupMembers(members);
    persistGroupMembers(members);
    const nextRoles = removeMemberRole(chatId, member);
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    appendSystemMessage(t('chat.systemMemberRemoved', { member }));
  };

  const handleToggleGroupRole = (member: string) => {
    if (!currentUserIsGroupAdmin || member === localFingerprint) return;
    const currentRole = getMemberRole(groupRoles, member);
    const nextRole = currentRole === 'admin' ? 'member' : 'admin';
    if (nextRole === 'member' && Object.values(groupRoles).filter((role) => role === 'admin').length <= 1) {
      triggerPinnedToast(t('chat.lastAdmin'));
      return;
    }
    const nextRoles = setMemberRole(chatId, member, nextRole);
    setGroupRoles(nextRoles);
    void groupManager.broadcastRoles(nextRoles);
    appendSystemMessage(
      t(nextRole === 'admin' ? 'chat.systemMemberPromoted' : 'chat.systemMemberDemoted', {
        member,
      }),
    );
    triggerPinnedToast(t(nextRole === 'admin' ? 'chat.memberPromoted' : 'chat.memberDemoted'));
  };

  const receiptManager = useMemo(
    () =>
      new ReceiptManager({
        localFingerprint: identity?.fingerprint ?? 'nova_pk_local',
        sendToPeer: async (peerFingerprint, signal) => {
          if (!p2pManager) return;
          try {
            // Реальная P2P-доставка квитанции (шифруется как ratchet-сообщение).
            await p2pManager.sendMessage(peerFingerprint, JSON.stringify(signal));
          } catch {
            /* квитанции fire-and-forget: ошибка доставки не критична */
          }
        },
        onSignal: (signal) => {
          if (signal.type === 'typing') {
            setIsTyping(true);
          } else if (signal.type === 'typing_stop') {
            setIsTyping(false);
          } else if (signal.type === 'read' && signal.messageId) {
            setMessages((prev) =>
              prev.map((m) => (m.id === signal.messageId ? { ...m, isRead: true } : m)),
            );
          }
        },
      }),
    [identity, p2pManager],
  );
  const botManifest = botId
    ? getBotSession?.()
        .listBots()
        .find((entry) => entry.manifest.id === botId)?.manifest
    : null;
  const profile =
    CONTACT_PROFILES[chatId] ||
    (chatItem?.type === 'group'
      ? {
          name: chatItem.name,
          avatar: chatItem.avatar,
          status: 'Group',
          phone: '—',
          nickname: '',
          mediaCount: 0,
          filesCount: 0,
          linksCount: 0,
          voiceCount: 0,
          mediaItems: [],
        }
      : botManifest
        ? {
            name: botManifest.name,
            avatar: '',
            status: 'Bot',
            phone: '—',
            nickname: botManifest.username,
            mediaCount: 0,
            filesCount: 0,
            linksCount: 0,
            voiceCount: 0,
            mediaItems: [],
          }
        : CONTACT_PROFILES['katie']);
  const _isProfileOnline = /^online$/i.test((profile.status ?? '').trim());

  useEffect(() => {
    registerCreatedGroups();
    setPeerKeyChanges([]);
    setLocalPeerFingerprint(null);
    setMessages((CONVERSATION_HISTORIES[chatId] || CONVERSATION_HISTORIES['katie']).map((msg, idx) => {
      if (idx === 1) {
        return {
          ...msg,
          reactions: [
            { emoji: '🔥', count: 2, fromMe: false },
            { emoji: '❤️', count: 1, fromMe: true },
          ],
        };
      }
      return msg;
    }));
    setLoadedMessagesChatId(chatId);
  }, [chatId]);

  const keyChangedLabel = t('chat.e2eeKeyChanged');
  useEffect(() => {
    if (!identity || chatItem?.type !== 'direct') return;

    let active = true;
    void checkPeerKey(chatId)
      .then(({ peerFingerprint: fingerprint, history, isDemoPeer: isDemoResult }) => {
        if (!active) return;

        setIsDemo(isDemoResult);
        setLocalPeerFingerprint((current) => (current === fingerprint ? current : fingerprint));
        // Регистрируем отпечаток собеседника в глобальной карте, чтобы
        // checkPeerKey использовал реальный бандл вместо демо-ключа (F1.1).
        if (!isDemoResult && fingerprint && !fingerprintSetRef.current.has(chatId)) {
          setPeerFingerprint?.(chatId, fingerprint);
          fingerprintSetRef.current.add(chatId);
        }
        setPeerKeyChanges((current) =>
          current.length === history.length &&
          current.every((change, index) => change.id === history[index]?.id)
            ? current
            : history,
        );

        const securityMessages: ChatMessage[] = history.map((change) => {
          const signingKeyChanged =
            change.previousSigningKeyId !== change.currentSigningKeyId;
          const previousKey = signingKeyChanged
            ? change.previousSigningKeyId
            : change.previousIdentityKeyId;
          const currentKey = signingKeyChanged
            ? change.currentSigningKeyId
            : change.currentIdentityKeyId;

          return {
            id: change.id,
            senderId: 'other',
            text: `${keyChangedLabel}: ${previousKey.slice(-8)} → ${currentKey.slice(-8)}`,
            time: new Date(change.changedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            createdAt: change.changedAt,
            system: true,
          };
        });
        const existingIds = new Set(
          (CONVERSATION_HISTORIES[chatId] ?? []).map((message) => message.id),
        );
        const missingMessages = securityMessages.filter((message) => !existingIds.has(message.id));
        if (missingMessages.length === 0) return;

        appendConversationHistory(chatId, missingMessages);
        setMessages((current) => {
          const currentIds = new Set(current.map((message) => message.id));
          return [
            ...current,
            ...missingMessages.filter((message) => !currentIds.has(message.id)),
          ];
        });
      })
      .catch((error: unknown) => {
        if (active) {
          triggerPinnedToast(error instanceof Error ? error.message : String(error));
        }
      });

    return () => {
      active = false;
    };
  }, [
    chatId,
    chatItem?.type,
    checkPeerKey,
    identity,
    keyChangedLabel,
    setPeerFingerprint,
    triggerPinnedToast,
  ]);

  // Входящие P2P-сообщения из App.tsx (реальная доставка, без фейковой симуляции).
  useEffect(() => {
    if (!identity || chatItem?.type !== 'direct') return;

    const onMessage = (event: CustomEvent<{ chatId: string; fromFingerprint: string; text: string }>) => {
      if (event.detail.chatId !== chatId) return;
      const { text } = event.detail;

      // A Premium gift is an ordinary encrypted payload: keep the code in the
      // bubble and out of the text pipeline, previews and bot updates.
      const giftPayload = decodeGiftMessage(text);
      if (giftPayload) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const giftMessage: ChatMessage = {
          id: giftPayload.messageId,
          senderId: 'other',
          gift: {
            code: giftPayload.code,
            plan: giftPayload.plan,
            days: giftPayload.days,
            note: giftPayload.note,
            status: 'unclaimed',
          },
          time,
          createdAt: Date.now(),
          isRead: false,
        };
        playSound('incoming');
        vibrate();
        setMessages((prev) =>
          prev.some((message) => message.id === giftMessage.id) ? prev : [...prev, giftMessage],
        );
        appendConversationHistory(chatId, [giftMessage]);

        // Announce gift for screen readers
        const senderName = chatItem?.name ?? t('common.unknownContact');
        announce(`${senderName}: ${t('chat.giftReceived', '🎁 Gift received')}`, 'polite');

        // Send native notification for gift if chat is not active
        if (!isChatActive || !isWindowFocused) {
          const senderName = chatItem?.name ?? 'Unknown';
          notifyNewMessage(senderName, t('chat.giftReceived', '🎁 Gift received'), chatItem?.name);
        }

        // In-app toast notification for gift (always shown)
        showToast(t('chat.giftReceivedToast', '🎁 Gift received'));

        return;
      }

      // A Collectible Gift (G3) is an ordinary encrypted payload with series metadata.
      const collectibleGiftPayload = decodeCollectibleGiftMessage(text);
      if (collectibleGiftPayload) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const collectibleGiftMessage: ChatMessage = {
          id: collectibleGiftPayload.messageId,
          senderId: 'other',
          collectibleGift: {
            code: collectibleGiftPayload.code,
            seriesId: collectibleGiftPayload.seriesId,
            seriesName: collectibleGiftPayload.seriesName,
            serialNumber: collectibleGiftPayload.serialNumber,
            rarity: collectibleGiftPayload.rarity,
            occasion: collectibleGiftPayload.occasion,
            plan: collectibleGiftPayload.plan,
            note: collectibleGiftPayload.note,
            status: 'unclaimed',
          },
          time,
          createdAt: Date.now(),
          isRead: false,
        };
        playSound('incoming');
        vibrate();
        setMessages((prev) =>
          prev.some((message) => message.id === collectibleGiftMessage.id) ? prev : [...prev, collectibleGiftMessage],
        );
        appendConversationHistory(chatId, [collectibleGiftMessage]);

        // Announce collectible gift for screen readers
        const senderName = chatItem?.name ?? t('common.unknownContact');
        announce(`${senderName}: ${t('chat.collectibleGiftReceived', '🎁 Collectible gift received')}`, 'polite');

        // Send native notification for collectible gift if chat is not active
        if (!isChatActive || !isWindowFocused) {
          const senderName = chatItem?.name ?? 'Unknown';
          notifyNewMessage(senderName, t('chat.collectibleGiftReceived', '🎁 Collectible gift received'), chatItem?.name);
        }

        // In-app toast notification for collectible gift (always shown)
        showToast(t('chat.collectibleGiftReceivedToast', '🎁 Collectible gift received'));

        // Trigger occasion-specific effect
        setOccasionEffect({ occasion: collectibleGiftPayload.occasion, messageId: collectibleGiftMessage.id });

        return;
      }

      // The recipient confirms activation with a marker; the sender then shows
      // the gift as activated and the code is erased on both sides.
      const claimedGiftId = decodeGiftClaimed(text);
      if (claimedGiftId) {
        markGiftClaimed(claimedGiftId);
        return;
      }

      const messageId = 'p2p-' + Date.now();
      playSound('incoming');
      vibrate();
      setMessages((prev) => [
        ...prev,
        {
          id: messageId,
          senderId: 'other',
          text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: Date.now(),
          isRead: false,
        },
      ]);
      appendConversationHistory(chatId, [
        {
          id: messageId,
          senderId: 'other',
          text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: Date.now(),
          isRead: false,
        },
      ]);
      
      // Announce incoming message for screen readers
      const senderName = chatItem?.name ?? t('common.unknownContact');
      announce(`${senderName}: ${text.length > 100 ? text.slice(0, 100) + '…' : text}`, 'polite');
      
      // Notify tray of unread count change
      notifyUnreadCountChanged();
      
      // Send native notification if chat is not active or window is not focused
      if (!isChatActive || !isWindowFocused) {
        const senderName = chatItem?.name ?? 'Unknown';
        const preview = text.length > 50 ? text.slice(0, 50) + '...' : text;
        notifyNewMessage(senderName, preview, chatItem?.name);
      }

      // Доставить ботам, если это чат с ботом.
      if (botId && getBotSession) {
        void getBotSession().deliverMessage(botId, {
          type: 'message',
          payload: {
            messageId,
            chat: { id: chatId, kind: 'direct' },
            text,
            isCommand: text.startsWith('/'),
            command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
            mentionsBot: false,
            from: 'other',
            timestamp: Date.now(),
          },
        });
      }
    };

    const onReceipt = (event: CustomEvent<{ signal: ReceiptSignal }>) => {
      void receiptManager.handleIncoming(event.detail.signal);
    };

    const onFile = (event: CustomEvent<{ peerFingerprint: string; message: FileTransferMessage }>) => {
      void fileManagerRef.current?.handleIncoming(event.detail.peerFingerprint, event.detail.message);
    };

    const handleScrollToThread = (event: CustomEvent<{ msgId: string }>) => {
      const msgId = event.detail.msgId;
      const el = document.getElementById(`msg-${msgId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgIdRef.current(msgId);
        setTimeout(() => setHighlightedMsgIdRef.current((curr) => (curr === msgId ? null : curr)), 2200);
      }
    };

    window.addEventListener('nova:p2p:message', onMessage as EventListener);
    window.addEventListener('nova:p2p:receipt', onReceipt as EventListener);
    window.addEventListener('nova:p2p:file', onFile as EventListener);
    window.addEventListener('nova:scrollToThreadMessage', handleScrollToThread as EventListener);

    return () => {
      window.removeEventListener('nova:p2p:message', onMessage as EventListener);
      window.removeEventListener('nova:p2p:receipt', onReceipt as EventListener);
      window.removeEventListener('nova:p2p:file', onFile as EventListener);
      window.removeEventListener('nova:scrollToThreadMessage', handleScrollToThread as EventListener);
    };
  }, [chatId, chatItem?.type, identity, botId, getBotSession, receiptManager, markGiftClaimed]);

  useEffect(() => {
    if (loadedMessagesChatId !== chatId) return;
    const unreadIds = baseMergedMessages
      .filter((message) => message.senderId === 'other' && !message.isRead)
      .map((message) => message.id);
    if (unreadIds.length === 0) return;

    markChatRead(chatId);
    // Update base messages
    setMessages((current) =>
      current.map((message) =>
        unreadIds.includes(message.id) ? { ...message, isRead: true } : message,
      ),
    );
    // Update optimistic messages via useOptimistic - wrap in startTransition
    startTransition(() => {
      addOptimisticMessage({ type: 'markAsRead', messageIds: unreadIds });
    });
    // Notify tray of unread count change
    notifyUnreadCountChanged();
  }, [chatId, loadedMessagesChatId, baseMergedMessages]);

  useEffect(() => {
    let active = true;
    const timer = setInterval(() => {
      const now = Date.now();
      const expired = messagesRef.current.filter(
        (message) => message.expiresAt !== undefined && message.expiresAt <= now,
      );
      if (expired.length === 0) return;

      const expiredIds = new Set(expired.map((message) => message.id));
      expired.forEach((message) => {
        if (expiredCleanupRef.current.has(message)) return;
        expiredCleanupRef.current.add(message);
        secureWipeMessage(message);
        if (dbInstance.isReady()) {
          void dbInstance.deleteEncryptedMessage(message.id).catch((error: unknown) => {
            console.error('Failed to remove expired encrypted message:', error);
            if (active) {
              triggerPinnedToast(
                `Expired message storage cleanup failed: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              );
            }
          });
        }
      });
      CONVERSATION_HISTORIES[chatId] = (CONVERSATION_HISTORIES[chatId] ?? []).filter(
        (message) => !expiredIds.has(message.id),
      );
      const expiredIdSet = new Set(expiredIds);
      setMessages((current) => current.filter((message) => !expiredIdSet.has(message.id)));
      startTransition(() => {
        addOptimisticMessage({ type: 'remove', messageIds: Array.from(expiredIdSet) });
      });
    }, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [chatId, triggerPinnedToast]);

  // The composer text lives inside ChatTextInput so a keystroke re-renders the
  // input instead of this whole screen. The ref mirrors it for the code below,
  // and `hasInputText` is the only piece the screen itself needs (send vs mic).
  const inputTextRef = useRef(getDraft(chatId));
  const [hasInputText, setHasInputText] = useState(() => getDraft(chatId).trim().length > 0);
  const typingReceiptAtRef = useRef(0);

  /** Writes the composer text from the outside (send, emoji, commands, edits). */
  const setInputText = useCallback((value: string | ((prev: string) => string)) => {
    const next = typeof value === 'function' ? value(inputTextRef.current) : value;
    inputTextRef.current = next;
    mainInputRef.current?.setText(next);
    setHasInputText(next.trim().length > 0);
  }, []);

  /** Every keystroke in the composer lands here: mirror, draft, typing receipt. */
  const handleComposerTextChange = useCallback(
    (text: string) => {
      inputTextRef.current = text;
      setDraft(chatId, text);
      if (!text.trim()) {
        typingReceiptAtRef.current = 0;
        void receiptManager.sendReceipt(chatId, chatId, 'typing_stop');
        return;
      }
      // Throttle: one typing receipt per 2.5s of continuous typing.
      const now = Date.now();
      if (now - typingReceiptAtRef.current > 2500) {
        typingReceiptAtRef.current = now;
        void receiptManager.sendReceipt(chatId, chatId, 'typing');
      }
    },
    [chatId],
  );

  useEffect(() => {
    const draft = getDraft(chatId);
    inputTextRef.current = draft;
    setHasInputText(draft.trim().length > 0);
    typingReceiptAtRef.current = 0;
  }, [chatId]);

  // One-handed Edge Swipe-to-Back gesture states
  const [edgeSwipeOffset, setEdgeSwipeOffset] = useState(0);
  const [isEdgeSwiping, setIsEdgeSwiping] = useState(false);
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const isEligibleEdgeSwipeRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
    // Edge zone: touches starting within 44px of the left screen edge
    if (touch.clientX <= 44) {
      isEligibleEdgeSwipeRef.current = true;
    } else {
      isEligibleEdgeSwipeRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isEligibleEdgeSwipeRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartXRef.current;
    const dy = Math.abs(touch.clientY - touchStartYRef.current);

    if (dy > dx && dx < 24) {
      isEligibleEdgeSwipeRef.current = false;
      setIsEdgeSwiping(false);
      setEdgeSwipeOffset(0);
      return;
    }

    if (dx > 0) {
      setIsEdgeSwiping(true);
      setEdgeSwipeOffset(Math.min(dx, 160));
    }
  };

  const handleTouchEnd = () => {
    if (isEligibleEdgeSwipeRef.current && edgeSwipeOffset > 75) {
      onBack();
    }
    isEligibleEdgeSwipeRef.current = false;
    setIsEdgeSwiping(false);
    setEdgeSwipeOffset(0);
  };
  
  const [isTyping, setIsTyping] = useState(false);
  const [typingActivity, setTypingActivity] = useState<'typing' | 'recording'>('typing');
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null);
  const [quickReactionHover, setQuickReactionHover] = useState<string | null>(null);
  // Stable handle for the slide-to-select effect, which is declared before
  // handleSelectReaction so the listener never re-subscribes mid-gesture.
  const selectReactionRef = useRef<(msgId: string, emoji: string) => void>(() => {});
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);
  const [pickerPosition, setPickerPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const pickerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const reactionPickerRef = useRef<HTMLDivElement | null>(null);
  const [hoverActionsMsgId, setHoverActionsMsgId] = useState<string | null>(null);
  // One ref per message so the floating menu anchors to the bubble that opened it.
  const hoverActionsTriggerRefs = useRef(new Map<string, { current: HTMLButtonElement | null }>());
  const getHoverActionsTriggerRef = (messageId: string) => {
    let ref = hoverActionsTriggerRefs.current.get(messageId);
    if (!ref) {
      ref = { current: null };
      hoverActionsTriggerRefs.current.set(messageId, ref);
    }
    return ref;
  };
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [translatingMsgId, setTranslatingMsgId] = useState<string | null>(null);
  const [translationResult, setTranslationResult] = useState<{ msgId: string; translatedText: string } | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);

  // Online/offline state for offline indicator
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Position the reaction picker so it never overflows the viewport edges.
  // Uses the long press position (or double tap position) to show picker near the touch point.
  useLayoutEffect(() => {
    if (!activeReactionMsgId) {
      setPickerPosition(null);
      longPressPosRef.current = null;
      return;
    }
    const viewportWidth = window.innerWidth;
    // Measure the real picker: it carries eight emoji plus action buttons and
    // is far wider than the old hard-coded 260px estimate, so guessing left the
    // popover hanging off the right edge of a phone screen.
    const pickerWidth = Math.min(
      reactionPickerRef.current?.getBoundingClientRect().width ?? 260,
      viewportWidth - 16,
    );
    const viewportHeight = window.innerHeight;

    // Use long press position if available, otherwise fall back to trigger ref
    let left: number;
    let top: number | undefined;
    let bottom: number | undefined;

    if (longPressPosRef.current) {
      // Center picker horizontally on the long press position
      left = longPressPosRef.current.x - pickerWidth / 2;
      left = Math.min(Math.max(left, 8), viewportWidth - pickerWidth - 8);

      // Determine if picker should open upwards
      const openUpwards = longPressPosRef.current.y + 10 > viewportHeight - 8;
      if (openUpwards) {
        bottom = viewportHeight - longPressPosRef.current.y + 6;
      } else {
        top = longPressPosRef.current.y + 6;
      }
    } else if (pickerTriggerRef.current) {
      // Fallback to trigger element position
      const rect = pickerTriggerRef.current.getBoundingClientRect();
      left = rect.left + rect.width / 2 - pickerWidth / 2;
      left = Math.min(Math.max(left, 8), viewportWidth - pickerWidth - 8);

      const openUpwards = rect.bottom + 10 > viewportHeight - 8;
      if (openUpwards) {
        bottom = viewportHeight - rect.top + 6;
      } else {
        top = rect.bottom + 6;
      }
    } else {
      setPickerPosition(null);
      return;
    }

    setPickerPosition({ left, top, bottom });
  }, [activeReactionMsgId]);

  // Telegram-style slide-to-select on the quick reaction row: after the long
  // press opens the row the finger is still down, so dragging it over an emoji
  // highlights that emoji and lifting the finger applies it. A tap that starts
  // on the emoji itself is left to the button's normal click handler.
  useEffect(() => {
    if (!activeReactionMsgId) {
      setQuickReactionHover(null);
      return undefined;
    }
    let startedOnEmoji = false;
    let hovered: string | null = null;
    const updateHover = (x: number, y: number) => {
      const element = document.elementFromPoint(x, y) as HTMLElement | null;
      const button = element?.closest<HTMLElement>('[data-quick-reaction]');
      hovered = button?.dataset.quickReaction ?? null;
      setQuickReactionHover(hovered);
    };
    const onPointerDown = (event: PointerEvent) => {
      startedOnEmoji = Boolean((event.target as Element | null)?.closest?.('[data-quick-reaction]'));
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.buttons === 0) return;
      updateHover(event.clientX, event.clientY);
    };
    const finish = () => {
      const emoji = hovered;
      const shouldCommit = !startedOnEmoji && Boolean(emoji);
      hovered = null;
      setQuickReactionHover(null);
      if (shouldCommit && emoji) selectReactionRef.current(activeReactionMsgId, emoji);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, [activeReactionMsgId]);

  // Premium chat theme (persisted). 'default' keeps the existing design exactly as-is.
  const chatTheme = (settingsState?.app?.chatColorTheme as 'default' | 'sapphire' | 'amethyst' | 'emerald') ?? 'default';
  const setChatTheme = (next: 'default' | 'sapphire' | 'amethyst' | 'emerald') => {
    updateAppSetting('chatColorTheme', next);
  };

  const theme = PREMIUM_THEMES[chatTheme];

  // Sync chat colour theme to global accent CSS variable (menu icons, highlights, etc.)
  useEffect(() => {
    applyAccentColor(ACCENT_COLORS[chatTheme]);
  }, [chatTheme]);

  // In-chat search state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [searchFilterMode, setSearchFilterMode] = useState<'context' | 'filtered'>('context');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Wallpaper theme state from SettingsContext
  const wallpaperId = (settingsState?.app?.wallpaperId as WallpaperId) ?? 'neon-nebula';
  const wallpaperIntensity = settingsState?.app?.wallpaperIntensity ?? 70;
  const [isWallpaperModalOpen, setIsWallpaperModalOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isReportBotOpen, setIsReportBotOpen] = useState(false);
  const [isBlockBotConfirm, setIsBlockBotConfirm] = useState(false);
  const [botBlocked, setBotBlocked] = useState(false);

  // Reflect the persisted block state so the menu offers Unblock and the
  // header can say the bot is blocked (Phase B8).
  useEffect(() => {
    if (!getBotSession || !botId) {
      setBotBlocked(false);
      return;
    }
    setBotBlocked(getBotSession().isBlocked(botId));
  }, [getBotSession, botId]);
  const [chatNotificationsEnabled, setChatNotificationsEnabled] = useState<boolean>(() =>
    isNotificationsEnabled(chatId),
  );

  const toggleChatNotifications = () => {
    const next = !chatNotificationsEnabled;
    setChatNotificationsEnabled(next);
    setNotificationsEnabledForChannel(chatId, next);
    void triggerPinnedToast(next ? t('chat.notificationsEnabled') : t('chat.notificationsDisabled'));
  };
  const moreMenuAnchorRef = useRef<HTMLButtonElement | null>(null);
  const moreMenuPanelRef = useRef<HTMLDivElement | null>(null);
  const [moreMenuPosition, setMoreMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [mediaLightbox, setMediaLightbox] = useState<{ urls: string[]; index: number } | null>(null);
  const mediaLightboxRef = useFocusTrap<HTMLDivElement>(Boolean(mediaLightbox), () =>
    setMediaLightbox(null),
  );
  // Media lightbox pinch-zoom & pan state
  const [mediaScale, setMediaScale] = useState(1);
  const [mediaPosition, setMediaPosition] = useState({ x: 0, y: 0 });
  const _mediaTouchStartRef = useRef<{ x: number; y: number; distance: number; scale: number } | null>(null);
  const [isVideoCallOpen, setIsVideoCallOpen] = useState(false);
  const [isVideoCallMinimized, setIsVideoCallMinimized] = useState(false);
  const [isReactionNotificationsOpen, setIsReactionNotificationsOpen] = useState(false);
  const [callMode, setCallMode] = useState<MediaCallMode>('video');
  const [isCallMicOn, setIsCallMicOn] = useState(true);
  const [isCallCameraOn, setIsCallCameraOn] = useState(true);
  const [localCallStream, setLocalCallStream] = useState<MediaStream | null>(null);
  const [remoteCallStream, setRemoteCallStream] = useState<MediaStream | null>(null);
  const [callConnectionStatus, setCallConnectionStatus] = useState<
    'connecting' | 'connected' | 'failed' | undefined
  >(undefined);
  const mediaCallRef = useRef<P2PMediaCall | null>(null);
  const callSignalingRef = useRef<P2PSignalingClient | null>(null);
  const callInviteTimerRef = useRef<number | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    callId: string;
    mode: MediaCallMode;
    from: string;
  } | null>(null);
  const [outgoingCall, setOutgoingCall] = useState<{
    callId: string;
    mode: MediaCallMode;
    target: string;
  } | null>(null);
  const incomingCallRef = useRef(incomingCall);
  const outgoingCallRef = useRef(outgoingCall);

  // Group Video Call State
  const [isGroupCallOpen, setIsGroupCallOpen] = useState(false);
  const [groupCallManager, setGroupCallManager] = useState<GroupCallManager | null>(null);
  const [_groupCallStatus, setGroupCallStatus] = useState<GroupCallStatus>('idle');
  const groupCallManagerRef = useRef<GroupCallManager | null>(null);

  // Pinned Messages Carousel State
  const [isPinnedCarouselOpen, setIsPinnedCarouselOpen] = useState(false);
  const [isProtectionOpen, setIsProtectionOpen] = useState(false);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const messagesListWrapperRef = useRef<HTMLDivElement | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [currentPinIndex, setCurrentPinIndex] = useState(0);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<{ message: ChatMessage; index: number } | null>(null);
  const undoDeleteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setHighlightedMsgIdRef = useRef<(id: string | null | ((curr: string | null) => string | null)) => void>(() => {});
  const [activeHeaderTab, setActiveHeaderTab] = useState<'chat' | 'gallery'>('chat');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    setHighlightedMsgIdRef.current = setHighlightedMsgId;
  }, []);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [disappearAfter, setDisappearAfter] = useState(settingsState.privacy.defaultDisappearingTimer);

  const [viewOnceMode, setViewOnceMode] = useState(false);
  // The parent owns the open thread through `threadRootId`; local state keeps
  // the panel working when the screen is rendered standalone (tests, preview).
  const [localThreadRootId, setLocalThreadRootId] = useState<string | null>(null);
  const activeThreadRootId = threadRootId ?? localThreadRootId;
  const setActiveThreadRootId = (id: string | null) => {
    if (onThreadRootChange) onThreadRootChange(id);
    else setLocalThreadRootId(id);
  };
  const groupMembersRef = useFocusTrap<HTMLDivElement>(isGroupMembersOpen, () =>
    setIsGroupMembersOpen(false),
  );
  const threadRef = useFocusTrap<HTMLDivElement>(Boolean(activeThreadRootId), () =>
    setActiveThreadRootId(null),
  );
  const [isFileModalOpen, setIsFileModalOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isStickerDrawerOpen, setIsStickerDrawerOpen] = useState(false);
  // Sticker view settings live on the device: keep them in sync with the picker
  // so bubbles and channel posts follow what the user chose.
  const [mediaPreferences, setMediaPreferences] = useState(loadMediaPreferences);
  const stickerPx = resolveStickerSize(mediaPreferences.stickerSize);
  const [stagedAttachment, setStagedAttachment] = useState<{
    images?: string[];
    document?: DocumentAttachment;
  } | null>(null);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [showVideoMemo, setShowVideoMemo] = useState(false);
  const [showVideoMessage, setShowVideoMessage] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);

  // Forward / Multi-select state
  const [isForwardSelecting, setIsForwardSelecting] = useState(false);
  const [forwardSelectedIds, setForwardSelectedIds] = useState<Set<string>>(new Set());
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);

  // Message deletion animation: the id of the bubble currently collapsing.
  const [deletingMsgId, setDeletingMsgId] = useState<string | null>(null);

  // Scheduled Messages State
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessageItem[]>([]);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  // Premium gifts (G1): pick a term, pay, deliver the one-time code as an
  // ordinary E2EE message. The code never appears in previews or logs.
  const [isGiftPickerOpen, setIsGiftPickerOpen] = useState(false);
  const [isGiftSending, setIsGiftSending] = useState(false);
  const [giftPurchaseError, setGiftPurchaseError] = useState<string | null>(null);
  const [openingGiftId, setOpeningGiftId] = useState<string | null>(null);
  const [occasionEffect, setOccasionEffect] = useState<{ occasion: string; messageId: string } | null>(null);

  // Collectible gifts (G3): browse series, claim gifts, send collectibles
  const [isCollectibleGiftPickerOpen, setIsCollectibleGiftPickerOpen] = useState(false);
  const [claimedCollectibleGifts, setClaimedCollectibleGifts] = useState<CollectibleGiftData[]>([]);
  const sendLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSendLongPressTriggeredRef = useRef(false);
  const [isSendOptionsOpen, setIsSendOptionsOpen] = useState(false);
  const sendOptionsAnchorRef = useRef<HTMLElement | null>(null);
  const [sendOptionsPosition, setSendOptionsPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const sendOptionsPanelRef = useRef<HTMLDivElement | null>(null);
  const openSendOptions = (anchor: HTMLElement | null) => {
    sendOptionsAnchorRef.current = anchor;
    setIsSendOptionsOpen(true);
  };
  const [sendSilently, setSendSilently] = useState(false);

  // Voice recording & waveform staging states
  const voiceMemoRef = useRef<VoiceMemoInputHandle>(null);
  const [recordedVoiceNote, setRecordedVoiceNote] = useState<VoiceNoteData | null>(null);

  // Video recording staging state
  const videoMemoRef = useRef<VideoMemoInputHandle>(null);
  const videoMessageInputRef = useRef<VideoMessageInputHandle>(null);
  const [recordedVideoNote, setRecordedVideoNote] = useState<VideoNoteData | null>(null);

  // Photo Editor
  const photoEditorRef = useRef<PhotoEditorHandle>(null);
  const handleEditImage = useCallback((imageUrl: string) => {
    photoEditorRef.current?.open(imageUrl);
  }, []);

  // AI Assistant
  const aiAssistantRef = useRef<AIAssistantHandle>(null);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [aiChatContext, setAiChatContext] = useState('');

  // Text selection state for message bubbles
  const [textSelection, setTextSelection] = useState<{
    messageId: string;
    text: string;
    position: { x: number; y: number };
  } | null>(null);
  const closeTextSelection = useCallback(() => setTextSelection(null), []);

  // Swipe-to-reply gesture states
  const [swipingMsgId, setSwipingMsgId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<number>(0);
  const swipeTriggeredRef = useRef(false);
  const swipeOffsetRef = useRef(0);
  const swipingMsgIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef(false);
  const mainInputRef = useRef<ChatTextInputHandle>(null);

const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressFiredRef = useRef(false);
  const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const quickSearchChipsRef = useWheelScroll();
  const attachmentMenuRef = useWheelScroll();
  const emojiBarRef = useWheelScroll();


  const pinnedMessages = baseMergedMessages.filter((m) => m.isPinned);

  // Pixel height of the messages scroll viewport, used to size the virtualized
  // list window. Measured from the list wrapper so it follows resizes.
  const [messagesViewportHeight, setMessagesViewportHeight] = useState(0);
  useEffect(() => {
    const node = messagesListWrapperRef.current;
    if (!node) return;
    setMessagesViewportHeight(node.clientHeight);
    const ro = new ResizeObserver(() => {
      setMessagesViewportHeight(node.clientHeight);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const scrollToBottom = () => {
    if (!searchQuery.trim()) {
      const node = messagesScrollRef.current;
      if (node) node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
    }
  };

  // Auto-scroll fires only when the *list shape* changes (a message is added
  // or removed). Reaction/edit/read tweaks mutate messages in place, and they
  // must NOT yank the viewport to the bottom of the conversation.
  const messageListSignature = useMemo(
    () => baseMergedMessages.map((m) => m.id).join('|'),
    [messages],
  );
  const lastScrollSignatureRef = useRef<string | null>(null);
  const skipNextAutoScrollRef = useRef(false);
  const pendingScrollRestoreRef = useRef<number | null>(null);
  useEffect(() => {
    if (lastScrollSignatureRef.current === messageListSignature) return;
    lastScrollSignatureRef.current = messageListSignature;
    // Reopening a chat where the user had scrolled up restores that position
    // once the list has rendered, instead of yanking the view to the bottom.
    if (skipNextAutoScrollRef.current) {
      skipNextAutoScrollRef.current = false;
      const pending = pendingScrollRestoreRef.current;
      pendingScrollRestoreRef.current = null;
      const node = messagesScrollRef.current;
      if (pending !== null && node) {
        node.scrollTop = Math.min(pending, Math.max(0, node.scrollHeight - node.clientHeight));
      }
      return;
    }
    scrollToBottom();
  }, [messageListSignature, isTyping, recordedVoiceNote]);

  // Remember how far up the user was reading in each chat, then restore it on
  // return (deep links, back navigation, tab switches). A chat left at the
  // bottom is not remembered, so it still opens on the newest message.
  useEffect(() => {
    const node = messagesScrollRef.current;
    if (!node) return undefined;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
        try {
          if (distanceFromBottom <= 80) {
            sessionStorage.removeItem(CHAT_SCROLL_STORAGE_KEY(chatId));
          } else {
            sessionStorage.setItem(CHAT_SCROLL_STORAGE_KEY(chatId), String(Math.round(node.scrollTop)));
          }
        } catch {
          /* storage can be disabled; scroll memory is best-effort */
        }
      });
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      node.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [chatId]);

  useEffect(() => {
    let saved = 0;
    try {
      saved = Number(sessionStorage.getItem(CHAT_SCROLL_STORAGE_KEY(chatId))) || 0;
    } catch {
      saved = 0;
    }
    if (!saved) return undefined;
    pendingScrollRestoreRef.current = saved;
    skipNextAutoScrollRef.current = true;
    // The list shape effect applies it once the chat's messages are mounted.
    return undefined;
    // Only when the chat changes; message updates must not reset the viewport.
  }, [chatId]);

  // Scheduled Messages Delivery Loop: checks every second
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setScheduledMessages((prev) => {
        const readyToSend = prev.filter((item) => item.targetTimestamp <= now);
        if (readyToSend.length === 0) return prev;

        readyToSend.forEach((item) => {
          const messageId = 'm-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
          const newMsg: ChatMessage = {
            id: messageId,
            senderId: 'me',
            text: item.text,
            voiceNote: item.voiceNote,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isRead: false,
            expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
          };

          setMessages((msgs) => [...msgs, newMsg]);
          triggerPinnedToast(
            `Scheduled message sent: "${item.text?.slice(0, 24) || 'Voice note'}"`
          );
        });

        return prev.filter((item) => item.targetTimestamp > now);
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Focus search input when search mode opens
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isSearchOpen]);

  // Keep currentPinIndex within bounds when pinnedMessages changes
  useEffect(() => {
    if (currentPinIndex >= pinnedMessages.length && pinnedMessages.length > 0) {
      setCurrentPinIndex(pinnedMessages.length - 1);
    }
  }, [pinnedMessages.length, currentPinIndex]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (sendLongPressTimerRef.current) clearTimeout(sendLongPressTimerRef.current);
    };
  }, []);

  // Sticker size changes in the picker apply to the bubbles immediately, and
  // to any other open screen that listens for the same event.
  useEffect(() => {
    const onPreferences = (event: Event) => {
      const detail = (event as CustomEvent<MediaPreferences>).detail;
      if (detail) setMediaPreferences(detail);
    };
    window.addEventListener(MEDIA_PREFERENCES_EVENT, onPreferences);
    return () => window.removeEventListener(MEDIA_PREFERENCES_EVENT, onPreferences);
  }, []);

  // Escape dismisses transient gesture-driven overlays
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeReactionMsgId) {
        setActiveReactionMsgId(null);
      } else if (isAttachmentMenuOpen) {
        setIsAttachmentMenuOpen(false);
      } else if (isEmojiPickerOpen) {
        setIsEmojiPickerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeReactionMsgId, isAttachmentMenuOpen, isEmojiPickerOpen]);

  useEffect(() => {
    if (!mediaLightbox) return;
    const handleMediaKeys = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        setMediaLightbox((current) =>
          current
            ? { ...current, index: (current.index - 1 + current.urls.length) % current.urls.length }
            : current,
        );
      } else if (event.key === 'ArrowRight') {
        setMediaLightbox((current) =>
          current
            ? { ...current, index: (current.index + 1) % current.urls.length }
            : current,
        );
      }
    };
    window.addEventListener('keydown', handleMediaKeys);
    return () => window.removeEventListener('keydown', handleMediaKeys);
  }, [mediaLightbox]);

  useLayoutEffect(() => {
    if (!isMoreMenuOpen) {
      setMoreMenuPosition(null);
      return;
    }
    const anchor = moreMenuAnchorRef.current;
    if (!anchor) return;
    const updatePosition = () => {
      const rect = anchor.getBoundingClientRect();
      const panelWidth = moreMenuPanelRef.current?.offsetWidth ?? 256;
      const panelHeight = moreMenuPanelRef.current?.offsetHeight ?? 320;
      const left = Math.min(
        Math.max(rect.right - panelWidth, 8),
        Math.max(8, window.innerWidth - panelWidth - 8),
      );
      const top =
        rect.bottom + panelHeight + 8 > window.innerHeight
          ? Math.max(8, rect.top - panelHeight - 8)
          : rect.bottom + 8;
      setMoreMenuPosition({ top, left });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isMoreMenuOpen]);

  // The send-options sheet belongs next to the button that opened it, not to
  // the whole composer block, so anchor it to the trigger box.
  useLayoutEffect(() => {
    if (!isSendOptionsOpen) {
      setSendOptionsPosition(null);
      return;
    }
    const anchor = sendOptionsAnchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const panelWidth = sendOptionsPanelRef.current?.offsetWidth ?? 256;
    const panelHeight = sendOptionsPanelRef.current?.offsetHeight ?? 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const left = Math.min(
      Math.max(rect.right - panelWidth, 8),
      Math.max(8, viewportWidth - panelWidth - 8),
    );
    const openDownwards = rect.top - panelHeight - 8 < 8;
    const next = openDownwards
      ? { top: rect.bottom + 8, left }
      : { bottom: viewportHeight - rect.top + 8, left };
    setSendOptionsPosition((current) =>
      current &&
      current.left === next.left &&
      current.top === next.top &&
      current.bottom === next.bottom
        ? current
        : next,
    );
  }, [isSendOptionsOpen, sendOptionsPosition?.left, sendOptionsPosition?.top, sendOptionsPosition?.bottom]);

  // Matching messages based on search query
  const matchingMessages = baseMergedMessages.filter((msg) => {
    if (!searchQuery.trim()) return false;
    const q = searchQuery.toLowerCase().trim();

    if (msg.text && msg.text.toLowerCase().includes(q)) return true;
    if (msg.pinnedNote && msg.pinnedNote.toLowerCase().includes(q)) return true;
    if (
      msg.voiceNote &&
      (q.includes('voice') ||
        q.includes('audio') ||
        q.includes('голосовое') ||
        msg.voiceNote.duration.includes(q))
    ) {
      return true;
    }
    if (
      msg.images &&
      (q.includes('photo') ||
        q.includes('image') ||
        q.includes('фото') ||
        q.includes('pic'))
    ) {
      return true;
    }
    return false;
  });

  // Groups consecutive messages from the same sender into visual blocks and
  // inserts day separators ("Today", "Yesterday", DD.MM.YYYY). In search
  // mode grouping is disabled so every match keeps its full context.
  type ChatRenderItem =
    | { type: 'message'; msg: ChatMessage; groupStart: boolean; groupEnd: boolean }
    | { type: 'date'; label: string }
    | { type: 'unread'; label: string };

  // Compute Telegram-style bubble border radius classes based on group position
  const getBubbleRadius = (isMine: boolean, groupStart: boolean, groupEnd: boolean): string => {
    // Static classes only: Tailwind cannot generate `rounded-t-${'rounded-[20px]'}`.
    const tail = isMine ? 'rounded-br-[4px]' : 'rounded-bl-[4px]';

    if (groupStart && groupEnd) {
      // Single message in group - full rounding with tail
      return `rounded-[20px] ${tail}`;
    }
    if (groupStart) {
      // First message in group - top rounded, tail on bottom
      return `rounded-t-[20px] ${tail}`;
    }
    if (groupEnd) {
      // Last message in group - bottom rounded with tail
      return `rounded-b-[20px] ${tail}`;
    }
    // Middle message - flat top/bottom so the group reads as one stack
    return 'rounded-[10px]';
  };

  // First message the contact sent that hasn't been read yet. Everything from
  // that point on (inclusive) is "new" for this session and gets an unread
  // divider so the user can see where they left off.
  const firstUnreadId = useMemo(() => {
    const unread = baseMergedMessages.find((m) => m.senderId === 'other' && !m.isRead);
    return unread ? unread.id : null;
  }, [messages]);

  const unreadCount = useMemo(
    () => baseMergedMessages.filter((m) => m.senderId === 'other' && !m.isRead).length,
    [messages],
  );

  const formatDateSeparator = (ts: number): string => {
    const d = new Date(ts);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const toDateKey = (date: Date) =>
      `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    if (toDateKey(d) === toDateKey(today)) return t('chat.dateToday');
    if (toDateKey(d) === toDateKey(yesterday)) return t('chat.dateYesterday');
    return d.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  // Displayed messages: in 'filtered' mode, only matches are shown. In 'context' mode, the full timeline is shown.
  const displayedMessages =
    isSearchOpen && searchQuery.trim() && searchFilterMode === 'filtered'
      ? matchingMessages
      : baseMergedMessages;

  const renderedMessages = useMemo<ChatRenderItem[]>(() => {
    const list = displayedMessages;
    const items: ChatRenderItem[] = [];
    let prevSender: string | null = null;
    let prevDateKey: string | null = null;
    let unreadDividerShown = !firstUnreadId;

    for (let i = 0; i < list.length; i++) {
      const msg = list[i];
      const ts = msg.createdAt ?? Date.parse(msg.time);
      const dateKey = Number.isFinite(ts) ? `${new Date(ts).getFullYear()}-${new Date(ts).getMonth()}-${new Date(ts).getDate()}` : null;

      if (dateKey && dateKey !== prevDateKey) {
        items.push({ type: 'date', label: formatDateSeparator(ts) });
        prevDateKey = dateKey;
      }

      if (firstUnreadId && !unreadDividerShown && msg.id === firstUnreadId) {
        items.push({ type: 'unread', label: t('common.unread') });
        unreadDividerShown = true;
      }

      const groupStart = prevSender !== msg.senderId;
      const nextMsg = list[i + 1];
      const groupEnd = nextMsg ? nextMsg.senderId !== msg.senderId : true;
      items.push({ type: 'message', msg, groupStart, groupEnd });
      prevSender = msg.senderId;
    }

    return items;
  }, [displayedMessages, t, firstUnreadId]);

  const scrollToMessage = (msgId: string) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(msgId);
      setTimeout(() => {
        setHighlightedMsgId((curr) => (curr === msgId ? null : curr));
      }, 2200);
    }
  };

  const handleNextMatch = () => {
    if (matchingMessages.length === 0) return;
    const nextIdx = (activeMatchIndex + 1) % matchingMessages.length;
    setActiveMatchIndex(nextIdx);
    scrollToMessage(matchingMessages[nextIdx].id);
  };

  const handlePrevMatch = () => {
    if (matchingMessages.length === 0) return;
    const prevIdx = (activeMatchIndex - 1 + matchingMessages.length) % matchingMessages.length;
    setActiveMatchIndex(prevIdx);
    scrollToMessage(matchingMessages[prevIdx].id);
  };

  const handleSelectSearchQuery = (query: string) => {
    setSearchQuery(query);
    setActiveMatchIndex(0);
    setTimeout(() => {
      const match = baseMergedMessages.find((m) => {
        const q = query.toLowerCase().trim();
        return (
          (m.text && m.text.toLowerCase().includes(q)) ||
          (m.pinnedNote && m.pinnedNote.toLowerCase().includes(q))
        );
      });
      if (match) {
        scrollToMessage(match.id);
      }
    }, 60);
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIndex(0);
    setSearchFilterMode('context');
  };

  // Demo functions for ChatHeader (simulate incoming activity)
  const handleTriggerIncomingVoiceNote = () => {
    // Simulate receiving a voice note
    const demoVoiceMsg: ChatMessage = {
      id: `demo-${Date.now()}`,
      senderId: 'other',
      text: '',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      deliveryStatus: 'delivered',
      voiceNote: { duration: '0:05', durationSeconds: 5, waveform: new Array(20).fill(0).map(() => Math.random()) },
    };
    setMessages((prev) => [...prev, demoVoiceMsg]);
    setIsTyping(false);
  };

  const handleSimulateTypingActivity = (activityType: 'typing' | 'recording' = 'typing') => {
    setIsTyping(true);
    setTypingActivity(activityType);
    // Auto-clear after 3 seconds
    setTimeout(() => {
      setIsTyping(false);
    }, 3000);
  };

  // Open the E2EE protection card (safety number, verification history).
  const handleOpenProtection = () => {
    setIsProtectionOpen(true);
  };

  // Scroll to first match whenever search query changes
  useEffect(() => {
    if (isSearchOpen && searchQuery.trim() && matchingMessages.length > 0) {
      setActiveMatchIndex(0);
      scrollToMessage(matchingMessages[0].id);
    }
  }, [searchQuery, isSearchOpen]);

  // Highlight matched search terms inside message text and captions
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

  // Wallpaper Handlers
  const handleSelectWallpaper = (id: WallpaperId) => {
    updateAppSetting('wallpaperId', id);
    const item = WALLPAPER_OPTIONS.find((o) => o.id === id);
    triggerPinnedToast(`Wallpaper: ${item?.name || id}`);
  };

  const handleIntensityChange = (intensity: number) => {
    updateAppSetting('wallpaperIntensity', intensity);
  };

  const handleCycleWallpaper = () => {
    const currentIndex = WALLPAPER_OPTIONS.findIndex((o) => o.id === wallpaperId);
    const nextIndex = (currentIndex + 1) % WALLPAPER_OPTIONS.length;
    const nextId = WALLPAPER_OPTIONS[nextIndex].id;
    handleSelectWallpaper(nextId);
  };

  // Media Call Handlers (WebRTC audio/video over the signaling server).
  const clearCallInviteTimer = useCallback(() => {
    if (callInviteTimerRef.current !== null) {
      window.clearTimeout(callInviteTimerRef.current);
      callInviteTimerRef.current = null;
    }
  }, []);

  const stopActiveMediaCall = useCallback(() => {
    mediaCallRef.current?.end();
    mediaCallRef.current = null;
    setLocalCallStream(null);
    setRemoteCallStream(null);
    setCallConnectionStatus(undefined);
  }, []);

  const beginMediaCall = useCallback(
    (mode: MediaCallMode, target: string, callId: string): boolean => {
      const localFingerprint = identity?.fingerprint;
      const signaling = callSignalingRef.current;
      if (!localFingerprint || !signaling) {
        setCallConnectionStatus('failed');
        triggerPinnedToast('Signaling server is not configured');
        return false;
      }

      const privacyPrefs = loadPrivacyPrefs();
      const turnServers =
        privacyPrefs.turnServers.length > 0 ? privacyPrefs.turnServers : resolveTurnServers();
      if (privacyPrefs.webrtcRelayOnly && turnServers.length === 0) {
        setCallConnectionStatus('failed');
        triggerPinnedToast('TURN is required for relay-only calls; configure it in Settings → Privacy');
        return false;
      }

      const call = new P2PMediaCall({
        localFingerprint,
        peerFingerprint: target,
        mode,
        signaling,
        // Relay-only ICE hides the local IP from the peer; the user opts in via
        // Settings → Privacy (WebRTC IP privacy) and needs a TURN server.
        icePolicy: privacyPrefs.webrtcRelayOnly ? 'relay-only' : 'direct',
        iceServers: turnServers.length > 0 ? turnServers : undefined,
      });
      mediaCallRef.current = call;
      outgoingCallRef.current = { callId, mode, target };
      setOutgoingCall({ callId, mode, target });
      setCallConnectionStatus('connecting');

      call.onLocalStream((stream) => setLocalCallStream(stream));
      call.onRemoteStream((stream) => setRemoteCallStream(stream));
      call.onStatus((status: MediaCallStatus) => {
        if (status === 'connecting' || status === 'connected' || status === 'failed') {
          setCallConnectionStatus(status);
        }
        if (status === 'connected') {
          triggerPinnedToast(`${mode === 'voice' ? 'Voice' : 'Video'} call connected`);
        }
      });
      call.onError(() => setCallConnectionStatus('failed'));

      void call.start();
      return true;
    },
    [identity?.fingerprint, triggerPinnedToast],
  );

  // Always-on call-control socket for the active conversation. It carries
  // invite/accept/decline/end only; SDP and ICE reuse the same connection once
  // P2PMediaCall starts.
  useEffect(() => {
    const localFingerprint = identity?.fingerprint;
    if (!localFingerprint || isGroupChat) return;

    const signalingUrl = resolveSignalingUrl();
    if (!signalingUrl && !sharedCallSignaling) return;

    const client = sharedCallSignaling ?? new P2PSignalingClient({
      url: signalingUrl,
      registerFingerprint: localFingerprint,
      signingPrivateKey: identity?.privateKeyRaw ? bufferToBase64(identityPrivateKeys(identity).ed25519Secret) : undefined,
      signingPublicKey: identity?.signingPublicKey,
    });
    callSignalingRef.current = client;

    const unsubscribe = client.onMessage((message) => {
      if (message.targetFingerprint !== localFingerprint) return;
      if (!peerFingerprint || message.senderFingerprint !== peerFingerprint) return;

      const payload = (message.payload ?? {}) as {
        callId?: unknown;
        mode?: unknown;
      };
      const callId = typeof payload.callId === 'string' ? payload.callId : null;
      if (!callId) return;

      if (message.type === 'call_invite') {
        const mode = payload.mode === 'voice' || payload.mode === 'video' ? payload.mode : null;
        if (!mode) return;
        if (mediaCallRef.current || incomingCallRef.current || outgoingCallRef.current) {
          void client.sendSignal({
            type: 'call_decline',
            senderFingerprint: localFingerprint,
            targetFingerprint: message.senderFingerprint,
            payload: { callId },
          });
          return;
        }
        incomingCallRef.current = { callId, mode, from: message.senderFingerprint };
        setIncomingCall({ callId, mode, from: message.senderFingerprint });
        return;
      }

      if (message.type === 'call_accept') {
        if (outgoingCallRef.current?.callId !== callId) return;
        clearCallInviteTimer();
        const pending = outgoingCallRef.current;
        if (!beginMediaCall(pending.mode, pending.target, callId)) {
          void client.sendSignal({
            type: 'call_end',
            senderFingerprint: localFingerprint,
            targetFingerprint: pending.target,
            payload: { callId },
          });
          outgoingCallRef.current = null;
          setOutgoingCall(null);
          setIsVideoCallOpen(false);
        }
        return;
      }

      if (message.type === 'call_decline') {
        if (outgoingCallRef.current?.callId !== callId) return;
        clearCallInviteTimer();
        outgoingCallRef.current = null;
        setOutgoingCall(null);
        setIsVideoCallOpen(false);
        triggerPinnedToast('Call declined');
        return;
      }

      if (message.type === 'call_end') {
        if (incomingCallRef.current?.callId === callId) {
          incomingCallRef.current = null;
          setIncomingCall(null);
          triggerPinnedToast('Call ended');
          return;
        }
        if (outgoingCallRef.current?.callId !== callId) return;
        clearCallInviteTimer();
        stopActiveMediaCall();
        outgoingCallRef.current = null;
        setOutgoingCall(null);
        setIsVideoCallOpen(false);
        setIsVideoCallMinimized(false);
        triggerPinnedToast('Call ended');
      }
    });

    if (!sharedCallSignaling) void client.connect();
    return () => {
      unsubscribe();
      if (!sharedCallSignaling) client.close();
      if (callSignalingRef.current === client) callSignalingRef.current = null;
    };
  }, [
    beginMediaCall,
    clearCallInviteTimer,
    identity?.fingerprint,
    isGroupChat,
    peerFingerprint,
    stopActiveMediaCall,
    triggerPinnedToast,
  ]);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    if (!pendingIncomingCall || pendingIncomingCall.chatId !== chatId) return;
    if (mediaCallRef.current || incomingCallRef.current || outgoingCallRef.current) {
      onPendingIncomingCallConsumed?.();
      return;
    }
    incomingCallRef.current = {
      callId: pendingIncomingCall.callId,
      mode: pendingIncomingCall.mode,
      from: pendingIncomingCall.from,
    };
    setIncomingCall({
      callId: pendingIncomingCall.callId,
      mode: pendingIncomingCall.mode,
      from: pendingIncomingCall.from,
    });
    onPendingIncomingCallConsumed?.();
  }, [pendingIncomingCall, chatId]);
  useEffect(() => {
    outgoingCallRef.current = outgoingCall;
  }, [outgoingCall]);

  const handleStartCall = (mode: MediaCallMode) => {
    stopActiveMediaCall();
    clearCallInviteTimer();
    setCallMode(mode);
    setIsVideoCallOpen(false);
    setIsVideoCallMinimized(false);
    setIsCallMicOn(true);
    setIsCallCameraOn(mode === 'video');
    setCallConnectionStatus(undefined);

    const targetFingerprint = peerFingerprint;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    const canUseRealMedia =
      Boolean(targetFingerprint && localFingerprint && signaling) &&
      isDemo === false &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia);

    if (!canUseRealMedia || !targetFingerprint || !localFingerprint || !signaling) {
      triggerPinnedToast(
        isDemo === false && !signaling
          ? 'Signaling server is not configured'
          : 'A real peer with a verified key is required for calls',
      );
      setCallConnectionStatus('failed');
      setIsVideoCallOpen(true);
      return;
    }

    const callId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `call_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    outgoingCallRef.current = { callId, mode, target: targetFingerprint };
    setOutgoingCall({ callId, mode, target: targetFingerprint });
    setCallMode(mode);
    setIsVideoCallOpen(true);
    setCallConnectionStatus('connecting');
    triggerPinnedToast(`Calling ${profile.name}...`);

    void signaling.sendSignal({
      type: 'call_invite',
      senderFingerprint: localFingerprint,
      targetFingerprint,
      payload: { callId, mode },
    });

    callInviteTimerRef.current = window.setTimeout(() => {
      callInviteTimerRef.current = null;
      if (outgoingCallRef.current?.callId !== callId) return;
      void signaling.sendSignal({
        type: 'call_end',
        senderFingerprint: localFingerprint,
        targetFingerprint,
        payload: { callId },
      });
      outgoingCallRef.current = null;
      setOutgoingCall(null);
      setIsVideoCallOpen(false);
      setCallConnectionStatus('failed');
      triggerPinnedToast(`${profile.name} is unavailable`);
    }, 30_000);
  };

  // Group Video Call - Start a group call with all group members
  const handleStartGroupCall = (mode: MediaCallMode) => {
    if (!isGroupChat || !groupMembers.length) return;

    // Get all member fingerprints including local
    const participantFingerprints = [identity?.fingerprint, ...groupMembers].filter(Boolean) as string[];

    if (participantFingerprints.length < 2) {
      triggerPinnedToast('Need at least 2 participants for a group call');
      return;
    }

    stopActiveMediaCall();
    clearCallInviteTimer();

    // Create group call manager
    const manager = new GroupCallManager({
      localFingerprint: identity?.fingerprint || '',
      localName: account.displayName,
      localAvatar: account.avatar,
      hostFingerprint: identity?.fingerprint || '',
      mode,
      signalingUrl: resolveSignalingUrl(),
      signaling: callSignalingRef.current ?? undefined,
      icePolicy: loadPrivacyPrefs().webrtcRelayOnly ? 'relay-only' : 'direct',
      // Enable auto-scaling (mesh -> relay -> SFU) for large group calls
      // Requires DHT bootstrap nodes to be configured for full functionality
      autoScaling: true,
      onStatusChange: (status) => setGroupCallStatus(status),
      onParticipantsChange: () => {}, // State updates via manager ref
      onLocalStream: (stream) => setLocalCallStream(stream),
      onLocalScreenStream: (_stream) => {}, // handled by manager
      onError: (err) => triggerPinnedToast(`Group call error: ${err.message}`),
    });

    groupCallManagerRef.current = manager;
    setGroupCallManager(manager);

    // Start the group call
    manager.start(participantFingerprints).catch((err) => {
      triggerPinnedToast(`Failed to start group call: ${err.message}`);
      setGroupCallManager(null);
      groupCallManagerRef.current = null;
    });

    setCallMode(mode);
    setIsGroupCallOpen(true);
    triggerPinnedToast(`Starting group ${mode} call...`);
  };

  const handleAcceptIncomingCall = () => {
    const incoming = incomingCall;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    if (!incoming || !localFingerprint || !signaling) return;

    incomingCallRef.current = null;
    setIncomingCall(null);
    setCallMode(incoming.mode);
    setIsVideoCallOpen(true);
    setIsVideoCallMinimized(false);
    setIsCallMicOn(true);
    setIsCallCameraOn(incoming.mode === 'video');

    void signaling.sendSignal({
      type: 'call_accept',
      senderFingerprint: localFingerprint,
      targetFingerprint: incoming.from,
      payload: { callId: incoming.callId },
    });
    if (!beginMediaCall(incoming.mode, incoming.from, incoming.callId)) {
      void signaling.sendSignal({
        type: 'call_end',
        senderFingerprint: localFingerprint,
        targetFingerprint: incoming.from,
        payload: { callId: incoming.callId },
      });
      setIsVideoCallOpen(false);
    }
  };

  const _handleDeclineIncomingCall = () => {
    const incoming = incomingCall;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    if (incoming && localFingerprint && signaling) {
      void signaling.sendSignal({
        type: 'call_decline',
        senderFingerprint: localFingerprint,
        targetFingerprint: incoming.from,
        payload: { callId: incoming.callId },
      });
    }
    incomingCallRef.current = null;
    setIncomingCall(null);
  };



  const handleStartVideoCall = () => handleStartCall('video');
  const handleStartVoiceCall = () => handleStartCall('voice');

  const handleEndVideoCall = (durationFormatted: string) => {
    const mode = callMode;
    const pendingCall = outgoingCallRef.current ?? outgoingCall;
    const callId = pendingCall?.callId;
    const target = pendingCall?.target;
    const localFingerprint = identity?.fingerprint;
    if (callId && target && localFingerprint) {
      void callSignalingRef.current?.sendSignal({
        type: 'call_end',
        senderFingerprint: localFingerprint,
        targetFingerprint: target,
        payload: { callId },
      });
    }
    clearCallInviteTimer();
    outgoingCallRef.current = null;
    setOutgoingCall(null);
    stopActiveMediaCall();
    setIsVideoCallOpen(false);
    setIsVideoCallMinimized(false);
    triggerPinnedToast(`${mode === 'voice' ? 'Voice' : 'Video'} call ended • ${durationFormatted}`);

    // Add a record to chat history
    const callRecordMsg: ChatMessage = {
      id: 'call-' + Date.now(),
      senderId: 'me',
      text: `${mode === 'voice' ? '📞 Voice' : '📹 Video'} call with ${profile.name.split(' ')[0]} • Duration: ${durationFormatted}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };
    setMessages((prev) => [...prev, callRecordMsg]);
  };

  // Group call end handler
  const handleEndGroupCall = (durationFormatted: string) => {
    const mode = callMode;
    groupCallManagerRef.current?.end();
    groupCallManagerRef.current = null;
    setGroupCallManager(null);
    setIsGroupCallOpen(false);
    triggerPinnedToast(`Group ${mode === 'voice' ? 'voice' : 'video'} call ended • ${durationFormatted}`);

    // Add a record to chat history
    const callRecordMsg: ChatMessage = {
      id: 'call-' + Date.now(),
      senderId: 'me',
      text: `📹 Group ${mode === 'voice' ? 'voice' : 'video'} call with ${groupMembers.length + 1} participant${groupMembers.length !== 0 ? 's' : ''} • Duration: ${durationFormatted}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };
    setMessages((prev) => [...prev, callRecordMsg]);
  };

  const handleDeclineIncomingGroupCall = () => {
    const incoming = incomingCall;
    const localFingerprint = identity?.fingerprint;
    const signaling = callSignalingRef.current;
    if (incoming && localFingerprint && signaling) {
      void signaling.sendSignal({
        type: 'call_decline',
        senderFingerprint: localFingerprint,
        targetFingerprint: incoming.from,
        payload: { callId: incoming.callId },
      });
    }
    incomingCallRef.current = null;
    setIncomingCall(null);

    // Leave a missed-call record; there is no duration for a declined call.
    const callRecordMsg: ChatMessage = {
      id: 'call-' + Date.now(),
      senderId: 'me',
      text: `📞 Missed ${incoming?.mode === 'video' ? 'video' : 'voice'} call from ${profile.name.split(' ')[0]}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
    };
    setMessages((prev) => [...prev, callRecordMsg]);
  };

  useEffect(() => {
    return () => {
      mediaCallRef.current?.end();
      mediaCallRef.current = null;
      if (callInviteTimerRef.current !== null) {
        window.clearTimeout(callInviteTimerRef.current);
        callInviteTimerRef.current = null;
      }
      incomingCallRef.current = null;
      outgoingCallRef.current = null;
      setIncomingCall(null);
      setOutgoingCall(null);
      setIsVideoCallOpen(false);
    };
  }, [chatId]);

  // Pinned Messages Handlers
  const handleTogglePinMessage = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id === msgId) {
          const nextState = !m.isPinned;
          triggerPinnedToast(nextState ? 'Message pinned to header' : 'Message unpinned');
          return { ...m, isPinned: nextState };
        }
        return m;
      })
    );
    setActiveReactionMsgId(null);
  };

  const handleUnpinMessage = (msgId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, isPinned: false } : m))
    );
    triggerPinnedToast('Message unpinned');
  };

  const handlePrevPin = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPinIndex((prev) => (prev > 0 ? prev - 1 : pinnedMessages.length - 1));
  };

  const handleNextPin = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPinIndex((prev) => (prev < pinnedMessages.length - 1 ? prev + 1 : 0));
  };

  const handleJumpToMessage = (msgId: string) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(msgId);
      setTimeout(() => setHighlightedMsgId(null), 2400);
    }
  };

  // Send Button Long Press for Send Options
  const handleSendPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    isSendLongPressTriggeredRef.current = false;
    sendLongPressTimerRef.current = setTimeout(() => {
      isSendLongPressTriggeredRef.current = true;
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(50);
      }
      setIsSendOptionsOpen(true);
    }, 450);
  };

  const handleSendPointerUp = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (sendLongPressTimerRef.current) {
      clearTimeout(sendLongPressTimerRef.current);
      sendLongPressTimerRef.current = null;
    }
    if (!isSendLongPressTriggeredRef.current) {
      handleSendMessage();
    }
  };

  const handleSendPointerCancel = () => {
    if (sendLongPressTimerRef.current) {
      clearTimeout(sendLongPressTimerRef.current);
      sendLongPressTimerRef.current = null;
    }
  };

  const handleScheduleMessage = (targetDate: Date, formattedTime: string, repeat?: RepeatFrequency) => {
    const text = inputTextRef.current.trim();
    if (!text && !recordedVoiceNote) return;

    const newItem: ScheduledMessageItem = {
      id: 'sched-' + Date.now(),
      text: text || undefined,
      voiceNote: recordedVoiceNote || undefined,
      targetTimestamp: targetDate.getTime(),
      formattedTime,
      repeat: repeat || 'none',
    };

    setScheduledMessages((prev) => [...prev, newItem]);
    setInputText('');
    setRecordedVoiceNote(null);
    triggerPinnedToast(`Message scheduled (${formattedTime})${repeat && repeat !== 'none' ? `, repeats ${repeat}` : ''}`);
  };

  // Voice Recording Handlers
  const handleSendVoiceNote = (customNote?: VoiceNoteData) => {
    const noteToSend = customNote || recordedVoiceNote;
    if (!noteToSend) return;

    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      voiceNote: noteToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setRecordedVoiceNote(null);
    setReplyingTo(null);

    setMessages((prev) => [...prev, newMessage]);
    appendConversationHistory(chatId, [newMessage]);

    // Confirm after a short delay (voice notes are sent via P2P)
    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, deliveryStatus: 'sent' as const } : m)),
      );
    }, 600);
  };

  // Video Recording Handlers
  const handleSendVideoNote = (customNote?: VideoNoteData) => {
    const noteToSend = customNote || recordedVideoNote;
    if (!noteToSend) return;

    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      videoNote: noteToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.videoNote ? t('chat.videoMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setRecordedVideoNote(null);
    setShowVideoMemo(false);
    setReplyingTo(null);

    setMessages((prev) => [...prev, newMessage]);
    appendConversationHistory(chatId, [newMessage]);

    // Confirm after a short delay (video notes are sent via P2P)
    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, deliveryStatus: 'sent' as const } : m)),
      );
    }, 600);
  };

  // Video Message Handlers (full video messages with reactions)
  const handleSendVideoMessage = (videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => {
    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      videoMessage: {
        url: videoMessage.url,
        thumbnail: videoMessage.thumbnail,
        duration: videoMessage.duration,
        durationSeconds: videoMessage.durationSeconds,
        width: videoMessage.width,
        height: videoMessage.height,
        reactions: [],
      },
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || t('chat.videoMessage'),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setReplyingTo(null);

    setMessages((prev) => [...prev, newMessage]);
    appendConversationHistory(chatId, [newMessage]);

    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, deliveryStatus: 'sent' as const } : m)),
      );
    }, 600);
  };

  const _handleCycleChatTheme = () => {
    const isPremiumTheme = chatTheme !== 'default';
    if (isPremiumTheme && !canUse('chat_themes')) {
      checkout();
      return;
    }
    const next =
      chatTheme === 'emerald'
        ? 'default'
        : Object.keys(PREMIUM_THEMES).includes(chatTheme)
          ? (['default', 'sapphire', 'amethyst', 'emerald'] as const)[
              (['default', 'sapphire', 'amethyst', 'emerald'] as const).indexOf(chatTheme) + 1
            ]
          : 'default';
    if (next !== 'default' && !canUse('chat_themes')) {
      checkout();
      return;
    }
    updateAppSetting('chatColorTheme', next);
  };

  // Pointer, Swipe-to-Reply & Double-tap Handlers
  const isInteractiveGestureTarget = (target: EventTarget | null): boolean =>
    target instanceof Element &&
    target.closest('button, a, input, textarea, select, [role="button"]') !== null;

  const resetSwipeState = () => {
    swipeOffsetRef.current = 0;
    setSwipeOffset(0);
    swipingMsgIdRef.current = null;
    setSwipingMsgId(null);
    isDraggingRef.current = false;
    swipeTriggeredRef.current = false;
  };

  const handlePointerDown = (e: React.PointerEvent, msgId: string) => {
    // Touch and pen never report `button`; only a secondary mouse button is a
    // real rejection here (right-click, middle-click).
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isInteractiveGestureTarget(e.target)) return;

    // Forward-select mode uses taps only; suppress long-press and swipe gestures.
    if (isForwardSelecting) {
      pointerStartPosRef.current = null;
      return;
    }

    if (swipingMsgIdRef.current && swipingMsgIdRef.current !== msgId) {
      resetSwipeState();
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
        setActiveReactionMsgId(msgId);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(40);
        }
      }
    }, 400);
  };

  const handlePointerMove = (e: React.PointerEvent, msg: ChatMessage) => {
    if (!pointerStartPosRef.current) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return;
    if (isForwardSelecting) return;

    const dx = e.clientX - pointerStartPosRef.current.x;
    const dy = e.clientY - pointerStartPosRef.current.y;

    // Detect horizontal swipe to the right (reply)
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

      // Trigger threshold haptic when crossing 42px
      if (dampedOffset >= 42 && !swipeTriggeredRef.current) {
        swipeTriggeredRef.current = true;
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(35);
        }
      } else if (dampedOffset < 42 && swipeTriggeredRef.current) {
        swipeTriggeredRef.current = false;
      }
    }
    // Detect horizontal swipe to the left (pin)
    else if (dx < -8 && Math.abs(dx) > Math.abs(dy)) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }

      isDraggingRef.current = true;
      const maxOffset = 76;
      const dampedOffset = Math.min(maxOffset, Math.max(0, -dx * 0.58));

      swipingMsgIdRef.current = msg.id;
      setSwipingMsgId(msg.id);
      swipeOffsetRef.current = -dampedOffset;
      setSwipeOffset(-dampedOffset);

      // Trigger threshold haptic when crossing 42px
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

  const handlePointerUp = (e: React.PointerEvent, msg: ChatMessage) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    const fromInteractiveChild = isInteractiveGestureTarget(e.target);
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
      // Right swipe → reply
      if (finalOffset >= 42 && !isForwardSelecting && !fromInteractiveChild) {
        handleReplyMessage(msg);
        triggerPinnedToast(
          msg.senderId === 'me'
            ? t('chat.replyingToMyself')
            : t('chat.replyingToUser', { name: profile.name })
        );
        setTimeout(() => {
          mainInputRef.current?.focus();
        }, 80);
      }
      // Left swipe → pin/unpin
      else if (finalOffset <= -42 && !isForwardSelecting && !fromInteractiveChild) {
        handlePinMessage(msg.id);
        triggerPinnedToast(
          msg.isPinned
            ? t('chat.messageUnpinned', { defaultValue: 'Message unpinned' })
            : t('chat.messagePinned', { defaultValue: 'Message pinned' })
        );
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

    // Forward-selecting mode: toggle selection on tap
    if (isForwardSelecting) {
      handleToggleForwardSelect(msg.id);
      return;
    }

    // Double-tap detection → quick ❤️ reaction (Telegram-style)
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev.id === msg.id && now - prev.time < 320) {
      handleSelectReaction(msg.id, '❤️');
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
      resetSwipeState();
    }
  };

  // useOptimistic for reactions - tracks pending reaction updates
  const [optimisticReactions, updateReactionOptimistic] = useOptimistic(
    messages,
    (currentMessages: ChatMessage[], action: { type: 'reaction'; msgId: string; emoji: string }) => {
      return currentMessages.map((msg) => {
        if (msg.id !== action.msgId) return msg;

        const existing = msg.reactions || [];
        const existingReaction = existing.find((r) => r.emoji === action.emoji);

        let updatedReactions;
        if (existingReaction) {
          if (existingReaction.fromMe) {
            if (existingReaction.count <= 1) {
              updatedReactions = existing.filter((r) => r.emoji !== action.emoji);
            } else {
              updatedReactions = existing.map((r) =>
                r.emoji === action.emoji ? { ...r, count: r.count - 1, fromMe: false } : r
              );
            }
          } else {
            updatedReactions = existing.map((r) =>
              r.emoji === action.emoji ? { ...r, count: r.count + 1, fromMe: true } : r
            );
          }
        } else {
          updatedReactions = [...existing, { emoji: action.emoji, count: 1, fromMe: true }];
        }

        return { ...msg, reactions: updatedReactions };
      });
    }
  );

  // Ref to track latest reaction state for race-condition-free toggling
  const reactionStateRef = useRef<Map<string, Map<string, boolean>>>(new Map());

  // Keep ref in sync with optimisticReactions
  useEffect(() => {
    const map = new Map<string, Map<string, boolean>>();
    optimisticReactions.forEach(msg => {
      const emojiMap = new Map<string, boolean>();
      msg.reactions?.forEach(r => {
        if (r.fromMe) emojiMap.set(r.emoji, true);
      });
      if (emojiMap.size > 0) map.set(msg.id, emojiMap);
    });
    reactionStateRef.current = map;
  }, [optimisticReactions]);

  const handleSelectReaction = (msgId: string, emoji: string) => {
    // Use ref for latest state to avoid race conditions with rapid clicks
    const myReactions = reactionStateRef.current.get(msgId);
    const hasReacted = myReactions?.get(emoji) ?? false;
    
    // Optimistically update ref immediately
    const newMap = new Map(reactionStateRef.current);
    const emojiMap = new Map(myReactions || []);
    emojiMap.set(emoji, !hasReacted);
    newMap.set(msgId, emojiMap);
    reactionStateRef.current = newMap;
    
    startTransition(() => {
      updateReactionOptimistic({ type: 'reaction', msgId, emoji });
    });

    if (hasReacted) {
      triggerPinnedToast(`Removed reaction ${emoji}`);
    } else {
      triggerPinnedToast(`Reacted ${emoji}`);
    }

    setActiveReactionMsgId(null);
  };

  // Keep the early slide-to-select listener pointed at the newest handler.
  selectReactionRef.current = handleSelectReaction;

  const handleOpenReactionPicker = (msgId: string, event?: React.PointerEvent) => {
    setReactionPickerMsgId(msgId);
    setActiveReactionMsgId(null);
    if (event) {
      event.stopPropagation();
    }
  };

  const handleCloseReactionPicker = () => {
    setReactionPickerMsgId(null);
  };

  // Final merged messages combining base messages, optimistic messages, and optimistic reactions
  const mergedMessages = useMemo(() => {
    // Start with confirmed messages (has reactions from others)
    const base = [...messages];
    // Apply optimistic message updates (pending sends, read status)
    const withOptimistic = base.map((msg) => {
      const opt = optimisticMessages.find((m) => m.id === msg.id);
      return opt ?? msg;
    }).concat(
      optimisticMessages.filter(
        (opt) => !messages.some((m) => m.id === opt.id)
      )
    );
    // Apply optimistic reactions on top
    if (optimisticReactions.length === 0) return withOptimistic;
    return withOptimistic.map((msg) => {
      const opt = optimisticReactions.find((m) => m.id === msg.id);
      return opt ?? msg;
    });
  }, [messages, optimisticMessages, optimisticReactions]);

  const handleAddReaction = (msgId: string, emoji: string) => {
    handleSelectReaction(msgId, emoji);
  };

  const handleRemoveReaction = (msgId: string, emoji: string) => {
    handleSelectReaction(msgId, emoji);
  };

  /**
   * Inline-button press: emits a callback_query update to the bot runtime
   * (docs/bots-roadmap.md §B2). The bot's answerCallbackQuery surfaces as a
   * toast. Bot dispatch goes through the session bot runtime (B1); without
   * one installed, the press is a no-op with a hint toast.
   */
  const handleBotCallback = (botId: string, messageId: string, callbackData: string) => {
    const dispatched = onBotCallback?.(botId, chatId, messageId, callbackData);
    if (!dispatched) {
      triggerPinnedToast(t('chat.callbackToast', { text: callbackData }));
    }
  };

  const handleCopyMessage = (msg: ChatMessage) => {
    if (msg.text) {
      void navigator.clipboard
        ?.writeText(msg.text)
        .then(() => triggerPinnedToast(t('common.copied')))
        .catch(() => triggerPinnedToast(t('common.copyFailed', 'Could not copy')));
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 1800);
    }
    setActiveReactionMsgId(null);
  };

  const handleTranslateMessage = async (msg: ChatMessage) => {
    if (!msg.text) return;

    const targetLang = getUserPreferredLanguage();
    setTranslatingMsgId(msg.id);

    try {
      const result = await translateText(msg.text, targetLang, 'auto');
      setTranslationResult({
        msgId: msg.id,
        translatedText: result.translatedText,
      });
      triggerPinnedToast(`Translated to ${targetLang.toUpperCase()}`);
    } catch (error) {
      console.error('Translation failed:', error);
      triggerPinnedToast(t('chat.translateFailed', 'Translation failed'));
    } finally {
      setTranslatingMsgId(null);
      setActiveReactionMsgId(null);
    }
  };

  const handleReplyMessage = (msg: ChatMessage) => {
    setReplyingTo(msg);
    setActiveReactionMsgId(null);
    voiceMemoRef.current?.cancelRecording();
    setIsAttachmentMenuOpen(false);
    setIsEmojiPickerOpen(false);
    const preview = msg.text || (msg.voiceNote ? t('profile.voiceMessage', { duration: msg.voiceNote.duration }) : t('chat.photoAttachment'));
    const sender = msg.senderId === 'me' ? t('chat.replyingToMyself') : t('chat.replyingToUser', { name: profile.name });
    triggerPinnedToast(`${sender}: "${preview.slice(0, 26)}${preview.length > 26 ? '...' : ''}"`);
    setHighlightedMsgId(msg.id);
    setTimeout(() => {
      mainInputRef.current?.focus();
      const node = messagesScrollRef.current;
      if (node) node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
    }, 60);
  };

  // Forward handlers
  const handleStartForward = (msgId: string) => {
    setActiveReactionMsgId(null);
    setIsForwardSelecting(true);
    setForwardSelectedIds(new Set([msgId]));
    triggerPinnedToast('Selecting messages to forward');
  };

  // Edit / delete handlers
  const handleStartEdit = (msg: ChatMessage) => {
    setActiveReactionMsgId(null);
    setEditingMsgId(msg.id);
    setEditingText(msg.text || '');
  };

  const handleCancelEdit = () => {
    setEditingMsgId(null);
    setEditingText('');
  };

  const handleSaveEdit = () => {
    if (!editingMsgId) return;
    const text = editingText.trim();
    if (!text) return;
    setMessages((prev) => editMessage(prev, editingMsgId, text, Date.now()));
    setEditingMsgId(null);
    setEditingText('');
  };

  const handlePinMessage = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, isPinned: !m.isPinned } : m))
    );
  };

  const handleReportMessage = (msgId: string) => {
    // Open report modal - for now just show a toast
    // In a full implementation, this would open a modal with report reasons
    triggerPinnedToast(t('chat.messageReported', { defaultValue: 'Message reported' }));
  };

  // Duration of the bubble-collapse animation (must match .msg-deleting in
  // index.css). The bubble stays in the DOM for this long, then is removed
  // from state so nothing — not even the "deleted" placeholder — remains.
  const DELETE_ANIMATION_MS = 300;
  const DELETE_UNDO_MS = 5000;

  const handleDeleteMessage = (msgId: string, forEveryone: boolean = true) => {
    if (editingMsgId === msgId) handleCancelEdit();

    // Keep a copy so the Undo toast can put the message back where it was.
    // The clone is taken before the secure wipe, which mutates the object.
    const index = mergedMessages.findIndex((m) => m.id === msgId);
    const removed = index >= 0 ? { ...mergedMessages[index] } : undefined;
    if (forEveryone && dbInstance.isReady()) {
      void dbInstance.deleteEncryptedMessage(msgId).catch((error: unknown) => {
        console.error('Failed to remove deleted encrypted message:', error);
        triggerPinnedToast(
          `Deleted message storage cleanup failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
    }

    // Start the collapse animation on the original bubble (it keeps its
    // content while it fades). The message is wiped and physically removed
    // from state once the animation finishes, so no "deleted" placeholder
    // is left behind afterwards.
    setDeletingMsgId(msgId);
    window.setTimeout(() => {
      // "Delete for everyone" scrubs the secure payload; the undo snapshot is
      // a separate object, so the restored row still carries its text.
      setMessages((prev) =>
        prev.filter((m) => {
          if (m.id !== msgId) return true;
          if (forEveryone) {
            secureWipeMessage(m as unknown as Parameters<typeof secureWipeMessage>[0]);
          }
          return false;
        }),
      );
      setDeletingMsgId((cur) => (cur === msgId ? null : cur));
      if (removed) {
        setDeletedUndo({ message: removed, index });
        if (undoDeleteTimer.current) clearTimeout(undoDeleteTimer.current);
        undoDeleteTimer.current = setTimeout(() => setDeletedUndo(null), DELETE_UNDO_MS);
      }
    }, DELETE_ANIMATION_MS);
  };

  const handleUndoDelete = () => {
    const pending = deletedUndo;
    if (undoDeleteTimer.current) {
      clearTimeout(undoDeleteTimer.current);
      undoDeleteTimer.current = null;
    }
    setDeletedUndo(null);
    if (!pending) return;
    setMessages((prev) => {
      const next = [...prev];
      next.splice(Math.min(pending.index, next.length), 0, pending.message);
      return next;
    });
  };

  const handleToggleForwardSelect = (msgId: string) => {
    setForwardSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) {
        next.delete(msgId);
        if (next.size === 0) {
          setIsForwardSelecting(false);
        }
      } else {
        next.add(msgId);
      }
      return next;
    });
  };

  const handleCancelForward = () => {
    setIsForwardSelecting(false);
    setForwardSelectedIds(new Set());
    triggerPinnedToast('Forward selection cancelled');
  };

  const handleOpenForwardModal = () => {
    if (forwardSelectedIds.size === 0) {
      setIsForwardSelecting(false);
      return;
    }
    setIsForwardModalOpen(true);
  };  const handleForwardToChat = (targetChatId: string) => {
    const selectedMsgs = mergedMessages.filter((m) => forwardSelectedIds.has(m.id) && !m.deleted);

    if (selectedMsgs.length === 0) {
      setIsForwardModalOpen(false);
      setIsForwardSelecting(false);
      setForwardSelectedIds(new Set());
      triggerPinnedToast('No messages to forward');
      return;
    }

    const newMsgs: ChatMessage[] = selectedMsgs.map((m) => ({
      ...m,
      id: 'fwd-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      senderId: 'me' as const,
      forwardedFrom: m.senderId === 'me' ? t('common.you') : profile.name,
      text: m.deleted ? undefined : m.text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: undefined,
      editedAt: undefined,
    }));

    const targetName = MOCK_CHATS.find((c) => c.id === targetChatId)?.name || 'contact';

    // Persist into the target chat history so forwarded messages are there when opened.
    appendConversationHistory(targetChatId, newMsgs);

    // If forwarding back into the currently open chat, update local state too.
    if (targetChatId === chatId) {
      setMessages((prev) => [...prev, ...newMsgs]);
    }

    triggerPinnedToast(`Forwarded ${newMsgs.length} message${newMsgs.length > 1 ? 's' : ''} to ${targetName}`);

    setIsForwardModalOpen(false);
    setIsForwardSelecting(false);
    setForwardSelectedIds(new Set());
  };

  const handleAttachItem = (type: 'photo' | 'location' | 'document' | 'voice' | 'poll' | 'stickers' | 'video' | 'ai') => {
    setIsAttachmentMenuOpen(false);
    setIsEmojiPickerOpen(false);
    setIsRecordingVoice(false);
    setIsRecordingVideo(false);
    voiceMemoRef.current?.cancelRecording();
    videoMemoRef.current?.cancelRecording();
    if (type === 'voice') {
      voiceMemoRef.current?.startRecording();
      return;
    }
    if (type === 'video') {
      setShowVideoMemo(true);
      return;
    }
    if (type === 'photo' || type === 'document') {
      setIsFileModalOpen(true);
      return;
    }
    if (type === 'poll') {
      setIsPollModalOpen(true);
      return;
    }
    if (type === 'stickers') {
      setIsEmojiPickerOpen(false);
      setIsStickerDrawerOpen(true);
      return;
    }
    if (type === 'location') {
      setIsLocationModalOpen(true);
      return;
    }
    if (type === 'ai') {
      setShowAIAssistant(true);
      return;
    }

    const messageId = 'm-' + Date.now();
    let newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: '📄 Summer_Trip_Schedule.pdf (2.4 MB - Document attached)',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    triggerPinnedToast('Document attached');

    setMessages((prev) => [...prev, newMsg]);
    setReplyingTo(null);

    // Transition read status after 600ms
    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    }, 600);

    setTimeout(() => {
      setTypingActivity('typing');
      setIsTyping(true);
    }, 850);

    // Квитанция о прочтении приходит по реальному P2P-каналу (через receiptManager),
    // а не симулируется через setTimeout.
  };

  const handleCreatePoll = (poll: PollData) => {
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: `📊 ${poll.question}`,
      poll,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, newMsg]);
    setReplyingTo(null);
    triggerPinnedToast(t('poll.pollCreated', 'Poll created!'));

    if (isGroupChat) {
      setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
        );
      }, 600);
      appendConversationHistory(chatId, [newMsg]);
      return;
    }

    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    }, 600);

    // Голоса в опросе приходят по реальному P2P-каналу, а не симулируются.
  };

  const handleVotePoll = (pollId: string, optionId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (!m.poll || m.poll.id !== pollId) return m;
        const curPoll = m.poll;
        const updatedOptions = curPoll.options.map((opt) => {
          if (opt.id === optionId) {
            const nowVoted = !opt.votedByMe;
            return {
              ...opt,
              votedByMe: nowVoted,
              votes: nowVoted ? opt.votes + 1 : Math.max(0, opt.votes - 1),
            };
          }
          if (!curPoll.allowsMultiple && opt.votedByMe) {
            return {
              ...opt,
              votedByMe: false,
              votes: Math.max(0, opt.votes - 1),
            };
          }
          return opt;
        });
        const total = updatedOptions.reduce((s, o) => s + o.votes, 0);
        return {
          ...m,
          poll: {
            ...curPoll,
            options: updatedOptions,
            totalVotes: total,
          },
        };
      })
    );
  };

  const handleRetractVote = (pollId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (!m.poll || m.poll.id !== pollId) return m;
        const updatedOptions = m.poll.options.map((opt) => ({
          ...opt,
          votedByMe: false,
          votes: opt.votedByMe ? Math.max(0, opt.votes - 1) : opt.votes,
        }));
        const total = updatedOptions.reduce((s, o) => s + o.votes, 0);
        return {
          ...m,
          poll: {
            ...m.poll,
            options: updatedOptions,
            totalVotes: total,
          },
        };
      })
    );
  };

  /**
   * "Insert, don't send" mode: drop the sticker into the composer so it can be
   * sent together with text. The picker closes and the keyboard comes back.
   */
  const handleInsertStickerText = (sticker: StickerData) => {
    const snippet = `${sticker.emoji} ${sticker.name}`;
    setInputText((prev) => (prev.trim() ? `${prev} ${snippet}` : snippet));
    setIsStickerDrawerOpen(false);
    setIsEmojiPickerOpen(false);
    mainInputRef.current?.focus();
  };

  const handleSendSticker = (sticker: StickerData) => {
    setIsEmojiPickerOpen(false);
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: `${sticker.emoji} ${sticker.name}`,
      sticker,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    // Optimistic update for sticker
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMsg });
    });
    setReplyingTo(null);

    if (isGroupChat) {
      setTimeout(() => {
        confirmOptimisticMessage(messageId);
      }, 600);
      appendConversationHistory(chatId, [newMsg]);
      return;
    }

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  };

  const handleSendGif = (gifUrl: string, title?: string) => {
    setIsEmojiPickerOpen(false);
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      images: [gifUrl],
      text: title || 'GIF',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    // Optimistic update for GIF
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMsg });
    });
    setReplyingTo(null);

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  };

  const handleSendLocation = (location: LocationData) => {
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: `📍 ${location.title}`,
      location,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    // Optimistic update for location
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMsg });
    });
    setReplyingTo(null);
    triggerPinnedToast(location.isLive ? 'Live location shared' : 'Location sent');

    if (isGroupChat) {
      setTimeout(() => {
        confirmOptimisticMessage(messageId);
      }, 600);
      appendConversationHistory(chatId, [newMsg]);
      return;
    }

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  };

  const startLocalFileTransfer = (fileName: string, data: Uint8Array) => {
    void fileTransferManager.startTransfer(chatId, fileName, data).catch((error: unknown) => {
      triggerPinnedToast(
        `${t('chat.fileTransferFailed')}: ${error instanceof Error ? error.message : fileName}`,
      );
    });
  };

  const handleDownloadDocument = (docName: string) => {
    startLocalFileTransfer(
      docName,
      new TextEncoder().encode(`P2P File Transfer Payload for ${docName}`),
    );
  };

  const handleSendAttachmentFromModal = (payload: {
    text?: string;
    images?: string[];
    document?: DocumentAttachment;
  }) => {
    if (payload.document) {
      startLocalFileTransfer(
        payload.document.name,
        new TextEncoder().encode(`P2P File Transfer Payload for ${payload.document.name}`),
      );
    }
    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: payload.text,
      images: payload.images,
      document: payload.document,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    // Optimistic update for attachment
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });
    setReplyingTo(null);
    setStagedAttachment(null);
    triggerPinnedToast(
      payload.images
        ? `Sent ${payload.images.length} photo(s)`
        : payload.document
        ? `Sent ${payload.document.name}`
        : 'Attachment sent'
    );

    if (isGroupChat) {
      setTimeout(() => {
        confirmOptimisticMessage(messageId);
      }, 500);
      appendConversationHistory(chatId, [newMessage]);
      return;
    }

    // Transition read status after 500ms
    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 500);

    // Katie begins real-time typing after 750ms
    setTimeout(() => {
      setTypingActivity('typing');
      setIsTyping(true);
    }, 750);

    // Ответы собеседника приходят по реальному P2P-каналу (nova:p2p:message),
    // а не симулируются через setTimeout.
  };

  

  // Suggestions follow the last message, so they vanish the moment we send.
  const lastMessage = mergedMessages[mergedMessages.length - 1];
  const smartReplySuggestions = useMemo(
    () =>
      lastMessage && lastMessage.senderId !== 'me' && lastMessage.text
        ? suggestSmartReplies(lastMessage.text)
        : [],
    [lastMessage],
  );

  const handleSendSmartReply = (reply: string) => {
    handleSendMessage(reply);
  };

  const handleSendMessage = (customText?: string, forcedReplyTo?: ChatMessage | null) => {
    const text = (customText ?? inputTextRef.current).trim();

    const messageId = 'm-' + Date.now();
    const activeReply = forcedReplyTo !== undefined ? forcedReplyTo : replyingTo;
    const currentAttachment = stagedAttachment;
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: text || undefined,
      images: currentAttachment?.images,
      document: currentAttachment?.document,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
            viewOnce: viewOnceMode || undefined,
      replyTo: activeReply
        ? {
            id: activeReply.id,
            text: activeReply.text || (activeReply.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: activeReply.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    // Optimistic update: add message immediately with 'queued' status
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });
    // Announce sent message assertively for screen readers
    if (text) {
      announce(`${t('common.you')}: ${text}`, 'assertive');
    }
    playSound('outgoing');
    // Deliver the user's message to the bot runtime, if this is a bot chat.
    if (botId && text && getBotSession) {
      // Show "bot typing" while the bot processes the message.
      setBotTyping(true);
      void getBotSession().deliverMessage(botId, {
        type: 'message',
        payload: {
          messageId: newMessage.id,
          chat: { id: chatId, kind: 'direct' },
          text,
          isCommand: text.startsWith('/'),
          command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
          mentionsBot: false,
          from: 'me',
          timestamp: Date.now(),
        },
      });
    }
    if (text) {
      const promise = isGroupChat
        ? groupManager.sendText(text)
        : encryptAndSendMessage(chatId, text, {
            messageId,
            expiresAt: newMessage.expiresAt,
          });
      void promise.then(() => {
        // Confirm optimistic update
        confirmOptimisticMessage(messageId);
      }).catch((err) => {
        console.warn('Message send failed:', err);
        // Rollback optimistic update to error state
        errorOptimisticMessage(messageId, err instanceof Error ? err : new Error(String(err)));
      });
    }
    if (currentAttachment?.document) {
      startLocalFileTransfer(
        currentAttachment.document.name,
        new TextEncoder().encode(`P2P File Transfer Payload for ${currentAttachment.document.name}`),
      );
    }
    // Bot typing indicator: when chatting with a bot, show "typing" briefly
    // to simulate the bot composing a reply (receipts path reused per B2).
    if (botId) {
      setBotTyping(true);
      setTimeout(() => setBotTyping(false), 1800);
    }
    void receiptManager.sendReceipt(chatId, chatId, 'typing_stop');
    clearDraft(chatId);
    if (!customText) {
      setInputText('');
    }
    setReplyingTo(null);
    setStagedAttachment(null);

    if (sendSilently) {
      appendConversationHistory(chatId, [newMessage]);
      return;
    }
  };

  const giftFailureText = useCallback(
    (error?: string) => {
      switch (error) {
        case 'payment window blocked':
          return t('gift.paymentBlocked');
        case 'waiting for payment':
          return t('gift.paymentPending');
        case 'another gift pending':
          return t('gift.pendingOrder');
        case 'checkout unavailable':
          return t('gift.unavailable');
        default:
          return t('gift.purchaseFailed');
      }
    },
    [t],
  );

  /** Buys a gift and sends the one-time code as an ordinary E2EE message. */
  const handleSendGift = async (planId: GiftPlanId, occasion: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because' = 'just-because') => {
    if (isGiftSending) return;
    const plan = getGiftPlan(planId);
    if (!plan) return;

    setIsGiftSending(true);
    setGiftPurchaseError(null);
    try {
      const purchase = await purchasePremiumGiftCode(chatId, { plan: plan.id });
      if (!purchase.ok || !purchase.giftCode) {
        setGiftPurchaseError(giftFailureText(purchase.error));
        return;
      }

      const messageId = `gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const message: ChatMessage = {
        id: messageId,
        senderId: 'me',
        gift: {
          code: purchase.giftCode,
          plan: plan.id,
          days: plan.days,
          occasion,
          status: 'unclaimed',
        },
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: Date.now(),
        isRead: false,
        deliveryStatus: 'queued',
      };
      setMessages((prev) => [...prev, message]);
      appendConversationHistory(chatId, [message]);
      setIsGiftPickerOpen(false);
      setIsGiftSending(false);
      playSound('outgoing');

      const encoded = encodeGiftMessage({
        messageId,
        code: purchase.giftCode,
        plan: plan.id,
        days: plan.days,
        occasion,
      });
      void encryptAndSendMessage(chatId, encoded, { messageId })
        .then(() => {
          setMessages((prev) =>
            prev.map((entry) =>
              entry.id === messageId ? { ...entry, deliveryStatus: 'sent' as const } : entry,
            ),
          );
        })
        .catch(() => {
          setMessages((prev) =>
            prev.map((entry) =>
              entry.id === messageId ? { ...entry, deliveryStatus: 'error' as const } : entry,
            ),
          );
          triggerPinnedToast(t('gift.deliveryFailed'));
        });
    } catch {
      setGiftPurchaseError(t('gift.purchaseFailed'));
    } finally {
      setIsGiftSending(false);
    }
  };

  /** Sends a claimed collectible gift as an ordinary E2EE message. */
  const handleSendCollectibleGift = async (collectibleGift: CollectibleGiftData) => {
    const messageId = `collectible-gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const message: ChatMessage = {
      id: messageId,
      senderId: 'me',
      collectibleGift: {
        ...collectibleGift,
        code: collectibleGift.code,
        status: 'unclaimed',
      },
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
      isRead: false,
      deliveryStatus: 'queued',
    };
    setMessages((prev) => [...prev, message]);
    appendConversationHistory(chatId, [message]);
    setIsCollectibleGiftPickerOpen(false);
    playSound('outgoing');

    // Encode collectible gift message (similar to premium gift but with collectible data)
    const encoded = `nova-collectible-gift:v1:${JSON.stringify({
      v: 1,
      id: messageId,
      code: collectibleGift.code,
      seriesId: collectibleGift.seriesId,
      seriesName: collectibleGift.seriesName,
      serialNumber: collectibleGift.serialNumber,
      rarity: collectibleGift.rarity,
      occasion: collectibleGift.occasion,
      plan: collectibleGift.plan,
      note: collectibleGift.note,
    })}`;
    
    void encryptAndSendMessage(chatId, encoded, { messageId })
      .then(() => {
        setMessages((prev) =>
          prev.map((entry) =>
            entry.id === messageId ? { ...entry, deliveryStatus: 'sent' as const } : entry,
          ),
        );
      })
      .catch(() => {
        setMessages((prev) =>
          prev.map((entry) =>
            entry.id === messageId ? { ...entry, deliveryStatus: 'error' as const } : entry,
          ),
        );
        triggerPinnedToast(t('gift.deliveryFailed'));
      });
  };

  /** Redeems the gift code on this device and tells the sender it is done. */
  const handleOpenGift = async (message: ChatMessage) => {
    const code = message.gift?.code;
    if (!code || openingGiftId) return;

    setOpeningGiftId(message.id);
    try {
      const result = await activatePremiumLicense(code);
      if (!result.ok) {
        const reason = String(result.error || '');
        triggerPinnedToast(
          reason.includes('expired')
            ? t('gift.expired')
            : reason.includes('already')
              ? t('gift.already')
              : reason.includes('device')
                ? t('gift.deviceMismatch')
                : t('gift.activationFailed'),
        );
        return;
      }

      markGiftClaimed(message.id);
      void refreshPremium?.();
      triggerPinnedToast(t('gift.activatedToast'));
      void encryptAndSendMessage(chatId, markGiftMessage(message.id), {
        messageId: `gift-claim-${message.id}`,
      }).catch(() => undefined);
    } catch {
      triggerPinnedToast(t('gift.activationFailed'));
    } finally {
      setOpeningGiftId(null);
    }
  };

  /** Claims a received collectible gift on this device. */
  const handleOpenCollectibleGift = async (message: ChatMessage) => {
    const collectibleGift = message.collectibleGift;
    if (!collectibleGift?.code || openingGiftId) return;

    setOpeningGiftId(message.id);
    try {
      // Claim the gift on the server
      const { claimCollectibleGiftOnServer } = await import('../lib/collectibleApi');
      const claimedGift = await claimCollectibleGiftOnServer(
        collectibleGift.seriesId,
        collectibleGift.code,
        identity?.fingerprint || 'local'
      );

      // Update the message to show claimed status
      setMessages((prev) =>
        prev.map((entry) =>
          entry.id === message.id
            ? {
                ...entry,
                collectibleGift: {
                  ...entry.collectibleGift!,
                  status: 'claimed',
                  claimedAt: Date.now(),
                  code: undefined, // Hide code after claiming
                },
              }
            : entry,
        ),
      );

      // Add to claimed collectible gifts list
      setClaimedCollectibleGifts((prev) => [
        ...prev.filter(g => g.code !== collectibleGift.code),
        {
          ...collectibleGift,
          status: 'claimed',
          claimedAt: Date.now(),
          code: undefined,
        },
      ]);

      triggerPinnedToast(t('collectibleGift.claimed', { defaultValue: 'Collectible gift claimed!' }));

      // Trigger occasion-specific effect on claim
      if (collectibleGift.occasion) {
        setOccasionEffect({ occasion: collectibleGift.occasion, messageId: message.id });
      }
    } catch (err) {
      console.error('[ChatScreen] Failed to claim collectible gift', err);
      triggerPinnedToast(t('collectibleGift.claimFailed', { defaultValue: 'Failed to claim collectible gift' }));
    } finally {
      setOpeningGiftId(null);
    }
  };

  /** Send /start <payload> once when arriving from a nova://bot/<id>?start=… link. */
  useEffect(() => {
    if (!pendingBotStart || pendingBotStart.chatId !== chatId) return;
    if (!pendingBotStart.payload) {
      void onBotStartSent?.();
      return;
    }
    const cmd = `/start ${pendingBotStart.payload.trim()}`;
    handleSendMessage(cmd);
    setInputText('');
    void onBotStartSent?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, pendingBotStart]);

  const handleRetrySend = (messageId: string) => {
    const msg = mergedMessages.find((m) => m.id === messageId);
    if (!msg) return;
    const reply = msg.replyTo ? msg : null;
    handleSendMessage(msg.text ?? undefined, reply);
    // Remove the failed duplicate after the optimistic re-send is queued.
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  };

  // Context-aware Smart Reply suggestions based on the last received message content.
  // They only make sense right after an incoming message: suggesting "For sure!"
  // under your own message replies to nothing.
  

  // Renders the delivery/status icon for an outgoing message bubble based on
  // deliveryStatus (queued → sent → delivered → read, or error with retry).
  const renderMessageStatus = (msg: ChatMessage) => {
    const status = msg.deliveryStatus ?? (msg.isRead ? 'read' : 'sent');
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
              handleRetrySend(msg.id);
            }}
            className="flex items-center gap-1 text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-color,#ff5d2b)] transition cursor-pointer"
            title={t('common.retry')}
            aria-label={`${t('common.retry')}: ${msg.text ?? ''}`}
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

  const renderMessageMedia = (msg: ChatMessage) => {
    const urls = msg.images;
    if (!urls?.length) return null;
    const handleOpenLightbox = (u: string[], index: number) => setMediaLightbox({ urls: u, index });
    return (
      <ChatMediaGrid
        urls={urls}
        onOpenLightbox={handleOpenLightbox}
        className="mb-2.5"
        msgId={msg.id}
      />
    );
  };

  const sharedMediaCount = useMemo(() => {
    const urls = new Set<string>();
    mergedMessages.forEach((m) => {
      m.images?.forEach((u) => urls.add(u));
    });
    (profile.sharedMedia || KATIE_SHARED_MEDIA).forEach((item) => {
      urls.add(item.url);
    });
    return urls.size;
  }, [messages]);

  const handleJumpFromGallery = (msgId: string) => {
    setActiveHeaderTab('chat');
    setTimeout(() => {
      handleJumpToMessage(msgId);
    }, 150);
  };

  const currentPinnedMsg =
    pinnedMessages.length > 0
      ? pinnedMessages[Math.min(currentPinIndex, pinnedMessages.length - 1)]
      : null;

  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const themePickerAnchorRef = useRef<HTMLButtonElement | null>(null);

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{
        transform: edgeSwipeOffset > 0 ? `translateX(${edgeSwipeOffset}px)` : undefined,
        transition: isEdgeSwiping ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
      }}
      className="nova-chat-surface flex flex-col h-full bg-transparent text-[var(--nova-text-primary)] relative overflow-hidden"
    >
      <DoodleBackground wallpaperId={wallpaperId} intensity={wallpaperIntensity} />

      {/* Edge Swipe Back Gesture Indicator for One-Handed Operation */}
      {edgeSwipeOffset > 10 && (
        <div
          style={{ opacity: Math.min(1, edgeSwipeOffset / 50) }}
          className="fixed left-3 top-1/2 -translate-y-1/2 z-10 ${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] shadow-2xl flex items-center justify-center pointer-events-none transition-opacity"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
        </div>
      )}
      {/* Toast Notification */}
      {pinnedToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color,#ff4e18)]/50 text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
          <span>{pinnedToast}</span>
        </div>
      )}

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <Clock className="w-3.5 h-3.5 text-[var(--nova-text-muted)]" />
          <span>{t('a11y.offlineNotice')}</span>
        </div>
      )}

      {/* Undo toast for a deleted message. Deletion is immediate, so an
          accidental tap is recoverable for five seconds without a dialog. */}
      {deletedUndo && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)]/95 px-3.5 py-2 text-xs text-[var(--nova-text-primary)] shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2"
        >
          <span>{t('chat.messageDeletedToast')}</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="rounded-full px-2 py-0.5 nova-caption font-bold uppercase tracking-wide text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-overlay-medium)] cursor-pointer"
          >
            {t('common.undo')}
          </button>
        </div>
      )}

      {/* Floating Header Pill - using ChatHeader component */}
      <ChatHeader
        onBack={onBack}
        onOpenProfile={onOpenProfile}
        profile={{ name: profile.name, status: profile.status, avatar: profile.avatar }}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchInputRef={searchInputRef}
        matchingMessages={matchingMessages}
        activeMatchIndex={activeMatchIndex}
        setActiveMatchIndex={setActiveMatchIndex}
        searchFilterMode={searchFilterMode}
        setSearchFilterMode={setSearchFilterMode}
        handleCloseSearch={handleCloseSearch}
        handlePrevMatch={handlePrevMatch}
        handleNextMatch={handleNextMatch}
        isTyping={isTyping}
        typingActivity={typingActivity}
        handleTriggerIncomingVoiceNote={handleTriggerIncomingVoiceNote}
        handleSimulateTypingActivity={handleSimulateTypingActivity}
        activeHeaderTab={activeHeaderTab}
        setActiveHeaderTab={setActiveHeaderTab}
        sharedMediaCount={sharedMediaCount}
        isVideoCallOpen={isVideoCallOpen}
        handleStartVideoCall={handleStartVideoCall}
        isWallpaperModalOpen={isWallpaperModalOpen}
        setIsWallpaperModalOpen={setIsWallpaperModalOpen}
        chatTheme={chatTheme}
        setChatTheme={setChatTheme}
        canUse={canUse}
        checkout={checkout}
        pinnedMessages={pinnedMessages}
        isPinnedCarouselOpen={isPinnedCarouselOpen}
        setIsPinnedCarouselOpen={setIsPinnedCarouselOpen}
        onOpenProtection={handleOpenProtection}
        avatarPosition="left"
        roomPeerCount={roomPeerCount}
        isGroupChat={isGroupChat}
        groupMembers={groupMembers}
        botId={botId}
        handleStartVoiceCall={handleStartVoiceCall}
        handleStartGroupCall={handleStartGroupCall}
        isGroupCallOpen={isGroupCallOpen}
        callMode={callMode}
        pendingJoinRequests={pendingJoinRequests}
        currentUserIsGroupAdmin={currentUserIsGroupAdmin}
        isMoreMenuOpen={isMoreMenuOpen}
        setIsMoreMenuOpen={setIsMoreMenuOpen}
        moreMenuAnchorRef={moreMenuAnchorRef}
        onOpenGroupMembers={() => setIsGroupMembersOpen(true)}
      />

      {/* CONDITIONAL BODY: SHARED MEDIA GALLERY vs ACTIVE CONVERSATION */}
      {activeHeaderTab === 'gallery' ? (
        <SharedMediaSection
          messages={messages}
          contactName={profile.name}
          contactId={chatId}
          onClose={() => setActiveHeaderTab('chat')}
          onJumpToMessage={handleJumpFromGallery}
        />
      ) : (
        <>
          {/* QUICK SEARCH KEYWORD CHIPS (when search is open) */}
      {isSearchOpen && (
        <div className="px-3 -mt-1 mb-2 shrink-0 z-20 flex items-center gap-1.5 animate-in slide-in-from-top-1 fade-in" data-testid="quick-search-chips">
          <span className="nova-caption text-[var(--nova-text-muted)] shrink-0 font-medium pl-1">{t('message.suggested')}</span>
          <div ref={quickSearchChipsRef} className="flex min-w-0 items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_SEARCH_CHIPS.map((chip) => (
              <button
                key={chip}
                onClick={() => setSearchQuery(chip)}
                className={`px-2.5 py-0.5 rounded-full nova-caption font-medium transition cursor-pointer shrink-0 ${
                  searchQuery.toLowerCase() === chip.toLowerCase()
                    ? 'bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)]'
                    : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* DISMISSIBLE PINNED MESSAGES CAROUSEL */}
      {isProtectionOpen && (
        <div
          data-testid="protection-card"
          className="fixed inset-0 z-40 flex items-end justify-center sm:items-center px-0 sm:px-4 pb-0 sm:pb-0"
          role="dialog"
          aria-label={t('chat.e2eeCardTitle')}
          onClick={() => setIsProtectionOpen(false)}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-t-2xl sm:rounded-2xl p-4 shadow-2xl shadow-black/70 animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-300">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold text-[var(--nova-text-primary)] tracking-tight">
                  {t('chat.e2eeCardTitle')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsProtectionOpen(false)}
                className="w-7 h-7 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
                aria-label={t('common.close')}
                title={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* End-to-end encryption status */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] mb-2">
              <div className="${TOUCH_TARGET.base} rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-300 shrink-0">
                <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                  {t('chat.e2eeEncrypted')}
                </p>
                <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">
                  {t('chat.e2eeEncryptedDesc', { name: profile.name })}
                </p>
              </div>
            </div>

            {/* Contact verification */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] mb-2">
              <div className="${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/15 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className="flex items-center gap-2"
                  data-testid="safety-number-row"
                  data-demo-peer={isDemoPeer(chatId) ? 'true' : 'false'}
                >
                  <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                    {t('chat.e2eeVerification')}
                  </p>
                  {isDemoPeer(chatId) && (
                    <span
                      data-testid="demo-peer-badge"
                      title={t('chat.demoPeerTitle')}
                      className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] border border-[var(--nova-border-color)]"
                    >
                      {t('chat.demoPeer')}
                    </span>
                  )}
                  <span
                    data-testid="protection-verified"
                    className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-[var(--nova-warning-text)] border border-amber-500/30"
                  >
                    {t('chat.e2eeUnverified')}
                  </span>
                </div>
                <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">
                  {t('chat.e2eeVerifyDesc')}
                </p>
                <p className="nova-caption font-mono text-[var(--nova-text-tertiary)] mt-1 break-all">
                  {peerFingerprint ?? '—'}
                </p>
              </div>
            </div>

            {peerKeyChanges.length > 0 && (
              <div
                data-testid="peer-key-change-history"
                className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-2"
              >
                <p className="text-xs font-semibold text-[var(--nova-text-secondary)] mb-2">
                  {keyChangedLabel}
                </p>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {[...peerKeyChanges].reverse().map((change) => (
                    <div
                      key={change.id}
                      data-testid="peer-key-change-entry"
                      className="nova-caption text-[var(--nova-text-secondary)]"
                    >
                      <p>{new Date(change.changedAt).toLocaleString()}</p>
                      <p className="font-mono break-all">
                        {change.previousFingerprint} → {change.currentFingerprint}
                      </p>
                      {change.previousSigningKeyId !== change.currentSigningKeyId && (
                        <p className="font-mono break-all text-[var(--nova-text-tertiary)]">
                          {change.previousSigningKeyId} → {change.currentSigningKeyId}
                        </p>
                      )}
                      {change.previousIdentityKeyId !== change.currentIdentityKeyId && (
                        <p className="font-mono break-all text-[var(--nova-text-tertiary)]">
                          {change.previousIdentityKeyId} → {change.currentIdentityKeyId}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Disappearing messages / key status */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <div className="${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                    {t('chat.e2eeDisappearing')}
                  </p>
                  <span
                    data-testid="protection-disappearing"
                    className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]"
                  >
                    {disappearAfter > 0
                      ? t('chat.sendOptions.seconds', { count: disappearAfter })
                      : t('chat.e2eeDisappearingOff')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isPinnedCarouselOpen && (
        <div className="px-3 -mt-1 mb-2 shrink-0 relative z-30 animate-in slide-in-from-top-2 fade-in duration-200">
          <div className="bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl p-2.5 shadow-2xl shadow-black/70">
            {/* Header row of carousel */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[var(--nova-border-subtle)] px-1">
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)]">
                  <Pin className="w-3 h-3 fill-current" />
                </div>
                <span className="text-xs font-bold text-[var(--nova-text-primary)] tracking-wide">
                  Pinned Messages
                </span>
                {pinnedMessages.length > 0 && (
                  <span className="nova-caption text-[var(--nova-text-muted)] px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] font-mono">
                    {currentPinIndex + 1}/{pinnedMessages.length}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-0.5">
                {pinnedMessages.length > 1 && (
                  <>
                    <NovaIconButton
                      label={t('common.previous')}
                      icon={<ChevronLeft />}
                      size={32}
                      variant="ghost"
                      onClick={handlePrevPin}
                    />
                    <NovaIconButton
                      label={t('common.next')}
                      icon={<ChevronRight />}
                      size={32}
                      variant="ghost"
                      onClick={handleNextPin}
                    />
                  </>
                )}
                <NovaIconButton
                  label={t('common.close')}
                  icon={<X />}
                  size={32}
                  variant="ghost"
                  onClick={() => setIsPinnedCarouselOpen(false)}
                />
              </div>
            </div>

            {/* Current Pinned Message Card */}
            {currentPinnedMsg ? (
              <div
                onClick={() => handleJumpToMessage(currentPinnedMsg.id)}
                className="mt-2 p-2 rounded-xl bg-[var(--nova-surface-high)]/90 hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] transition cursor-pointer group flex items-start justify-between gap-2.5 active:scale-[0.99]"
                title={t('chat.replyingTo')}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {currentPinnedMsg.images && currentPinnedMsg.images.length > 0 ? (
                    <div className="${TOUCH_TARGET.base} rounded-lg overflow-hidden shrink-0 border border-[var(--nova-border-subtle)]">
                      <LazyMedia
                        src={currentPinnedMsg.images[0]}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : currentPinnedMsg.voiceNote ? (
                    <div className="${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/15 border border-[var(--nova-accent-color,#ff4e18)]/30 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0">
                      <Mic className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-xs font-bold text-[var(--nova-text-secondary)] shrink-0">
                      {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-[var(--nova-accent-color,#ff4e18)]">
                        {currentPinnedMsg.senderId === 'me' ? t('common.you') : profile.name}
                      </span>
                      <span className="nova-caption text-[var(--nova-text-muted)]">
                        {currentPinnedMsg.time}
                      </span>
                      {currentPinnedMsg.pinnedNote && (
                        <span className="nova-caption text-[var(--nova-text-muted)] truncate hidden sm:inline">
                          · {currentPinnedMsg.pinnedNote}
                        </span>
                      )}
                    </div>

                    <p className="text-[0.8125rem] text-[var(--nova-text-primary)] truncate mt-0.5 font-normal">
                      {currentPinnedMsg.voiceNote
                        ? t('profile.voiceMessage', { duration: currentPinnedMsg.voiceNote.duration })
                        : currentPinnedMsg.text || t('chat.photoAttachment')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-center">
                  <button
                    onClick={(e) => handleUnpinMessage(currentPinnedMsg.id, e)}
                    className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                    aria-label={t('common.unpin')}
                    title={t('common.unpin')}
                  >
                    <PinOff className="w-4 h-4" />
                  </button>
                  <span className="nova-caption text-[var(--nova-accent-color,#ff4e18)] font-medium group-hover:underline flex items-center gap-0.5">
                    Jump
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-3 text-center text-xs text-[var(--nova-text-muted)]">
                No pinned messages yet. Long-press any message to pin it.
              </div>
            )}

            {/* Pagination indicator dots */}
            {pinnedMessages.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 mt-2">
                {pinnedMessages.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentPinIndex(idx)}
                    className={`transition-all duration-200 cursor-pointer ${
                      idx === currentPinIndex
                        ? 'w-4 h-1 rounded-full bg-[var(--nova-accent-color,#ff4e18)]'
                        : 'w-1.5 h-1 rounded-full bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)]'
                    }`}
                    title={`Go to pinned message ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Date Pill Divider */}
      <div className="sticky top-0 z-20 flex justify-center my-1 shrink-0 bg-[var(--nova-canvas)]/70 backdrop-blur-sm py-1">
        <span className="nova-caption font-medium text-[var(--nova-text-muted)] bg-[var(--nova-surface)]/80 backdrop-blur-md px-3.5 py-1 rounded-full border border-[var(--nova-border-subtle)] shadow-inner">
          Today, 24 June
        </span>
      </div>

      {/* Banners above the (virtualized) message list */}
      <div className="shrink-0 space-y-2 px-4 pt-2 relative z-10">
        {/* Empty Search Results State */}
        {isSearchOpen && searchQuery.trim() && matchingMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3 shadow-inner">
              <Search className="w-5 h-5 text-[var(--nova-text-muted)]" />
            </div>
            <p className="text-sm font-semibold text-[var(--nova-text-primary)]">{t('chat.searchNoResults')}</p>
            <p className="text-xs text-[var(--nova-text-muted)] mt-1 max-w-xs">
              {t('chat.searchNoResultsHint', { query: searchQuery })}
            </p>
            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={() => setSearchQuery('')}
                className="px-3.5 py-1.5 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs font-semibold transition cursor-pointer"
              >
                {t('chat.clearSearch')}
              </button>
              <button
                onClick={() => handleSelectSearchQuery("Harry's")}
                className="px-3.5 py-1.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 border border-[var(--nova-accent-color,#ff4e18)]/40 text-[var(--nova-accent-color,#ff4e18)] text-xs font-semibold hover:bg-[var(--nova-accent-color,#ff4e18)]/30 transition cursor-pointer"
              >
                {t('chat.trySearch', { word: "Harry's" })}
              </button>
            </div>
          </div>
        )}

        {isGroupChat && membershipStatus === 'pending' && (
          <div
            data-testid="join-request-status"
            className="mb-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 nova-caption text-amber-200 flex items-center gap-2"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="flex-1">{t('chat.joinRequestWaiting')}</span>
          </div>
        )}
        {isGroupChat && membershipStatus === 'rejected' && (
          <div
            data-testid="join-request-status"
            className="mb-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 nova-caption text-red-200 flex items-center gap-2"
          >
            <span className="flex-1">{t('chat.joinRequestDeclined')}</span>
            <button
              type="button"
              onClick={handleAskToJoinAgain}
              aria-label={t('chat.joinRequestRetry')}
              className="px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] nova-caption font-semibold transition cursor-pointer shrink-0"
            >
              {t('chat.joinRequestRetry')}
            </button>
          </div>
        )}
      </div>

      {/* Messages Scroll Area (virtualized) */}
      <div ref={messagesListWrapperRef} className="flex-1 flex flex-col min-h-0 relative z-10 safe-area-bottom-min">
        {/* First contact / verification warning */}
        {!isGroupChat && chatItem && (
          <FirstContactWarning
            contactId={chatItem.id}
            isVerified={isContactVerified}
            onOpenSafetyNumber={handleOpenProtection}
            className="mx-4 mt-2"
          />
        )}
        <VirtualizedList
          items={renderedMessages}
          itemHeight={72}
          height={messagesViewportHeight}
          containerRef={messagesScrollRef}
          onScroll={(event) => {
            const node = event.currentTarget;
            const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
            setShowScrollToBottom(distanceFromBottom > 120);
          }}
          onClick={() => setActiveReactionMsgId(null)}
          className="flex-1 px-4 py-2 space-y-3 no-scrollbar"
          role="log"
          aria-live="polite"
          aria-label={t('a11y.messageList', 'Messages')}
          getItemKey={(it) =>
            it.type === 'date'
              ? `date-${it.label}`
              : it.type === 'unread'
                ? 'unread'
                : `msg-${it.msg.id}`
          }
          renderItem={(item, _idx) => {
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

          const isThisSwiping = swipingMsgId === msg.id;
          const currentOffset = isThisSwiping ? swipeOffset : 0;
          const isThresholdReached = currentOffset >= 42;
          const isDeleting = deletingMsgId === msg.id;

          if (msg.system) {
            return (
              <div
                id={`msg-${msg.id}`}
                data-testid="system-message"
                className={`flex justify-center my-1 ${isDeleting ? 'msg-deleting' : ''}`}
              >
                <span className="px-2.5 py-1 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[0.75rem] text-[var(--nova-text-muted)] text-center max-w-[85%]">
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
                <div className="px-3.5 py-2 rounded-2xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] italic text-[0.9375rem] max-w-[80%]">
                  {t('chat.messageDeleted', 'This message was deleted')}
                  <span className="ml-2 nova-caption not-italic text-[var(--nova-text-muted)]">{msg.time}</span>
                </div>
              </div>
            );
          }

          // Compute bubble radius for Telegram-style grouping
          const bubbleRadius = getBubbleRadius(isMine, item.groupStart, item.groupEnd);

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

              {/* View-once overlay */}
              {msg.viewOnce && !msg.viewed && !viewedViewOnceIds.has(msg.id) && (
                <div
                  onClick={() => handleMarkViewed(msg.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleMarkViewed(msg.id); }}}
                  tabIndex={0}
                  role="button"
                  aria-label={t('chat.viewOnce.tapToView', { defaultValue: 'Tap to view once' })}
                  className={`absolute inset-0 z-10 flex items-center justify-center ${bubbleRadius} bg-black/50 backdrop-blur-sm cursor-pointer transition-opacity duration-300`}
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

              {/* Swipe indicator (right: reply, left: pin) */}
              {isThisSwiping && (currentOffset > 4 || currentOffset < -4) && (
                <div
                  data-testid="swipe-indicator"
                  style={{
                    opacity: Math.min(1, Math.abs(currentOffset) / 28),
                    transform: `translateY(-50%) scale(${Math.min(1.18, 0.6 + Math.abs(currentOffset) / 52)})`,
                  }}
                  className={`absolute ${currentOffset > 0 ? 'left-0' : 'right-0'} top-1/2 -translate-y-1/2 ${TOUCH_TARGET.base} rounded-full flex items-center justify-center transition-colors pointer-events-none z-0 ${
                    isThresholdReached
                      ? currentOffset > 0
                        ? 'bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/50 ring-2 ring-[var(--nova-border-color)]'
                        : 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/50 ring-2 ring-emerald-400'
                      : 'bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]'
                  }`}
                >
                  {currentOffset > 0 ? (
                    <Reply
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-150 ${
                        isThresholdReached ? 'rotate-[-12deg] scale-110' : ''
                      }`}
                    />
                  ) : (
                    <Pin
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-150 ${
                        isThresholdReached ? 'rotate-12 scale-110' : ''
                      }`}
                    />
                  )}
                </div>
              )}

              {/* Live Preview during swipe (Telegram-style) - Right: Reply, Left: Pin */}
              {isThisSwiping && isThresholdReached && currentOffset > 0 && (
                <div
                  className="absolute right-0 top-1/2 -translate-y-1/2 -mr-10 w-64 bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-xl p-2 text-xs z-10 pointer-events-none animate-in fade-in slide-in-from-right-2 duration-100"
                  style={{ opacity: Math.min(1, (currentOffset - 42) / 30) }}
                >
                  <div className="flex items-center gap-1.5 text-[var(--nova-accent-color,#ff4e18)] font-bold mb-1">
                    <Reply className="w-3 h-3" />
                    <span>{t('chat.replyingTo')} {msg.senderId === 'me' ? t('chat.yourself') : profile.name}</span>
                  </div>
                  <p className="text-[var(--nova-text-secondary)] truncate nova-caption">
                    {msg.text || (msg.voiceNote ? t('profile.voiceMessage', { duration: msg.voiceNote.duration }) : t('chat.photoAttachment'))}
                  </p>
                  <div className="mt-1 flex items-center gap-1 nova-caption text-[var(--nova-text-muted)]">
                    <X className="w-3 h-3" />
                    <span>{t('voiceMemo.releaseToCancel')}</span>
                  </div>
                </div>
              )}
              {isThisSwiping && isThresholdReached && currentOffset < 0 && (
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 -ml-10 w-64 bg-[var(--nova-surface-raised)]/95 border border-emerald-400/40 rounded-xl p-2 text-xs z-10 pointer-events-none animate-in fade-in slide-in-from-left-2 duration-100"
                  style={{ opacity: Math.min(1, (-currentOffset - 42) / 30) }}
                >
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
                    <Pin className="w-3 h-3" />
                    <span>{msg.isPinned ? t('chat.unpinning') : t('chat.pinning')}</span>
                  </div>
                  <p className="text-[var(--nova-text-secondary)] truncate nova-caption">
                    {msg.text || (msg.voiceNote ? t('profile.voiceMessage', { duration: msg.voiceNote.duration }) : t('chat.photoAttachment'))}
                  </p>
                  <div className="mt-1 flex items-center gap-1 nova-caption text-[var(--nova-text-muted)]">
                    <X className="w-3 h-3" />
                    <span>{t('voiceMemo.releaseToCancel')}</span>
                  </div>
                </div>
              )}

              {/* Context Floating Reaction & Actions Picker Capsule.
                  Portalled: rendered inline it would be trapped by the message
                  list's own stacking context and slide under the header. */}
              {isPickerOpen && createPortal(
                <>
                  {/* Invisible backdrop to dismiss reaction picker when clicking outside */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveReactionMsgId(null);
                    }}
                    className="fixed inset-0 z-[45]"
                  />

                  <div
                    ref={reactionPickerRef}
                    onClick={(e) => e.stopPropagation()}
                    className={`fixed z-[60] flex max-w-[calc(100vw-1rem)] flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface)]/98 px-2 py-1.5 no-scrollbar shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-2xl animate-in zoom-in-90 fade-in duration-150`}
                    style={pickerPosition ? { ...pickerPosition, touchAction: 'pan-x' } : { touchAction: 'pan-x' }}
                  >
                    {EMOJI_OPTIONS.map((emoji) => {
                      const isSelected = msg.reactions?.some((r) => r.emoji === emoji && r.fromMe);
                      return (
                        <button
                          key={emoji}
                          data-quick-reaction={emoji}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleSelectReaction(msg.id, emoji)}
                          className={`shrink-0 text-xl p-1 rounded-full active:scale-95 transition-transform cursor-pointer relative group ${
                            quickReactionHover === emoji
                              ? 'bg-[var(--nova-overlay-strong)] scale-125 ring-2 ring-[var(--nova-accent-color,#ff4e18)]'
                              : isSelected
                                ? 'bg-[var(--nova-overlay-strong)] scale-120'
                                : 'hover:bg-[var(--nova-overlay-medium)] hover:scale-135'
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

                    {/* More button to open full reaction picker */}
                    <button
                      type="button"
                      onClick={() => handleOpenReactionPicker(msg.id)}
                      className="shrink-0 text-xl p-1 rounded-full hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition-transform cursor-pointer relative group"
                      title={t('chat.moreReactions', 'More reactions')}
                    >
                      <span className="select-none text-white/60">…</span>
                    </button>

                    <div className="mx-0.5 h-4 w-[1px] shrink-0 bg-[var(--nova-overlay-strong)]" />

                    {/* Quick Action Buttons: Reply, Pin, Copy */}
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReplyMessage(msg);
                        }}
                        className="px-2 py-1 rounded-full bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-[var(--nova-text-primary)] flex items-center gap-1 nova-caption font-semibold transition cursor-pointer shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/40 active:scale-95"
                        aria-label={t('common.reply')}
                        title={t('common.reply')}
                      >
                        <Reply className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('common.reply')}</span>
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTogglePinMessage(msg.id);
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
                          handleCopyMessage(msg);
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
                          handleTranslateMessage(msg);
                        }}
                        disabled={translatingMsgId === msg.id || !msg.text}
                        className={`p-1.5 rounded-full transition cursor-pointer ${
                          translatingMsgId === msg.id || !msg.text
                            ? 'text-[var(--nova-text-muted)] cursor-not-allowed opacity-50'
                            : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
                        }`}
                        aria-label={t('chat.translate', 'Translate')}
                        title={t('chat.translate', 'Translate')}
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
                          handleStartForward(msg.id);
                        }}
                        className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                        aria-label={t('a11y.forwardMessage')}
                        title={t('a11y.forwardMessage')}
                      >
                        <Forward className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>,
                document.body,
              )}

              {/* Active Search Match Indicator Badge */}
              {isCurrentSearchMatch && (
                <div
                  className={`flex items-center gap-1 nova-caption font-bold text-[var(--nova-accent-color,#ff4e18)] mb-1 px-1 animate-in fade-in slide-in-from-top-1 ${
                    isMine ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] px-2 py-0.5 rounded-full shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/40 flex items-center gap-1 tracking-tight font-sans">
                    <Search className="w-2.5 h-2.5" />
                    {t('chat.searchMatch', { current: activeMatchIndex + 1, total: matchingMessages.length })}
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
                {/* Message Bubble Container with Touch and Pointer Handlers */}
                <div
                  data-testid={`bubble-${msg.id}`}
                  onPointerDown={(e) => handlePointerDown(e, msg.id)}
                  onPointerMove={(e) => handlePointerMove(e, msg)}
                  onPointerUp={(e) => handlePointerUp(e, msg)}
                  onPointerCancel={handlePointerCancel}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setActiveReactionMsgId(msg.id);
                  }}
                  onDoubleClick={(e) => {
                    // Double-tap → quick ❤️ reaction
                    if (!msg.reactions?.some(r => r.emoji === '❤️' && r.fromMe)) {
                      handleSelectReaction(msg.id, '❤️');
                    }
                    // Trigger haptic feedback for double-tap
                    haptics.medium?.();
                  }}
                  onMouseDown={(e) => {
                    // Long-press detection for desktop (context menu)
                    const holdTimer = setTimeout(() => {
                      e.preventDefault();
                      setActiveReactionMsgId(msg.id);
                      haptics.heavy?.();
                    }, 500);
                    e.currentTarget.dataset.holdTimer = String(holdTimer);
                  }}
                  onMouseUp={(e) => {
                    clearTimeout(Number(e.currentTarget.dataset.holdTimer || 0));
                  }}
                  onMouseLeave={(e) => {
                    clearTimeout(Number(e.currentTarget.dataset.holdTimer || 0));
                  }}
                  onTouchStart={(e) => {
                    // Long-press detection for mobile (context menu)
                    const holdTimer = setTimeout(() => {
                      e.preventDefault();
                      setActiveReactionMsgId(msg.id);
                      haptics.heavy?.();
                    }, 500);
                    e.currentTarget.dataset.holdTimer = String(holdTimer);
                  }}
                  onTouchEnd={(e) => {
                    clearTimeout(Number(e.currentTarget.dataset.holdTimer || 0));
                  }}
                  onTouchCancel={(e) => {
                    clearTimeout(Number(e.currentTarget.dataset.holdTimer || 0));
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setActiveReactionMsgId(msg.id);
                    haptics.heavy?.();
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
                      : isHighlighted
                      ? 'shadow-[0_0_18px_rgba(255,78,24,0.28)] rounded-[20px]'
                      : hasWordMatch
                      ? 'ring-1 ring-[var(--nova-accent-color,#ff4e18)]/40 rounded-[20px]'
                      : ''
                  }`}
                >
                  {/* Quick actions - revealed on hover/focus, always in the DOM for touch and a11y */}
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
                        handleReplyMessage(msg);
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
                        handleStartForward(msg.id);
                      }}
                    >
                      <Forward className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      ref={(el) => {
                        getHoverActionsTriggerRef(msg.id).current = el;
                      }}
                      title={t('common.more')}
                      aria-label={t('chat.messageActions.title', 'Message actions')}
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
                      isSaved: isSaved(chatId, msg.id),
                    }}
                    isMine={isMine}
                    onReply={() => handleReplyMessage(msg)}
                    onForward={() => handleStartForward(msg.id)}
                    onPin={() => handlePinMessage(msg.id)}
                    onCopy={() => handleCopyMessage(msg)}
                    onEdit={() => handleStartEdit(msg)}
                    onDelete={() => handleDeleteMessage(msg.id)}
                    onReaction={() => setActiveReactionMsgId(msg.id)}
                    onBlock={() => {
                      // Block user from message hover actions
                      if (!isMine) {
                        setContactBlocked(chatId, true);
                        triggerPinnedToast(t('chat.userBlocked', { defaultValue: 'User blocked' }));
                      }
                    }}
                    onSave={() => {
                      const currentlySaved = isSaved(chatId, msg.id);
                      if (currentlySaved) {
                        unsaveMessage(chatId, msg.id);
                        triggerPinnedToast(t('chat.messageActions.unsave'));
                      } else {
                        saveMessage({
                          chatId,
                          messageId: msg.id,
                          chatName: profile.name,
                          text: msg.text,
                          senderId: msg.senderId,
                          createdAt: msg.createdAt || Date.now(),
                        });
                        triggerPinnedToast(t('chat.messageActions.save'));
                      }
                    }}
                    onReport={handleReportMessage}
                    hasThread={mergedMessages.some((m) => m.replyTo?.id === msg.id)}
                    onOpenThread={() => setActiveThreadRootId(msg.id)}
                    triggerRef={getHoverActionsTriggerRef(msg.id)}
                    isOpen={hoverActionsMsgId === msg.id}
                    onClose={() => setHoverActionsMsgId(null)}
                  />
                  {/* Forward Selection Checkmark Overlay */}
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
                  {/* Pinned Message Indicator Badge on the bubble */}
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
                        <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} ${bubbleRadius} p-2.5 max-w-full shadow-xl ${theme.shadow}`}>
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
                          <span>{msg.time}</span>
                          {renderMessageStatus(msg)}
                        </div>
                      </div>
                    ) : msg.gift ? (
                      <div className={`bg-[var(--nova-surface-raised)]/95 border ${theme.border} ${bubbleRadius} p-2.5 max-w-full shadow-xl ${theme.shadow}`}>
                        <GiftBubble
                          gift={msg.gift}
                          isMine
                          busy={openingGiftId === msg.id}
                        />
                        <div className="flex items-center justify-end gap-1.5 nova-caption text-[var(--nova-text-secondary)] mt-1.5 font-mono">
                          <span>{msg.time}</span>
                          {renderMessageStatus(msg)}
                        </div>
                      </div>
                    ) : msg.invoice ? (
                      <AttachmentBubble
                        msg={msg}
                        isMine
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        timeLabel={msg.time}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        maxWidth="max-w-[min(85%,24rem)]"
                        padding="p-3"
                      >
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
                      </AttachmentBubble>
                    ) : msg.sticker ? (
                      <div className="relative group/sticker flex flex-col items-end my-1">
                        {msg.replyTo && (
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJumpToMessage(msg.replyTo!.id);
                            }}
                            className="mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/40 border-l-2 border-[var(--nova-border-strong)] text-xs cursor-pointer select-none transition hover:bg-black/60 max-w-xs"
                          >
                            <div className="font-bold nova-caption text-[var(--nova-text-primary)] truncate">
                              {msg.replyTo.senderName}
                            </div>
                            <p className="nova-caption truncate text-[var(--nova-text-secondary)] font-normal">
                              {msg.replyTo.text}
                            </p>
                          </div>
                        )}
                        <div style={{ width: stickerPx, height: stickerPx }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
                          <StickerMedia
                            sticker={msg.sticker}
                            className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                            emojiClassName="text-3xl"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md nova-caption text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
                          <span className="font-mono">{msg.time}</span>
                          {msg.isRead ? (
                            <CheckCheck2 className="w-3.5 h-3.5 inline text-sky-400 stroke-[2.5]" />
                          ) : (
                            <Check className="w-3.5 h-3.5 inline text-[var(--nova-text-secondary)] stroke-[2]" />
                          )}
                        </div>
                      </div>
                    ) : msg.poll ? (
                      <AttachmentBubble
                        msg={msg}
                        isMine
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        timeLabel={msg.time}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        maxWidth="max-w-[min(92%,28rem)]"
                        padding="p-3.5"
                      >
                        <PollBubble
                          poll={msg.poll}
                          onVote={handleVotePoll}
                          onRetractVote={handleRetractVote}
                        />
                      </AttachmentBubble>
                    ) : msg.location ? (
                      <AttachmentBubble
                        msg={msg}
                        isMine
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        timeLabel={msg.time}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        maxWidth="max-w-[min(85%,22rem)]"
                        padding="p-3"
                      >
                        <LocationBubble location={msg.location} />
                      </AttachmentBubble>
                    ) : msg.videoMessage ? (
                      <VideoMessageBubble
                        msg={msg}
                        isMe={true}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        onAddReaction={handleAddReaction}
                      />
                    ) : msg.videoNote ? (
                      <VideoNoteBubble
                        msg={msg}
                        isMe={true}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        activeReactionMsgId={activeReactionMsgId}
                        setActiveReactionMsgId={setActiveReactionMsgId}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                      />
                    ) : msg.voiceNote ? (
                      <VoiceBubble
                        msg={msg}
                        isMe={true}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        activeReactionMsgId={activeReactionMsgId}
                        setActiveReactionMsgId={setActiveReactionMsgId}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                      />
                    ) : (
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
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJumpToMessage(msg.replyTo!.id);
                            }}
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
                              onClick={() => handleDownloadDocument(msg.document!.name)}
                              className="rounded-md p-1.5 text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] active:scale-95 cursor-pointer"
                              title={t('a11y.downloadDocument')}
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        {editingMsgId === msg.id ? (
                          <div className="flex w-[min(68vw,26rem)] min-w-0 max-w-full flex-col gap-2">
                            <textarea
                              rows={Math.min(4, Math.max(1, editingText.split('\n').length))}
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSaveEdit();
                                }
                                if (e.key === 'Escape') handleCancelEdit();
                              }}
                              className={`w-full min-w-0 resize-none break-words rounded-lg bg-black/25 px-2.5 py-1.5 text-[1rem] leading-relaxed ${theme.text} outline-none focus:outline-none focus:ring-0`}
                              autoFocus
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSaveEdit();
                                }}
                                className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs font-semibold transition active:scale-95"
                              >
                                {t('common.save')}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCancelEdit();
                                }}
                                className={`min-h-11 px-3 py-1.5 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] ${theme.textMuted} ${theme.textHover} text-xs font-semibold transition active:scale-95`}
                              >
                                {t('common.cancel')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            className="min-w-0 max-w-full break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_h1]:text-[1.0625rem] [&_h1]:leading-snug [&_h2]:text-[1rem] [&_h2]:leading-snug [&_h3]:text-[0.9375rem] [&_h3]:leading-snug select-text"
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
                              ? highlightMatchedText(msg.text ?? '', searchQuery, isCurrentSearchMatch)
                              : renderMarkdown({ text: msg.text ?? '' })}
                            {msg.editedAt && (
                              <span className={`ml-1.5 nova-caption italic ${theme.textMuted}`}>
                                {t('chat.edited')}
                              </span>
                            )}

                            {/* Translation Result */}
                            {translationResult?.msgId === msg.id && translationResult.translatedText && (
                              <div className="mt-2 p-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)]/10 border border-[var(--nova-accent-color,#ff4e18)]/30 animate-in fade-in slide-in-from-top-1">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Language className="w-3 h-3 text-[var(--nova-accent-color,#ff4e18)]" />
                                  <span className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)]">
                                    {t('chat.translation', 'Translation')}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTranslationResult(null);
                                      triggerPinnedToast('Translation dismissed');
                                    }}
                                    className={`ml-auto p-0.5 ${theme.textMuted} ${theme.textHover} rounded transition cursor-pointer`}
                                    title={t('common.dismiss', 'Dismiss')}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                                <p className="text-xs text-[var(--nova-text-primary)]">{translationResult.translatedText}</p>
                              </div>
                            )}

                            {/* Link Previews */}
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

                            {/* Phishing warning for incoming messages from unverified contacts */}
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
                        <div className={`flex items-center justify-between gap-2 nova-caption ${theme.textMuted} mt-1.5 font-medium select-none`}>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReplyMessage(msg);
                              }}
                              className={`min-h-7 ${theme.textMuted} ${theme.textHover} flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/20 cursor-pointer transition active:scale-90`}
                              title={t('common.reply')}
                            >
                              <Reply className="w-2.5 h-2.5" />
                              <span className="nova-caption">{t('common.reply')}</span>
                            </button>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEdit(msg);
                              }}
                              className={`min-h-7 ${theme.textMuted} ${theme.textHover} flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/20 cursor-pointer transition active:scale-90`}
                              title={t('chat.messageActions.edit')}
                            >
                              <Pencil className="w-2.5 h-2.5" />
                              <span className="nova-caption">{t('chat.messageActions.edit')}</span>
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={`nova-caption ${theme.textMuted} font-mono`}>{msg.time}</span>
                            {renderMessageStatus(msg)}
                          </div>
                        </div>
                      </div>
                    )
                    ) : (
                      msg.collectibleGift ? (
                        <div className={`bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] ${bubbleRadius} p-2.5 max-w-full shadow-xl shadow-black/40`}>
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
                          onOpen={msg.collectibleGift.status === 'unclaimed' && msg.collectibleGift.code ? () => void handleOpenCollectibleGift(msg) : undefined}
                        />
                        <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-1.5 font-mono">
                          <span>{msg.time}</span>
                        </div>
                      </div>
                    ) : msg.gift ? (
                      <div className={`bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[color:var(--nova-text-primary)] ${bubbleRadius} p-2.5 max-w-full shadow-xl shadow-black/40`}>
                        <GiftBubble
                          gift={msg.gift}
                          isMine={false}
                          busy={openingGiftId === msg.id}
                          onOpen={() => void handleOpenGift(msg)}
                        />
                        <div className="flex items-center justify-end nova-caption text-[var(--nova-text-muted)] mt-1.5 font-mono">
                          <span>{msg.time}</span>
                        </div>
                      </div>
                    ) : msg.invoice ? (
                      <AttachmentBubble
                        msg={msg}
                        isMine={false}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        timeLabel={msg.time}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        maxWidth="max-w-[min(85%,24rem)]"
                        padding="p-3"
                      >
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
                      </AttachmentBubble>
                    ) : msg.sticker ? (
                      <div className="relative group/sticker flex flex-col items-start my-1">
                        {msg.replyTo && (
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJumpToMessage(msg.replyTo!.id);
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
                        <div style={{ width: stickerPx, height: stickerPx }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
                          <StickerMedia
                            sticker={msg.sticker}
                            className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                            emojiClassName="text-3xl"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md nova-caption text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
                          <span className="font-mono">{msg.time}</span>
                        </div>
                      </div>
                    ) : msg.poll ? (
                      <AttachmentBubble
                        msg={msg}
                        isMine={false}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        timeLabel={msg.time}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        maxWidth="max-w-[min(92%,28rem)]"
                        padding="p-3.5"
                      >
                        <PollBubble
                          poll={msg.poll}
                          onVote={handleVotePoll}
                          onRetractVote={handleRetractVote}
                        />
                      </AttachmentBubble>
                    ) : msg.location ? (
                      <AttachmentBubble
                        msg={msg}
                        isMine={false}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        timeLabel={msg.time}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        maxWidth="max-w-[min(85%,22rem)]"
                        padding="p-3"
                      >
                        <LocationBubble location={msg.location} />
                      </AttachmentBubble>
                    ) : msg.videoMessage ? (
                      <VideoMessageBubble
                        msg={msg}
                        isMe={false}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        activeReactionMsgId={activeReactionMsgId}
                        setActiveReactionMsgId={setActiveReactionMsgId}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                        onAddReaction={handleAddReaction}
                      />
                    ) : msg.videoNote ? (
                      <VideoNoteBubble
                        msg={msg}
                        isMe={false}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        activeReactionMsgId={activeReactionMsgId}
                        setActiveReactionMsgId={setActiveReactionMsgId}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                      />
                    ) : msg.voiceNote ? (
                      <VoiceBubble
                        msg={msg}
                        isMe={false}
                        onReplyMessage={handleReplyMessage}
                        onJumpToMessage={handleJumpToMessage}
                        onRetrySend={handleRetrySend}
                        activeReactionMsgId={activeReactionMsgId}
                        setActiveReactionMsgId={setActiveReactionMsgId}
                        t={t}
                        theme={theme}
                        bubbleRadius={bubbleRadius}
                      />
                      ) : (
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
                          onClick={(e) => {
                            e.stopPropagation();
                            handleJumpToMessage(msg.replyTo!.id);
                          }}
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
                            onClick={() => handleDownloadDocument(msg.document!.name)}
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
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReplyMessage(msg);
                            }}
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
                        <span>{msg.time}</span>
                      </div>
                    </div>
                  ))}

                  {/* Occasion Effect Overlay for Collectible Gifts */}
                  {occasionEffect && occasionEffect.messageId === msg.id && (
                    <OccasionEffect
                      key={occasionEffect.messageId}
                      occasion={getOccasionEffect(occasionEffect.occasion)}
                      onFinish={() => setOccasionEffect(null)}
                      className="absolute inset-0 pointer-events-none z-50"
                    />
                  )}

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
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectReaction(msg.id, r.emoji);
                          }}
                          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs transition-all duration-200 cursor-pointer active:scale-90 shadow-lg ${
                            r.fromMe
                              ? 'bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color,#ff4e18)]/70 text-[var(--nova-text-primary)] font-bold ring-1 ring-[var(--nova-accent-color,#ff4e18)]/40 shadow-[var(--nova-accent-color,#ff4e18)]/25'
                              : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-high)]'
                          }`}
                        >
                          <span>{r.emoji}</span>
                          <span className="nova-caption opacity-75">{r.count}</span>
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
                </div>
              </div>
            </div>
          );
          }}
        />

        {isTyping && (
          <div className="flex items-start animate-in fade-in duration-200">
            <div className="bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-accent-color,#ff4e18)]/25 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 shadow-md shadow-black/50">
              {typingActivity === 'recording' ? (
                <>
                  <Mic className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)] animate-pulse" />
                  <span className="text-xs text-[var(--nova-accent-color,#ff4e18)] font-semibold">{t('common.recording')}</span>
                  <div className="flex items-center gap-0.5 h-2.5">
                    <span className="w-0.5 bg-[var(--nova-accent-color,#ff4e18)] rounded-full animate-[pulse_0.8s_ease-in-out_infinite] h-1" />
                    <span className="w-0.5 bg-[var(--nova-accent-color,#ff4e18)] rounded-full animate-[pulse_0.8s_ease-in-out_0.2s_infinite] h-2.5" />
                    <span className="w-0.5 bg-[var(--nova-accent-color,#ff4e18)] rounded-full animate-[pulse_0.8s_ease-in-out_0.4s_infinite] h-1.5" />
                    <span className="w-0.5 bg-[var(--nova-accent-color,#ff4e18)] rounded-full animate-[pulse_0.8s_ease-in-out_0.1s_infinite] h-2" />
                  </div>
                </>
              ) : (
                <>
                  <span className="text-xs text-[var(--nova-accent-color,#ff4e18)] font-semibold">{t('common.typing')}</span>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] animate-bounce [animation-delay:-0.32s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] animate-bounce [animation-delay:-0.16s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] animate-bounce" />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {showScrollToBottom && !(isSearchOpen && searchQuery.trim() && matchingMessages.length > 0) && (
        <button
          type="button"
          onClick={() => {
            const node = messagesScrollRef.current;
            if (node) node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
          }}
          className="absolute bottom-20 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/30 transition hover:brightness-110 active:scale-95"
          aria-label={`Scroll to ${unreadCount} new message${unreadCount === 1 ? '' : 's'}`}
          title={t('a11y.scrollToLatest')}
        >
          <ChevronDown className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              data-testid="scroll-to-bottom-count"
              className="absolute -top-1.5 -right-1 min-w-4 h-4 px-1 rounded-full bg-[var(--nova-on-accent)] text-[var(--nova-accent-color,#ff4e18)] nova-caption font-bold flex items-center justify-center leading-none"
              aria-hidden="true"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      )}

      {/* FLOATING IN-CHAT SEARCH MATCH NAVIGATOR */}
      {isSearchOpen && searchQuery.trim() && matchingMessages.length > 0 && (
        <div className="mx-4 mb-2 z-20 flex items-center justify-between bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-2xl px-3.5 py-2 shadow-2xl shadow-black/80 animate-in fade-in slide-in-from-bottom-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0">
              <Search className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                {t('chat.searchWord')} <span className="text-[var(--nova-accent-color,#ff4e18)]">&quot;{searchQuery}&quot;</span>
              </span>
              <span className="block max-w-full truncate whitespace-nowrap nova-caption text-[var(--nova-text-muted)]">
                {t('chat.searchMatch', { current: activeMatchIndex + 1, total: matchingMessages.length })} •{' '}
                {searchFilterMode === 'filtered' ? t('chat.searchFilteredView') : t('chat.searchInStream')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handlePrevMatch}
              className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 text-xs font-medium transition cursor-pointer active:scale-95"
              title={t('common.previous')}
              aria-label={t('common.previous')}
            >
              <ChevronUp className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
              <span className="hidden sm:inline nova-caption font-semibold">{t('common.previous')}</span>
            </button>
            <button
              onClick={handleNextMatch}
              className="px-2 py-1 rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/20 hover:bg-[var(--nova-accent-color,#ff4e18)]/30 border border-[var(--nova-accent-color,#ff4e18)]/40 text-[var(--nova-accent-color,#ff4e18)] flex items-center gap-1 text-xs font-medium transition cursor-pointer active:scale-95"
              title={t('common.next')}
              aria-label={t('common.next')}
            >
              <span className="hidden sm:inline nova-caption font-semibold">{t('common.next')}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* FORWARD SELECTION TOOLBAR */}
      {isForwardSelecting && (
        <div className="px-4 py-2.5 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-between z-20 backdrop-blur-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0 border border-[var(--nova-accent-color,#ff4e18)]/30">
              <Forward className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[var(--nova-text-primary)]">
                {t('chat.forwardSelected', { count: forwardSelectedIds.size })}
              </span>
              <p className="nova-caption text-[var(--nova-text-muted)]">{t('chat.forwardSelectHint')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleOpenForwardModal}
              className="px-3 py-1.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-[var(--nova-text-primary)] text-xs font-semibold transition cursor-pointer shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30 active:scale-95 flex items-center gap-1.5"
            >
              <Forward className="w-3.5 h-3.5" />
              <span>{t('common.forward')}</span>
            </button>
            <button
              onClick={handleCancelForward}
              className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition flex items-center gap-1 nova-caption font-semibold cursor-pointer active:scale-95"
              title={t('common.cancel')}
            >
              <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
              <span>{t('common.cancel')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Reply Preview Banner */}
      {replyingTo && (
        <div className="px-4 py-2 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-between text-xs z-20 backdrop-blur-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
          <div
            onClick={() => handleJumpToMessage(replyingTo.id)}
            className="flex items-center gap-2.5 truncate cursor-pointer group flex-1 mr-2"
            title={t('chat.replyingTo')}
          >
            <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0 border border-[var(--nova-accent-color,#ff4e18)]/30">
              <Reply className="w-3.5 h-3.5" />
            </div>
            <div className="truncate flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--nova-accent-color,#ff4e18)] font-bold nova-caption group-hover:underline">
                  {t('chat.replyingTo')} {replyingTo.senderId === 'me' ? t('chat.yourself') : profile.name}
                </span>
                <span className="nova-caption text-[var(--nova-text-muted)]">· {t('chat.clickToJump')}</span>
              </div>
              <p className="text-[var(--nova-text-muted)] truncate nova-caption mt-0.5 font-normal">
                {replyingTo.text || (replyingTo.voiceNote ? t('profile.voiceMessage', { duration: replyingTo.voiceNote.duration }) : t('chat.photoAttachment'))}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setReplyingTo(null);
              triggerPinnedToast(t('chat.replyCancelled'));
            }}
            className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition flex items-center gap-1 nova-caption font-semibold cursor-pointer shrink-0 active:scale-95"
            title={t('common.cancel')}
          >
            <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
            <span>{t('common.cancel')}</span>
          </button>
        </div>
      )}

      {/* SCHEDULED MESSAGES QUEUE BANNER */}
      {scheduledMessages.length > 0 && (
        <div className="px-4 py-1.5 bg-[var(--nova-surface-raised)]/95 backdrop-blur-md border-t border-[var(--nova-accent-color,#ff4e18)]/30 flex items-center justify-between text-xs z-20 animate-in fade-in slide-in-from-bottom-1">
          <div className="flex items-center gap-2 truncate">
            <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)] shrink-0 animate-pulse" />
            <span className="text-[var(--nova-text-secondary)] truncate nova-caption">
              <strong className="text-[var(--nova-accent-color,#ff4e18)] font-semibold">
                {scheduledMessages.length}
              </strong>{' '}
              {t('chat.scheduled', { count: scheduledMessages.length })} (
              {scheduledMessages[0].formattedTime}
              {scheduledMessages[0].repeat && scheduledMessages[0].repeat !== 'none' && (
                <>
                  {' '}
                  <Rotate className="w-3 h-3 inline-block text-[var(--nova-accent-color,#ff4e18)] animate-spin" />
                  {t('schedule.repeat.' + scheduledMessages[0].repeat, { defaultValue: scheduledMessages[0].repeat })}
                </>
              )}
              )
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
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
                triggerPinnedToast(t('chat.scheduledSentNow'));
              }}
              className="nova-caption text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer"
            >
              {t('chat.sendNow')}
            </button>
            <button
              onClick={() => {
                setScheduledMessages([]);
                triggerPinnedToast(t('chat.scheduledCancelled'));
              }}
              className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] p-0.5 cursor-pointer text-xs"
              title={t('common.cancel')}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM INPUT AREA — pinned to the bottom of the column, carries the
          bottom safe area so it never sits under the gesture bar. */}
      <div className="chat-composer p-2 pt-0.5 space-y-1.5">
        {/* ATTACHMENT MENU DRAWER — horizontal scrollable tape above composer input */}
        {isAttachmentMenuOpen && (
          <div
            ref={attachmentMenuRef}
            className="flex items-center gap-2 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/30 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto scrollbar-x"
            style={{ zIndex: COMPOSER_ZINDEX.attachmentMenu }}
          >
            <button
              type="button"
              onClick={() => handleAttachItem('photo')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <Camera className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
              <span>{t('common.photo')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('location')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('common.location')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('document')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('common.document')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('poll')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <BarChart2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('common.poll')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('stickers')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <MoodSmile className="w-3.5 h-3.5 text-purple-400" />
              <span>{t('stickers.title', 'Stickers')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('video')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <Video className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('common.videoMemo')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('voice')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <Mic className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
              <span>{t('common.voiceMemo')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowVideoMessage(true);
                setIsAttachmentMenuOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <Video className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('chat.sendOptions.videoMessage', { defaultValue: 'Video Message' })}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAttachItem('ai')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>{t('aiAssistant.title')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAttachmentMenuOpen(false)}
              className="p-1.5 rounded-xl text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
              aria-label={t('common.close')}
              title={t('common.close')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* SMART REPLY SUGGESTIONS */}
        {smartReplySuggestions.length > 0 && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar animate-in fade-in slide-in-from-bottom-1 duration-150"
            data-testid="smart-replies"
          >
            {smartReplySuggestions.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => handleSendSmartReply(reply)}
                className="shrink-0 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] px-3 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-text-primary)] active:scale-95"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* EMOJI QUICK BAR */}
        {isEmojiPickerOpen && !isRecordingVoice && !isRecordingVideo && !isAttachmentMenuOpen && (
          <div
            ref={emojiBarRef}
            className="flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto no-scrollbar"
            data-testid="emoji-bar"
            style={{ zIndex: COMPOSER_ZINDEX.emojiPicker }}
          >
            <span className="nova-caption text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">Insert:</span>
            {['😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setInputText((prev) => prev + emoji);
                  mainInputRef.current?.focus();
                }}
                className="text-lg p-1 rounded-xl hover:bg-[var(--nova-overlay-medium)] hover:scale-125 transition active:scale-90 cursor-pointer shrink-0"
                title={`Insert ${emoji}`}
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsEmojiPickerOpen(false)}
              className="p-1 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
              aria-label={t('a11y.closeEmojiPicker')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* STICKERS / EMOJI / GIF DRAWER */}
        <StickerPickerDrawer
          isOpen={isStickerDrawerOpen}
          onClose={() => setIsStickerDrawerOpen(false)}
          onSelectEmoji={(emoji) => {
            setInputText((prev) => prev + emoji);
            mainInputRef.current?.focus();
          }}
          onSendSticker={handleSendSticker}
          onSendGif={handleSendGif}
          onSelectStickerText={handleInsertStickerText}
          stickerSize={mediaPreferences.stickerSize}
          insertInsteadOfSend={mediaPreferences.stickerInsertInsteadOfSend}
          onPreferencesChange={(change) =>
            setMediaPreferences((prev) => ({
              ...prev,
              ...(change.stickerSize ? { stickerSize: change.stickerSize } : {}),
              ...(typeof change.insertInsteadOfSend === 'boolean'
                ? { stickerInsertInsteadOfSend: change.insertInsteadOfSend }
                : {}),
            }))
          }
        />

        
        {/* STAGED ATTACHMENT PREVIEW CHIP */}
        {stagedAttachment && (
          <div className="flex items-center justify-between gap-2.5 p-2 bg-[var(--nova-surface-raised)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-2xl shadow-xl animate-in slide-in-from-bottom-2 duration-150">
            {stagedAttachment.images && stagedAttachment.images.length > 0 && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center -space-x-2.5 overflow-hidden py-0.5 pl-1 shrink-0">
                  {stagedAttachment.images.slice(0, 3).map((url, i) => (
                      <LazyMedia
                        key={i}
                        src={url}
                        alt=""
                        className="${TOUCH_TARGET.base} rounded-xl object-cover border-2 border-[var(--nova-border-color)] shadow-md"
                      />
                  ))}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                    {stagedAttachment.images.length}{' '}
                    {stagedAttachment.images.length === 1 ? 'photo attached' : 'photos attached'}
                  </span>
                  <span className="nova-caption text-[var(--nova-text-muted)]">Ready to send with your message</span>
                </div>
              </div>
            )}

            {stagedAttachment.document && (
              <div className="flex items-center gap-2.5 pl-1 min-w-0">
                <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                    {stagedAttachment.document.name}
                  </span>
                  <span className="nova-caption text-[var(--nova-text-muted)]">{stagedAttachment.document.size}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setStagedAttachment(null)}
              className="p-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0 ml-auto"
              aria-label={t('a11y.removeAttachment')}
              title={t('a11y.removeAttachment')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* COMPOSER ROW — Telegram-style button layout
             [Schedule] [Attach] [Text input flex-1] [Mic/Send]
             All buttons use COMPOSER_BUTTON base size (adaptive w-10/w-11).
             z-index layers from COMPOSER_ZINDEX prevent overlap. */}
        <div
          className="relative flex items-center gap-1.5 sm:gap-2"
          style={{ zIndex: COMPOSER_ZINDEX.composerRow }}
        >
          {/* Left: Schedule / send-options button */}
          <button
            type="button"
            onClick={(event) => openSendOptions(event.currentTarget)}
            className={`${COMPOSER_BUTTON.secondary} shrink-0 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md ${
              disappearAfter > 0 || viewOnceMode
                ? 'bg-[var(--nova-accent-color,#ff4e18)]/20 border-[var(--nova-accent-color,#ff4e18)]/50 text-[var(--nova-accent-color,#ff4e18)]'
                : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('chat.sendOptions.title')}
            aria-label={t('chat.sendOptions.title')}
            aria-haspopup="menu"
            aria-expanded={isSendOptionsOpen}
          >
            <Clock className="w-5 h-5" />
            {(disappearAfter > 0 || viewOnceMode) && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] shadow" />
            )}
          </button>

          {/* Left: Attachment (paperclip) button */}
          <button
            type="button"
            onClick={() => {
              setIsAttachmentMenuOpen((prev) => !prev);
              setIsEmojiPickerOpen(false);
              setIsFileModalOpen(false);
            }}
            className={`${COMPOSER_BUTTON.secondary} rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0 ${
              isFileModalOpen || stagedAttachment
                ? 'bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] border-[var(--nova-accent-color,#ff4e18)] shadow-[var(--nova-accent-color,#ff4e18)]/30'
                : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            aria-label={t('common.attach')}
            title={t('common.attach')}
          >
            <Paperclip className="w-5 h-5" />
          </button>

          {/* Center: Text input (flex-1 fills available space) */}
          <div className="flex-1 bg-[var(--nova-surface-raised)]/80 border border-[var(--nova-border-subtle)] focus-within:border-[var(--nova-accent-color)]/50 rounded-full pl-3.5 sm:pl-4 pr-1.5 py-1 flex items-center transition min-w-0">
            <ChatTextInput
              ref={mainInputRef}
              resetKey={chatId}
              initialValue={getDraft(chatId)}
              placeholder={
                replyingTo
                  ? t('chat.replyingToName', {
                      name: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
                    })
                  : t('chat.typeMessage')
              }
              commandMenuOpen={commandMenuOpen}
              enableSlash={!!botId}
              onChangeText={handleComposerTextChange}
              onHasTextChange={setHasInputText}
              onEnter={() => handleSendMessage()}
              onSlash={() => setCommandMenuOpen(true)}
              onEscape={() => setCommandMenuOpen(false)}
              availableBots={getBotSession ? getBotSession().listBots().map((b) => ({ id: b.manifest.id, username: b.manifest.username, name: b.manifest.name })) : []}
              onBotMention={(bot) => {
                // Navigate to bot chat
                if (bot.id !== chatId) {
                  navigate('chat', { chatId: bot.id });
                }
              }}
            />
            {commandMenuOpen && botCommands?.length && (
              <CommandMenu
                commands={botCommands}
                isOpen={commandMenuOpen}
                onSelect={(command) => {
                  setInputText(`/${command} `);
                  setCommandMenuOpen(false);
                  void mainInputRef.current?.focus();
                }}
                onClose={() => setCommandMenuOpen(false)}
              />
            )}

            {/* Bot commands button */}
            {botId && (
              <button
                type="button"
                onClick={() => {
                  if (botCommands?.length) {
                    setCommandMenuOpen((prev) => !prev);
                  } else {
                    setInputText((prev) => (prev.startsWith('/') ? prev : `/${prev}`));
                  }
                  mainInputRef.current?.focus();
                }}
                className={`p-2 rounded-full transition cursor-pointer shrink-0 active:scale-90 ${
                  commandMenuOpen
                    ? 'text-[var(--nova-accent-color,#ff4e18)] bg-[var(--nova-overlay-medium)]'
                    : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-overlay-medium)]'
                }`}
                title={t('bot.commands', { defaultValue: 'Bot commands' })}
                aria-label={t('bot.commands', { defaultValue: 'Bot commands' })}
              >
                <Bot className="w-5 h-5" />
              </button>
            )}

            {/* Emoji Picker Button inside input field */}
            <button
              type="button"
              onClick={() => {
                setIsEmojiPickerOpen((prev) => !prev);
                setIsAttachmentMenuOpen(false);
              }}
              className={`p-2 rounded-full transition cursor-pointer shrink-0 active:scale-90 ${
                isEmojiPickerOpen
                  ? 'text-[var(--nova-accent-color,#ff4e18)] bg-[var(--nova-overlay-medium)]'
                  : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
              aria-label={t('common.react')}
              title={t('common.react')}
            >
              <MoodSmile className="w-5 h-5" />
            </button>
          </div>

          {/* Right: Send button (has text) OR Voice / Video memo input (no text) */}
          <div className="relative shrink-0">
            {/* Recording active → stop button replaces mic/video input */}
            {(isRecordingVoice || isRecordingVideo) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (isRecordingVoice) voiceMemoRef.current?.stopAndPreview();
                    else videoMemoRef.current?.stopAndPreview();
                  }}
                  className={`${COMPOSER_BUTTON.secondary} rounded-full bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-md shrink-0 animate-in fade-in duration-150`}
                  title={isRecordingVoice ? t('voiceMemo.stopAndPreview', 'Stop recording') : t('videoMemo.stopAndPreview', 'Stop recording')}
                  aria-label={isRecordingVoice ? t('voiceMemo.stopAndPreview', 'Stop recording') : t('videoMemo.stopAndPreview', 'Stop recording')}
                >
                  <Square className="w-3 h-3 fill-[var(--nova-text-primary)] text-[var(--nova-text-primary)]" />
                </button>
              </>
            )}
            {!isRecordingVoice && !isRecordingVideo && !isAttachmentMenuOpen && (
              <>
                {hasInputText ? (
                  <>
                    {scheduledMessages.length > 0 && (
                      <span
                        className={`absolute -top-1.5 -left-1 z-[${COMPOSER_ZINDEX.stagingTooltip}] min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] nova-caption font-bold flex items-center justify-center shadow-md`}
                        title={`${scheduledMessages.length} scheduled`}
                      >
                        {scheduledMessages.length}
                      </span>
                    )}
                    <button
                      type="button"
                      onPointerDown={handleSendPointerDown}
                      onPointerUp={handleSendPointerUp}
                      onPointerLeave={handleSendPointerCancel}
                      onPointerCancel={handleSendPointerCancel}
                      onClick={(e) => {
                        if (e.detail === 0) handleSendMessage();
                        else openSendOptions(e.currentTarget);
                      }}
                      style={{ touchAction: 'manipulation' }}
                      className={`${COMPOSER_BUTTON.send} rounded-full bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] active:scale-90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/30 transition cursor-pointer relative group select-none animate-in zoom-in-75 fade-in duration-150`}
                      title={t('common.send')}
                      aria-label={t('common.send')}
                      aria-haspopup="menu"
                      aria-expanded={isSendOptionsOpen}
                    >
                      <Send className="w-5 h-5 ml-0.5" />
                      {/* Hold hint badge */}
                      <div className="absolute -top-7 right-0 bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] nova-caption px-2 py-0.5 rounded-full border border-[var(--nova-border-subtle)] opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none shadow-md">
                        {t('chat.sendOptions.hold')}
                      </div>
                    </button>
                  </>
                ) : (
                  <>
                    {showVideoMessage ? (
                      <VideoMessageInput
                        ref={videoMessageInputRef}
                        onSendVideoMessage={handleSendVideoMessage}
                        onScheduleVideoMessage={(videoMessage) => {
                          setShowVideoMessage(false);
                        }}
                        disabled={isSearchOpen}
                      />
                    ) : showVideoMemo ? (
                      <VideoMemoInput
                        ref={videoMemoRef}
                        onSendVideoMemo={(note) => {
                          setRecordedVideoNote(note);
                          setShowVideoMemo(false);
                        }}
                        onScheduleVideoMemo={(note) => {
                          setRecordedVideoNote(note);
                          setIsScheduleModalOpen(true);
                          setShowVideoMemo(false);
                        }}
                        onActiveChange={setIsRecordingVideo}
                        disabled={isSearchOpen}
                      />
                    ) : (
                      <VoiceMemoInput
                        ref={voiceMemoRef}
                        onSendVoiceMemo={handleSendVoiceNote}
                        onScheduleVoiceMemo={(note) => {
                          setRecordedVoiceNote(note);
                          setIsScheduleModalOpen(true);
                        }}
                        onActiveChange={setIsRecordingVoice}
                        disabled={isSearchOpen}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* One send-options sheet for both the clock button and the send
            button, so the composer row only carries the mic/send switch. */}
        {isSendOptionsOpen &&
          createPortal(
          <>
            <div className="fixed inset-0" style={{ zIndex: COMPOSER_ZINDEX.sendOptionsBackdrop }} onClick={() => setIsSendOptionsOpen(false)} />
            <div
              ref={sendOptionsPanelRef}
              role="menu"
              aria-label={t('chat.sendOptions.title')}
              style={{
                top: sendOptionsPosition?.top,
                bottom: sendOptionsPosition?.bottom,
                left: sendOptionsPosition?.left ?? 8,
                zIndex: COMPOSER_ZINDEX.sendOptionsPanel,
              }}
              className="fixed w-64 overflow-hidden rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/98 shadow-2xl shadow-black/80 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-1 duration-150"
            >
              <div className="border-b border-[var(--nova-border-subtle)] px-3 py-2 nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">
                {t('chat.sendOptions.title')}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSendSilently((prev) => !prev);
                  triggerPinnedToast(sendSilently ? t('chat.sendOptions.silentOff') : t('chat.sendOptions.silentOn'));
                  setIsSendOptionsOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
              >
                <span className="flex items-center gap-2.5">
                  <VolumeX className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
                  <span>{t('chat.sendOptions.silent')}</span>
                </span>
                {sendSilently && <Check className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSendOptionsOpen(false);
                  setIsScheduleModalOpen(true);
                }}
                className="flex w-full items-center gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
              >
                <Clock className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
                <span>{t('chat.sendOptions.schedule')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewOnceMode((prev) => !prev);
                  setIsSendOptionsOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
              >
                <span className="flex items-center gap-2.5">
                  <Eye className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
                  <span>{t('chat.sendOptions.viewOnce')}</span>
                </span>
                {viewOnceMode && <Check className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />}
              </button>
              <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
              <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
                {t('chat.sendOptions.disappearing')}
              </div>
              <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
                {[
                  { value: 0, label: t('chat.sendOptions.off') },
                  { value: 5, label: t('chat.sendOptions.seconds', { count: 5 }) },
                  { value: 10, label: t('chat.sendOptions.seconds', { count: 10 }) },
                  { value: 30, label: t('chat.sendOptions.seconds', { count: 30 }) },
                  { value: 60, label: t('chat.sendOptions.minute') },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setDisappearAfter(option.value);
                      setIsSendOptionsOpen(false);
                    }}
                    aria-pressed={disappearAfter === option.value}
                    className={`rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center ${
                      disappearAfter === option.value
                        ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                        : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </>,
          document.body,
          )}
      </div>
        </>
      )}

      {/* GROUP MEMBERS DIALOG */}
      {isGroupChat && isGroupMembersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setIsGroupMembersOpen(false)}
        >
          <div
            ref={groupMembersRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('chat.groupMembers')}
            data-testid="group-members-dialog"
            className="w-full max-w-sm mx-4 bg-[var(--nova-surface)]/98 border border-[var(--nova-border-color)] rounded-3xl shadow-2xl shadow-black/80 overflow-hidden animate-in zoom-in-95 fade-in duration-200"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="p-4 border-b border-[var(--nova-border-subtle)] flex items-center justify-between">
              <h3 className="font-bold text-base text-[var(--nova-text-primary)]">
                {t('chat.groupMembers')}
                <span className="ml-1.5 text-xs font-normal text-[var(--nova-text-muted)]">
                  ({groupMembers.length})
                </span>
              </h3>
              <button
                onClick={() => setIsGroupMembersOpen(false)}
                className="p-1.5 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {currentUserIsGroupAdmin && pendingJoinRequests.length > 0 && (
              <div
                data-testid="join-requests"
                className="border-b border-[var(--nova-border-subtle)] px-4 py-3 space-y-2"
              >
                <span className="nova-caption font-semibold uppercase tracking-wide text-[var(--nova-text-muted)]">
                  {t('chat.joinRequests')}
                </span>
                {pendingJoinRequests.map((request) => (
                  <div key={request.fingerprint} className="flex items-center gap-2">
                    <span className="flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)] font-mono">
                      {request.name || request.fingerprint}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void handleApproveJoinRequest(request.fingerprint);
                      }}
                      aria-label={`${t('chat.approveJoinRequest')}: ${request.fingerprint}`}
                      className="px-2.5 py-1 rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/20 border border-[var(--nova-accent-color,#ff4e18)]/40 nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff4e18)]/30 transition cursor-pointer shrink-0"
                    >
                      {t('chat.approveJoinRequest')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectJoinRequest(request.fingerprint)}
                      aria-label={`${t('chat.rejectJoinRequest')}: ${request.fingerprint}`}
                      className="px-2.5 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0"
                    >
                      {t('chat.rejectJoinRequest')}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="max-h-[260px] overflow-y-auto">
              {groupMembers.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-[var(--nova-text-muted)]">
                  {t('chat.noMembers')}
                </p>
              ) : (
                groupMembers.map((member) => (
                  <div
                    key={member}
                    className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--nova-border-subtle)] last:border-0"
                  >
                    <span className="flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)] font-mono">
                      {member}
                    </span>
                    <span
                      data-testid={`group-role-${member}`}
                      className={`px-1.5 py-0.5 rounded-full nova-caption font-semibold uppercase tracking-wide ${
                        getMemberRole(groupRoles, member) === 'admin'
                          ? 'bg-[var(--nova-accent-color,#ff4e18)]/20 text-[var(--nova-accent-color,#ff4e18)] border border-[var(--nova-accent-color,#ff4e18)]/40'
                          : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] border border-[var(--nova-border-subtle)]'
                      }`}
                    >
                      {t(
                        getMemberRole(groupRoles, member) === 'admin'
                          ? 'chat.roleAdmin'
                          : 'chat.roleMember',
                      )}
                    </span>
                    {currentUserIsGroupAdmin && member !== localFingerprint && (
                      <button
                        type="button"
                        onClick={() => handleToggleGroupRole(member)}
                        aria-label={`${t(
                          getMemberRole(groupRoles, member) === 'admin'
                            ? 'chat.makeMember'
                            : 'chat.makeAdmin',
                        )}: ${member}`}
                        className="w-7 h-7 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center transition cursor-pointer"
                      >
                        <ShieldCheck
                          className={`w-3.5 h-3.5 ${
                            getMemberRole(groupRoles, member) === 'admin' ? 'text-current' : 'opacity-40'
                          }`}
                        />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void handleRemoveGroupMember(member);
                      }}
                      disabled={!currentUserIsGroupAdmin}
                      aria-label={`${t('chat.removeMember')}: ${member}`}
                      title={currentUserIsGroupAdmin ? undefined : t('chat.adminOnly')}
                      className="w-7 h-7 rounded-full text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center transition cursor-pointer disabled:opacity-30 disabled:hover:text-[var(--nova-text-muted)] disabled:hover:bg-transparent disabled:cursor-not-allowed"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {groupInvite && (
              <div className="px-4 py-3 border-t border-[var(--nova-border-subtle)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="nova-caption font-semibold uppercase tracking-wide text-[var(--nova-text-muted)]">
                    {t('chat.inviteTitle')}
                  </span>
                  <button
                    type="button"
                    onClick={handleRegenerateGroupInvite}
                    disabled={!currentUserIsGroupAdmin}
                    title={currentUserIsGroupAdmin ? undefined : t('chat.adminOnly')}
                    className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)] hover:underline transition cursor-pointer disabled:text-[var(--nova-text-muted)] disabled:no-underline disabled:cursor-not-allowed"
                  >
                    {t('chat.inviteRegenerate')}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={groupInvite.link}
                    aria-label={t('chat.inviteTitle')}
                    onFocus={(event) => event.currentTarget.select()}
                    className="flex-1 min-w-0 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 nova-caption text-[var(--nova-text-secondary)] font-mono outline-none focus:border-[var(--nova-accent-color,#ff4e18)]/60"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyGroupInvite();
                    }}
                    aria-label={t('chat.inviteCopy')}
                    className="px-3 py-2 rounded-xl bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-xs font-semibold hover:bg-[var(--nova-overlay-strong)] transition cursor-pointer shrink-0"
                  >
                    {t('chat.inviteCopy')}
                  </button>
                </div>
                <p className="nova-caption leading-snug text-[var(--nova-text-muted)]">{t('chat.inviteHint')}</p>
              </div>
            )}

            <div className="p-3 border-t border-[var(--nova-border-subtle)] flex items-center gap-2">
              {currentUserIsGroupAdmin ? (
                <>
                  <input
                    value={newMemberFingerprint}
                    onChange={(event) => setNewMemberFingerprint(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void handleAddGroupMember();
                    }}
                    placeholder={t('chat.memberFingerprint')}
                    aria-label={t('chat.memberFingerprint')}
                    className="flex-1 min-w-0 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--nova-text-primary)] placeholder:text-[var(--nova-text-muted)] outline-none focus:border-[var(--nova-accent-color,#ff4e18)]/60"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void handleAddGroupMember();
                    }}
                    disabled={!newMemberFingerprint.trim()}
                    className="px-3 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--nova-accent-color,#ff5d2b)] transition cursor-pointer shrink-0"
                  >
                    {t('chat.addMember')}
                  </button>
                </>
              ) : (
                <p className="nova-caption text-[var(--nova-text-muted)]">{t('chat.adminOnly')}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FILE TRANSFER PROGRESS */}
      {fileTransfer &&
        (() => {
          const percent =
            fileTransfer.total > 0
              ? Math.min(100, Math.round((fileTransfer.bytes / fileTransfer.total) * 100))
              : 0;
          const label =
            fileTransfer.direction === 'send'
              ? t('chat.fileSending')
              : t('chat.fileReceiving');
          return (
            <div
              role="status"
              aria-live="polite"
              data-testid="file-transfer-progress"
              className="fixed bottom-28 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,360px)] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/97 backdrop-blur-xl px-3 py-2.5 shadow-2xl shadow-black/60"
            >
              <div className="flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-primary)]">
                <span className="truncate">{fileTransfer.fileName}</span>
                <span className="tabular-nums text-[var(--nova-text-muted)]">{percent}%</span>
              </div>
              <div
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nova-overlay-medium)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-label={t('chat.fileTransfer')}
              >
                <div
                  className="h-full rounded-full bg-[var(--nova-accent-color,#ff4e18)] transition-[width] duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between nova-caption text-[var(--nova-text-muted)]">
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() => {
                    void fileTransferManager.cancelTransfer(fileTransfer.id);
                    setFileTransfer(null);
                  }}
                  className="text-[var(--nova-accent-color,#ff4e18)] hover:underline cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          );
        })()}

      {/* Wallpaper Settings Modal */}
      <React.Suspense fallback={<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50" data-testid="wallpaper-modal-loading" />}>
        <WallpaperSettingsModal
          isOpen={isWallpaperModalOpen}
          currentWallpaper={wallpaperId}
          intensity={wallpaperIntensity}
          onSelect={handleSelectWallpaper}
          onIntensityChange={handleIntensityChange}
          onCycle={handleCycleWallpaper}
          onClose={() => setIsWallpaperModalOpen(false)}
        />
      </React.Suspense>

      {/* SCHEDULE MESSAGE MODAL */}
      <React.Suspense fallback={<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50" data-testid="schedule-modal-loading" />}>
        <ScheduleMessageModal
          isOpen={isScheduleModalOpen}
          messageText={inputTextRef.current || (recordedVoiceNote ? t('profile.voiceMessage', { duration: recordedVoiceNote.duration }) : '')}
          onSchedule={handleScheduleMessage}
          onClose={() => setIsScheduleModalOpen(false)}
        />
      </React.Suspense>

      {/* PREMIUM GIFT PICKER (G1) */}
      <GiftPickerModal
        isOpen={isGiftPickerOpen}
        busy={isGiftSending}
        error={giftPurchaseError}
        onSelect={(plan, occasion) => void handleSendGift(plan, occasion)}
        onClose={() => {
          if (!isGiftSending) {
            setIsGiftPickerOpen(false);
            setGiftPurchaseError(null);
          }
        }}
      />

      {/* COLLECTIBLE GIFT PICKER (G3) */}
      <CollectibleGiftPicker
        isOpen={isCollectibleGiftPickerOpen}
        onClose={() => setIsCollectibleGiftPickerOpen(false)}
        onGiftClaimed={(gift, series) => {
          setClaimedCollectibleGifts(prev => [...prev, {
            code: gift.code,
            seriesId: gift.seriesId,
            seriesName: series.name,
            serialNumber: gift.serialNumber,
            rarity: series.rarity,
            occasion: series.occasion,
            plan: series.plan,
            status: 'unclaimed',
          }]);
          // Trigger occasion effect for claimed gift
          if (series.occasion) {
            setOccasionEffect({ occasion: series.occasion, messageId: `picker-${gift.seriesId}-${gift.serialNumber}` });
          }
        }}
        currentFingerprint={identity?.fingerprint || 'local'}
      />

      {/* REPORT BOT MODAL */}
      {isReportBotOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
        >
          <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
              <h3 className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.reportBot', { defaultValue: 'Report bot' })}</h3>
              <button
                onClick={() => setIsReportBotOpen(false)}
                className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer`}
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-[0.8125rem] text-[var(--nova-text-secondary)]">
                {t('chat.reportBotDesc', { defaultValue: 'Report this bot for spam, abuse, or violating terms. Your report will be reviewed.' })}
              </p>
              <div className="space-y-2">
                {BOT_REPORT_REASONS.map((reason: BotReportReason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => {
                      if (botId) recordBotReport(botId, reason);
                      showToast(`${t('chat.reportSubmitted', { defaultValue: 'Report submitted: ' })}${reason}`);
                      setIsReportBotOpen(false);
                    }}
                    className="w-full py-2 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                  >
                    {reason.charAt(0).toUpperCase() + reason.slice(1)}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsReportBotOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BLOCK BOT CONFIRM MODAL */}
      {isBlockBotConfirm && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
        >
          <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
              <h3 className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.blockBot', { defaultValue: 'Block bot' })}</h3>
              <button
                onClick={() => setIsBlockBotConfirm(false)}
                className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer`}
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-[0.8125rem] text-[var(--nova-text-secondary)]">
                {t('chat.blockBotConfirm', { defaultValue: 'Block this bot? You will no longer receive messages from it.' })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsBlockBotConfirm(false);
                    if (!botId || !getBotSession) return;
                    void getBotSession()
                      .setBlocked(botId, true)
                      .then(() => {
                        setBotBlocked(true);
                        setBotTyping(false);
                        showToast(t('chat.botBlocked', { defaultValue: 'Bot blocked' }));
                      })
                      .catch(() => {
                        showToast(t('chat.botBlockFailed', { defaultValue: 'Could not block bot' }));
                      });
                  }}
                  className="flex-1 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/30 transition cursor-pointer"
                >
                  {t('chat.block', { defaultValue: 'Block' })}
                </button>
                    <button
                      type="button"
                      onClick={() => setIsBlockBotConfirm(false)}
                      className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                    >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {incomingCall && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-6">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nova-accent-color,#ff4e18)]/15 text-[var(--nova-accent-color,#ff4e18)]">
              {incomingCall.mode === 'video' ? <Video className="h-7 w-7" /> : <Phone className="h-7 w-7" />}
            </div>
            <p className="text-xs uppercase tracking-widest text-[var(--nova-text-muted)]">
              {t('videoCall.incomingCall')}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[var(--nova-text-primary)]">{profile.name}</h3>
            <p className="mt-1 text-xs text-[var(--nova-text-muted)]">
              {incomingCall.mode === 'video' ? 'Video call' : 'Voice call'}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={handleDeclineIncomingGroupCall}
                className="flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] py-2.5 text-sm font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)]"
              >
                {t('videoCall.decline')}
              </button>
              <button
                type="button"
                onClick={handleAcceptIncomingCall}
                className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[var(--nova-on-accent)] transition hover:bg-emerald-400"
              >
                {t('videoCall.accept')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN MEDIA CALL OVERLAY */}
      <React.Suspense fallback={<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90" data-testid="video-call-loading" />}>
        <VideoCallOverlay
          isOpen={isVideoCallOpen}
          isMinimized={isVideoCallMinimized}
          onEndCall={handleEndVideoCall}
          onMinimize={() => setIsVideoCallMinimized(true)}
          onMaximize={() => setIsVideoCallMinimized(false)}
          contactName={profile.name}
          contactAvatar={profile.avatar}
          mode={callMode}
          localStream={localCallStream}
          remoteStream={remoteCallStream}
          connectionStatus={callConnectionStatus}
          hidesIp={loadPrivacyPrefs().webrtcRelayOnly}
          isMicOn={isCallMicOn}
          isCameraOn={isCallCameraOn}
          onToggleMic={() => {
            setIsCallMicOn((prev) => {
              mediaCallRef.current?.setMicrophoneEnabled(!prev);
              return !prev;
            });
          }}
          onToggleCamera={() => {
            setIsCallCameraOn((prev) => {
              mediaCallRef.current?.setCameraEnabled(!prev);
              return !prev;
            });
          }}
        />
      </React.Suspense>

      {/* GROUP VIDEO CALL OVERLAY */}
      <React.Suspense fallback={<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90" data-testid="group-video-call-loading" />}>
        <GroupVideoCallOverlay
          isOpen={isGroupCallOpen}
          onEndCall={handleEndGroupCall}
          onMinimize={() => {}} // Group calls don't minimize for now
          callManager={groupCallManager}
          mode={callMode}
        hidesIp={loadPrivacyPrefs().webrtcRelayOnly}
        localName={account.displayName}
        localAvatar={account.avatar}
      />
      </React.Suspense>

      {/* REACTION NOTIFICATIONS PANEL */}
      <React.Suspense fallback={<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90" data-testid="reaction-notifications-loading" />}>
        <ReactionNotificationsPanel
          isOpen={isReactionNotificationsOpen}
          onClose={() => setIsReactionNotificationsOpen(false)}
        />
      </React.Suspense>

      {/* SIMULATED FILE & MEDIA SELECTION MODAL */}
      <FileSelectionModal
        isOpen={isFileModalOpen}
        onClose={() => setIsFileModalOpen(false)}
        onSendAttachment={handleSendAttachmentFromModal}
        onStageAttachment={(payload) => {
          setStagedAttachment(payload);
          triggerPinnedToast(
            payload.images
              ? `${payload.images.length} photo(s) attached`
              : payload.document
              ? `${payload.document.name} attached`
              : 'Attachment added'
          );
        }}
        onEditImage={handleEditImage}
      />

      {/* PHOTO EDITOR */}
      <PhotoEditor
        ref={photoEditorRef}
        onSave={(blob) => {
          const objectUrl = URL.createObjectURL(blob);
          setStagedAttachment({ images: [objectUrl] });
          triggerPinnedToast('Edited photo attached');
        }}
        onCancel={() => {}}
      />

      {/* AI ASSISTANT */}
      <AIAssistant
        ref={aiAssistantRef}
        onResult={(action, result) => {
          if (action === 'reply' && result) {
            setInputText(result);
            setHasInputText(true);
          }
        }}
        chatContext={aiChatContext}
      />

      {/* POLL CREATE MODAL */}
      <PollCreateModal
        isOpen={isPollModalOpen}
        onClose={() => setIsPollModalOpen(false)}
        onCreatePoll={handleCreatePoll}
      />

      {/* LOCATION PICKER MODAL */}
      <LocationPickerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSendLocation={handleSendLocation}
      />

      {/* FORWARD RECIPIENT MODAL */}
      {isForwardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setIsForwardModalOpen(false)}>
          <div
            className="w-full max-w-sm mx-4 bg-[var(--nova-surface)]/98 border border-[var(--nova-border-color)] rounded-3xl shadow-2xl shadow-black/80 overflow-hidden animate-in zoom-in-95 fade-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[var(--nova-border-subtle)] flex items-center justify-between">
              <h3 className="font-bold text-lg text-[var(--nova-text-primary)]">{t('chat.forwardTo')}</h3>
              <button
                onClick={() => setIsForwardModalOpen(false)}
                className="p-1.5 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                aria-label={t('a11y.closeForward')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {/* Recent chats first */}
              {(() => {
                const recentChats = MOCK_CHATS.filter((c) => c.id !== chatId && c.type !== 'channel' && c.unreadCount && c.unreadCount > 0);
                const otherChats = MOCK_CHATS.filter((c) => c.id !== chatId && c.type !== 'channel' && (!c.unreadCount || c.unreadCount === 0));
                return (
                  <>
                    {recentChats.length > 0 && (
                      <div className="px-3 py-2 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
                        {t('chat.recent', { defaultValue: 'Recent' })}
                      </div>
                    )}
                    {recentChats.map((chat) => (
                      <button
                        key={chat.id}
                        onClick={() => handleForwardToChat(chat.id)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                      >
                        <LazyMedia
                          src={chat.avatar}
                          alt=""
                          className="${TOUCH_TARGET.base} rounded-full object-cover ring-1 ring-[var(--nova-border-subtle)]"
                        />
                        <div className="text-left min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[var(--nova-text-primary)] truncate">{chat.name}</p>
                          <p className="nova-caption text-[var(--nova-text-muted)]">
                            {chat.type === 'group' ? t('chat.group') : t('chat.direct')}
                          </p>
                        </div>
                        <Forward className="w-4 h-4 text-[var(--nova-accent-color,#ff4e18)] shrink-0" />
                      </button>
                    ))}
                    {(recentChats.length > 0 || otherChats.length > 0) && (
                      <div className="h-px bg-[var(--nova-border-subtle)] my-1" />
                    )}
                    {otherChats.map((chat) => (
                      <button
                        key={chat.id}
                        onClick={() => handleForwardToChat(chat.id)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                      >
                        <LazyMedia
                          src={chat.avatar}
                          alt=""
                          className="${TOUCH_TARGET.base} rounded-full object-cover ring-1 ring-[var(--nova-border-subtle)]"
                        />
                        <div className="text-left min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[var(--nova-text-primary)] truncate">{chat.name}</p>
                          <p className="nova-caption text-[var(--nova-text-muted)]">
                            {chat.type === 'group' ? t('chat.group') : t('chat.direct')}
                          </p>
                        </div>
                        <Forward className="w-4 h-4 text-[var(--nova-accent-color,#ff4e18)] shrink-0" />
                      </button>
                    ))}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
      {activeThreadRootId && (
        <div
          ref={threadRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('chat.thread')}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in"
        >
          <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-5 max-w-md w-full shadow-2xl space-y-3 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.thread')}</h3>
              <button
                onClick={() => setActiveThreadRootId(null)}
                className="p-1.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
                aria-label={t('a11y.closeThread')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {getThreadMessages(messages, activeThreadRootId).map((m) => (
                  <div key={m.id} className="px-3 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs text-[var(--nova-text-primary)]">
                    {m.text || (m.deleted ? t('chat.messageDeleted') : '…')}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

  {isMoreMenuOpen &&
        createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsMoreMenuOpen(false)} />
            <div
              ref={moreMenuPanelRef}
              role="menu"
              aria-label={t('chat.chatActions')}
              style={{ top: moreMenuPosition?.top ?? 8, left: moreMenuPosition?.left ?? 8 }}
              className="fixed z-50 max-h-[calc(100dvh-1rem)] w-64 overflow-y-auto rounded-2xl border border-[var(--nova-border-strong)] bg-[var(--nova-surface)]/[0.98] shadow-[var(--shadow-2)] backdrop-blur-xl animate-in fade-in slide-in-from-top-1 duration-150"
            >
              <div className="px-3 py-2 border-b border-[var(--nova-border-strong)] nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">
                {t('chat.chatActions')}
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenProfile();
                  setIsMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                <span>{t('chat.contactInfo')}</span>
              </button>
              {!isGroupChat && !botId && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setGiftPurchaseError(null);
                      setIsGiftPickerOpen(true);
                      setIsMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('gift.menu')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCollectibleGiftPickerOpen(true);
                      setIsMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                  >
                    <IconAward className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('collectibleGift.menu', { defaultValue: 'Collectible Gifts' })}</span>
                  </button>
                </>
              )}
              {isGroupChat && (
                <button
                  type="button"
                  onClick={() => {
                    setIsGroupMembersOpen(true);
                    setIsMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                  <span>{t('chat.groupMembers')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveHeaderTab('gallery');
                  setIsMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                <span>{t('chat.mediaLinks')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsWallpaperModalOpen(true);
                  setIsMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                <span>{t('chat.appearance')}</span>
              </button>
              <button
                ref={themePickerAnchorRef}
                type="button"
                onClick={() => {
                  setIsThemePickerOpen(true);
                  setIsMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                <span>{t('chat.chatTheme')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleChatNotifications();
                  setIsMoreMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs transition cursor-pointer ${
                  chatNotificationsEnabled
                    ? 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
                    : 'text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-weak)]'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {chatNotificationsEnabled
                    ? t('chat.disableNotifications')
                    : t('chat.enableNotifications')}
                </span>
              </button>
              {scheduledMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsScheduleModalOpen(true);
                    setIsMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
                  <span>{t('chat.scheduledCount', { count: scheduledMessages.length })}</span>
                </button>
              )}
              {botId && (
                <>
                  <div className="h-px bg-[var(--nova-overlay-medium)] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      setIsReportBotOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                  >
                    <ShieldExclamation className="w-3.5 h-3.5" />
                    <span>{t('chat.reportBot', { defaultValue: 'Report bot' })}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      if (botBlocked) {
                        if (!botId || !getBotSession) return;
                        void getBotSession()
                          .setBlocked(botId, false)
                          .then(() => {
                            setBotBlocked(false);
                            showToast(t('chat.botUnblocked', { defaultValue: 'Bot unblocked' }));
                          })
                          .catch(() => {
                            showToast(t('chat.botUnblockFailed', { defaultValue: 'Could not unblock bot' }));
                          });
                        return;
                      }
                      setIsBlockBotConfirm(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>
                      {botBlocked
                        ? t('chat.unblockBot', { defaultValue: 'Unblock bot' })
                        : t('chat.blockBot', { defaultValue: 'Block bot' })}
                    </span>
                  </button>
                </>
              )}
              <div className="h-px bg-[var(--nova-overlay-medium)] my-1" />
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('common.close')}</span>
              </button>
            </div>
          </>,
          document.body,
        )}
      <MediaLightbox
        mediaLightbox={mediaLightbox}
        mediaScale={mediaScale}
        mediaPosition={mediaPosition}
        mediaLightboxRef={mediaLightboxRef}
        t={t}
        onClose={() => { setMediaLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
        onPrevious={() => {
          setMediaLightbox((current) =>
            current
              ? { ...current, index: (current.index - 1 + current.urls.length) % current.urls.length }
              : current,
          );
          setMediaScale(1);
          setMediaPosition({ x: 0, y: 0 });
        }}
        onNext={() => {
          setMediaLightbox((current) =>
            current
              ? { ...current, index: (current.index + 1) % current.urls.length }
              : current,
          );
          setMediaScale(1);
          setMediaPosition({ x: 0, y: 0 });
        }}
        onZoomOut={() => setMediaScale((s) => Math.max(1, s - 0.5))}
        onResetZoom={() => { setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
        onZoomIn={() => setMediaScale((s) => Math.min(4, s + 0.5))}
        onDownload={() => {
          const url = mediaLightbox?.urls[mediaLightbox?.index ?? 0];
          if (url) {
            const a = document.createElement('a');
            a.href = url;
            a.download = url.split('/').pop() || 'download';
            a.rel = 'noopener';
            document.body.appendChild(a);
            a.click();
            a.remove();
            triggerPinnedToast('Download started');
          }
        }}
      />
      {textSelection && (
        <div
          className="fixed inset-0 z-[80]"
          onClick={closeTextSelection}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[85] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-xl p-2 shadow-[var(--shadow-2)] animate-in zoom-in-95 fade-in duration-150"
            style={{
              top: textSelection.position.y - 60,
              left: textSelection.position.x,
              transform: 'translateX(-50%)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(textSelection.text);
                closeTextSelection();
                triggerPinnedToast(t('common.copied'));
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-lg cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>{t('common.copy')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeTextSelection();
                // Future: Add translate functionality
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-lg cursor-pointer"
            >
              <Language className="w-4 h-4" />
              <span>{t('chat.translate')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mini App overlay (Phase B7) — opens on top of the chat when a `web_app` button is pressed. */}
      {openMiniApp && (
          <div className="fixed inset-0 z-50 flex flex-col bg-[var(--nova-canvas)]/95 backdrop-blur-sm">
            <MiniAppIframe
              botId={openMiniApp.botId}
              webAppUrl={openMiniApp.webAppUrl}
              userId="me"
              secret={openMiniApp.secret}
              onClose={() => setOpenMiniApp(null)}
              onInlineQuery={handleMiniAppInlineQuery}
              onMainButtonClick={() => {
                appendSystemMessage(`Mini App: ${openMiniApp.botId} main button pressed`);
              }}
            />
          </div>
        )}

        {/* Chat Theme Picker */}
        <ChatThemePicker
          theme={chatTheme}
          onThemeChange={setChatTheme}
          isOpen={isThemePickerOpen}
          onClose={() => setIsThemePickerOpen(false)}
          anchorRef={themePickerAnchorRef}
          position="bottom"
        />

        {/* REACTION PICKER (Full Modal) */}
        {reactionPickerMsgId && (
          <ReactionPicker
            messageId={reactionPickerMsgId}
            message={mergedMessages.find(m => m.id === reactionPickerMsgId) || { reactions: [], senderId: 'other' }}
            onAddReaction={handleAddReaction}
            onRemoveReaction={handleRemoveReaction}
            onClose={handleCloseReactionPicker}
            anchorRef={reactionPickerRef}
          />
        )}
        {/* Bot payment sheet overlay. */}
        {payInvoiceOpen && pendingInvoiceMsgId && (
          <>
            {(() => {
              const invMsg = messages.find(m => m.id === pendingInvoiceMsgId);
              if (!invMsg?.invoice) return null;
              return (
                <BotPaymentSheet
                  isOpen={payInvoiceOpen}
                  onClose={() => {
                    setPayInvoiceOpen(false);
                    setPendingInvoiceMsgId(null);
                  }}
                  onPaymentComplete={(amount, currency) => {
                    setPayInvoiceOpen(false);
                    setPendingInvoiceMsgId(null);
                  }}
                  invoice={{
                    title: invMsg.invoice.title,
                    description: invMsg.invoice.description,
                    currency: invMsg.invoice.currency,
                    totalAmount: invMsg.invoice.totalAmount,
                    payload: invMsg.invoice.payload,
                    botName: invMsg.senderName ?? '',
                  }}
                />
              );
            })()}
          </>
        )}
      </div>
  );
};






















