import React, { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useWheelScroll } from '../lib/ui/useWheelScroll';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import {
  ArrowLeft,
  ChevronDown,
  Search,
  Clock,
} from 'lucide-react';
import { KATIE_SHARED_MEDIA, loadCreatedGroups, registerCreatedGroups, saveCreatedGroups } from '../data/mockMessengerData';
import { chatRepository } from '../lib/chats/chatRepository';
import { ChatMessage, VoiceNoteData, DocumentAttachment, PollData, StickerData, LocationData } from '../types/messenger';
import { translateText, getUserPreferredLanguage } from '../lib/translation/translate';
import type { BotCommand } from '../lib/bots/types';
import { BotSession } from '../lib/bots/session';
import { identityPrivateKeys } from '../lib/crypto/identity';
import { bufferToBase64 } from '../lib/crypto/aes';
import {
  loadBotGroupPeers,
  registerBotGroupPeer,
  syncBotGroupPeers,
  unregisterBotGroupPeer,
} from '../lib/bots/groupPeers';
import { DoodleBackground } from './DoodleBackground';
import { VoiceMemoInputHandle } from './VoiceMemoInput';
import { WallpaperSettingsModal } from './WallpaperSettingsModal';
import { ScheduleMessageModal } from './ScheduleMessageModal';
import { VideoCallOverlay } from './VideoCallOverlay';
import { SharedMediaSection } from './SharedMediaSection';
import { FileSelectionModal } from './FileSelectionModal';
import { PollCreateModal } from './PollCreateModal';
import { ChatMiniAppOverlay } from './chat/ChatMiniAppOverlay';
import { ChatReportBotModal } from './chat/ChatReportBotModal';
import { ChatBlockBotConfirmModal } from './chat/ChatBlockBotConfirmModal';
import { ChatIncomingCallDialog } from './chat/ChatIncomingCallDialog';
import { ChatForwardRecipientModal } from './chat/ChatForwardRecipientModal';
import { ChatThreadDialog } from './chat/ChatThreadDialog';
import { ChatMessageList } from './chat/ChatMessageList';
import { ChatComposer } from './chat/ChatComposer';
import type { ChatRenderItem, ScheduledMessageItem } from './chat/types';
import { ChatProtectionCard } from './chat/ChatProtectionCard';
import { ChatPinnedCarousel } from './chat/ChatPinnedCarousel';
import { ChatSearchNavigator } from './chat/ChatSearchNavigator';
import { ChatForwardToolbar } from './chat/ChatForwardToolbar';
import { ChatReplyBanner } from './chat/ChatReplyBanner';
import { ChatFeedbackToast } from './chat/ChatFeedbackToast';
import { ChatScheduledBanner } from './chat/ChatScheduledBanner';
import { ChatMoreMenu } from './chat/ChatMoreMenu';
import { ChatMediaLightbox } from './chat/ChatMediaLightbox';
import { ChatHeader } from './chat/ChatHeader';
import { parseDeletedChatMessageTombstone, parsePersistedChatMessage, serializeDeletedChatMessageTombstone } from './chat/messagePersistence';
import { cleanupExpiredChatMessage, recoverExpiredChatMessages } from './chat/expiredMessageCleanup';
import { TextSelectionMenu } from './chat/TextSelectionMenu';
import { GroupMembersPanel } from './chat/GroupMembersPanel';
import { useBotChatBridge } from './chat/useBotChatBridge';
import { useManagedTimeouts } from './chat/useManagedTimeouts';
import { useChatSearch } from './chat/useChatSearch';
import { QUICK_SEARCH_CHIPS, PREMIUM_THEMES, CHAT_THEME_KEY } from './chat/constants';
import {
  isNotificationsEnabled,
  setNotificationsEnabledForChannel,
} from '../lib/social/channelSubscriptions';
import { LocationPickerModal } from './LocationPickerModal';
import { ACCENT_COLORS, applyAccentColor } from '../lib/ui/appearance';
import { useAccount } from '../hooks/useAccount';
import {
  MEDIA_PREFERENCES_EVENT,
  loadMediaPreferences,
  resolveStickerSize,
  type MediaPreferences,
} from '../lib/ui/mediaPreferences';
import { secureWipeMessage } from '../lib/security/secureWipe';
import { getDraft, clearDraft } from '../lib/messaging/drafts';
import { dbInstance } from '../lib/storage/db';
import { EncryptedFileTransferPersistence } from '../lib/storage/encryptedFileTransferPersistence';
import { processPendingChatDeletionCleanups, withReceivedAttachmentCleanupIntent } from '../lib/storage/chatDeletionCleanup';
import { cleanupOrphanedAttachmentChunks, createAttachmentObjectUrlFromChunks, attachmentStorageKey, createReceivedAttachmentMessageId, createReceivedAttachmentObjectUrl, deleteReceivedAttachment, persistReceivedAttachmentChunks } from './chat/attachmentPersistence';

import {
  DEFAULT_WALLPAPER_ID,
  WALLPAPER_OPTIONS,
  WALLPAPER_STORAGE_KEY,
  WALLPAPER_INTENSITY_KEY,
  WallpaperId,
} from '../data/wallpapers';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';
import { usePremium } from '../hooks/usePremium';
import { P2PMediaCall, MediaCallMode, MediaCallStatus } from '../lib/p2p/mediaCall';
import { GroupCallManager, GroupCallStatus, GroupCallParticipant } from '../lib/p2p/groupCall';
import { P2PSignalingClient } from '../lib/p2p/signaling';
import { resolveSignalingUrl, resolveTurnServers } from '../lib/p2p/signalingConfig';
import { GroupVideoCallOverlay } from './GroupVideoCallOverlay';
import { loadPrivacyPrefs } from '../lib/network/privacyMode';
import { GroupChatManager, type GroupPayload } from '../lib/p2p/groupManager';
import { wrapGroupPayload } from '../lib/p2p/groupWire';
import { RoomDataChannel, isRoomChannelSupported } from '../lib/p2p/roomChannel';
import type { FileTransferMessage } from '../lib/p2p/fileTransfer';
import { getOrCreateGroupInvite, regenerateGroupInviteToken, buildGroupInviteLink } from '../lib/social/groupInvites';
import {
  getGroupMembership,
  loadJoinRequests,
  setGroupMembership,
  setJoinRequestStatus,
  upsertJoinRequest,
  type GroupJoinRequest,
  type GroupMembership,
} from '../lib/social/groupJoinRequests';
import {
  ensureGroupRoles,
  getMemberRole,
  isGroupAdmin,
  loadGroupRoles,
  mergeGroupRoles,
  removeMemberRole,
  setMemberRole,
  type GroupRoles,
} from '../lib/social/groupRoles';
import { FileTransferManager } from '../lib/p2p/fileTransfer';
import { ReceiptManager, type ReceiptSignal } from '../lib/p2p/receipts';
import { enqueueJoinPayload, JOIN_REQUESTS_CHANGED_EVENT } from '../lib/social/joinRequestRelay';
import { editMessage } from '../lib/messaging/messageLifecycle';
import { markChatRead } from '../lib/messaging/unread';
import { playSound, vibrate } from '../lib/notifications/sounds';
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



/** Wire format for everything that travels over the chat's DataChannel. */
type RoomEnvelope =
  | { v: 1; kind: 'group'; payload: GroupPayload }
  | { v: 1; kind: 'file'; message: FileTransferMessage };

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
  onScrollToThreadMessage,
}) => {
  const { scheduleTimeout, cancelScheduledTimeout } = useManagedTimeouts();

  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const searchChipTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 540, damping: 38, mass: 0.48 };
  const { encryptAndSendMessage, checkPeerKey, identity, isDemoPeer, p2pManager, setPeerFingerprint, dbAvailable, isInitialized } = useSecurity();
  const { canUse } = usePremium();
  const { account } = useAccount();
  const chatItem = chatRepository.listChats().find((item) => item.id === chatId);
  const isGroupChat = chatItem?.type === 'group';
  const groupMembersKey = (isGroupChat ? chatItem?.members ?? [] : []).join('|');
  const localFingerprint = identity?.fingerprint ?? 'nova_pk_local_group';

  const receivedFileUrlsRef = useRef<Set<string>>(new Set());
  // IDs stay tombstoned while a deletion is pending so an in-flight history
  // restore cannot reinsert a message the user has just removed.
  const deletedMessageIdsRef = useRef<Set<string>>(new Set());
  const activeChatIdRef = useRef(chatId);
  activeChatIdRef.current = chatId;
  const isChatMountedRef = useRef(true);
  const resumedFileManagersRef = useRef<WeakSet<FileTransferManager>>(new WeakSet());
  useEffect(() => {
    isChatMountedRef.current = true;
    return () => { isChatMountedRef.current = false; };
  }, []);
  useEffect(() => () => {
    receivedFileUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    receivedFileUrlsRef.current.clear();
  }, [chatId]);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return chatRepository.getMessages(chatId).map((msg, idx) => {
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
  });
  const [botTyping, setBotTyping] = useState(false);

  useBotChatBridge({ chatId, botId, getBotSession, setMessages, setBotTyping });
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
  const pinnedToastTimerRef = useRef<number | null>(null);
  const joinRequestSentRef = useRef<string | null>(null);
  const triggerPinnedToast = useCallback((text: string) => {
    setPinnedToast(text);
    if (pinnedToastTimerRef.current) cancelScheduledTimeout(pinnedToastTimerRef.current);
    pinnedToastTimerRef.current = scheduleTimeout(() => {
      pinnedToastTimerRef.current = null;
      setPinnedToast(null);
    }, 2200);
  }, [cancelScheduledTimeout, scheduleTimeout]);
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
  const [isDemo, setIsDemo] = useState<boolean | null>(() => {
    if (!identity || chatItem?.type !== 'direct') return null;
    return isDemoPeer(chatId);
  });
  const [loadedMessagesChatId, setLoadedMessagesChatId] = useState(chatId);

  /** Mini App currently opened from a `web_app` button (Phase B7). */
  const [openMiniApp, setOpenMiniApp] = useState<{ botId: string; webAppUrl: string; secret: string } | null>(null);

  /** Open a bot's Mini App from an inline `web_app` button. */
  const handleOpenWebApp = useCallback(async (bId: string, webAppUrl: string) => {
    if (!getBotSession) return;
    const secret = await getBotSession().getWebAppSecret(bId);
    if (!secret) return;
    setOpenMiniApp({ botId: bId, webAppUrl, secret });
  }, [getBotSession]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const appendSystemMessage = (text: string) => {
    const message = {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderId: 'other' as const,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      system: true,
    };
    setMessages((prev) => [...prev, message]);
    chatRepository.appendMessages(chatId, [message]);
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
              const delivered = p2pManager ? await p2pManager.sendMessage(peer, wire, {
                requireDeliveryAck: false,
                resolveWhenQueued: true,
              }) : false;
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



  // File payloads must use the authenticated, encrypted P2P transport.
  // Never loop a failed send back into this device: that can look like a
  // successful delivery even though the recipient never received the file.
  const fileTransferManager = useMemo(() => {
    const manager: FileTransferManager = new FileTransferManager({
      persistence: new EncryptedFileTransferPersistence(chatId),
      sendToPeer: async (peerFingerprint, message) => {
        if (!p2pManager) {
          throw new Error('P2P transport is unavailable; file was not sent');
        }
        // sendMessage durably queues payloads when another flush is in flight;
        // the receiver's file_ack/file_complete messages confirm actual receipt.
        await p2pManager.sendMessage(peerFingerprint, JSON.stringify(message), { requireDeliveryAck: false });
      },
      onProgress: (progress) => {
        if (!isChatMountedRef.current || activeChatIdRef.current !== chatId) return;
        setFileTransfer({
          id: progress.transferId,
          fileName: progress.fileName,
          bytes: progress.bytesTransferred,
          total: progress.totalBytes,
          direction: manager.getOutgoing(progress.transferId) ? 'send' : 'receive',
        });
      },
      onCompleteChunks: async (result) => {
        if (completedTransfersRef.current.has(result.transferId)) return;
        // Reserve the ID while durable writes and URL creation are in progress.
        completedTransfersRef.current.add(result.transferId);
        let storageKey: string | null = null;
        let messageSaved = false;
        let receivedMessageId: string | null = null;
        let receivedMessage: ChatMessage | null = null;
        let objectUrl: string | null = null;
        const ensureNotAborted = () => {
          if (result.signal.aborted) throw new Error('Received file finalization was cancelled');
        };
        try {
          ensureNotAborted();
          if (!dbInstance.isReady()) throw new Error('Secure storage is locked; received file was not acknowledged');
          const mimeType = result.mimeType || 'application/octet-stream';
          const expectedStorageKey = attachmentStorageKey(result.transferId, chatId);
          await withReceivedAttachmentCleanupIntent(chatId, expectedStorageKey, async () => {
            storageKey = await persistReceivedAttachmentChunks(
              result.transferId,
              result.fileName,
              mimeType,
              result.chunks,
              result.size,
              dbInstance,
              chatId,
            );
            ensureNotAborted();
            const extension = result.fileName.split('.').pop()?.toLowerCase();
            const documentType: DocumentAttachment['type'] =
              extension === 'pdf' ? 'pdf'
              : extension === 'doc' || extension === 'docx' ? 'doc'
              : extension === 'xls' || extension === 'xlsx' ? 'sheet'
              : extension === 'zip' || extension === 'rar' ? 'zip'
              : 'other';
            receivedMessageId = await createReceivedAttachmentMessageId(chatId, result.transferId);
            receivedMessage = {
              id: receivedMessageId,
              senderId: 'other',
              document: {
                name: result.fileName,
                size: `${(result.size / (1024 * 1024)).toFixed(1)} MB`,
                type: documentType,
                storageKey: expectedStorageKey,
              },
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isRead: false,
              createdAt: Date.now(),
            };
            await dbInstance.saveEncryptedMessage(
              chatId,
              receivedMessage.id,
              JSON.stringify({ kind: 'chat-message-v1', message: receivedMessage }),
            );
            messageSaved = true;
            ensureNotAborted();
          });
          // A manager from the previous chat can finish after navigation.
          // Persist into its captured chat, but never attach its Blob URL to the
          // newly active chat's UI or toast stream.
          if (isChatMountedRef.current && activeChatIdRef.current === chatId && receivedMessage) {
            objectUrl = createAttachmentObjectUrlFromChunks(result.chunks, mimeType);
            receivedFileUrlsRef.current.add(objectUrl);
            receivedMessage.document!.url = objectUrl;
            setMessages((current) => current.some((message) => message.id === receivedMessage!.id)
              ? current
              : [...current, receivedMessage!]);
            setFileTransfer((current) =>
              current?.id === result.transferId ? null : current,
            );
            triggerPinnedToast(`${t('chat.fileVerified')} · ${result.fileName}`);
          }
        } catch (error) {
          completedTransfersRef.current.delete(result.transferId);
          if (objectUrl) {
            receivedFileUrlsRef.current.delete(objectUrl);
            URL.revokeObjectURL(objectUrl);
          }
          let messageRemoved = !messageSaved;
          if (messageSaved) {
            try {
              if (!receivedMessageId) throw new Error('Received message ID was not created');
              await dbInstance.deleteEncryptedMessage(receivedMessageId);
              messageRemoved = true;
            } catch {
              // Keep the attachment if its durable message could not be removed.
              // A dangling message is safer with readable bytes than a missing file.
            }
          }
          if (storageKey && messageRemoved) {
            try {
              await deleteReceivedAttachment(storageKey);
            } catch (cleanupError) {
              // The pre-committed cleanup intent remains durable and will be
              // retried after the vault unlocks or the app restarts.
              console.warn('Received attachment cleanup remains queued:', cleanupError);
            }
          }
          void processPendingChatDeletionCleanups().catch((cleanupError: unknown) => {
            console.warn('Received attachment cleanup remains queued:', cleanupError);
          });
          throw error;
        }

        // Keep a bounded deduplication window instead of retaining every
        // completed transfer ID for the lifetime of the chat screen.
        if (completedTransfersRef.current.size > 256) {
          const oldest = completedTransfersRef.current.values().next().value;
          if (oldest) completedTransfersRef.current.delete(oldest);
        }
      },
      onError: (error, transferId) => {
        if (!isChatMountedRef.current || activeChatIdRef.current !== chatId) return;
        setFileTransfer((current) =>
          !transferId || current?.id === transferId ? null : current,
        );
        triggerPinnedToast(`${t('chat.fileTransferFailed')}: ${error.message}`);
      },
    });
    return manager;
  }, [chatId, p2pManager, t]);
  fileManagerRef.current = fileTransferManager;
  useEffect(() => {
    const handleDirectChatDeleting = (event: Event) => {
      const detail = (event as CustomEvent<{
        fingerprint: string;
        prepare: Promise<void>[];
      }>).detail;
      if (detail?.fingerprint !== chatId || !Array.isArray(detail.prepare)) return;
      detail.prepare.push(fileTransferManager.stopAndDrain());
    };
    const handleDirectChatDeleteFailed = (event: Event) => {
      const detail = (event as CustomEvent<{ fingerprint: string }>).detail;
      if (detail?.fingerprint !== chatId) return;
      void fileTransferManager.resumeAfterFailedDeletion().catch((error: unknown) => {
        console.warn('Unable to resume transfers after cancelled chat deletion:', error);
      });
    };
    window.addEventListener('nova:direct-chat-deleting', handleDirectChatDeleting);
    window.addEventListener('nova:direct-chat-delete-failed', handleDirectChatDeleteFailed);
    return () => {
      window.removeEventListener('nova:direct-chat-deleting', handleDirectChatDeleting);
      window.removeEventListener('nova:direct-chat-delete-failed', handleDirectChatDeleteFailed);
    };
  }, [chatId, fileTransferManager]);

  useEffect(() => {
    // React StrictMode may replay effects for the same mounted manager.
    // Resume once per instance; closing the view must not interrupt durable
    // attachment persistence, only its UI callbacks are detached above.
    if (resumedFileManagersRef.current.has(fileTransferManager)) return;
    resumedFileManagersRef.current.add(fileTransferManager);
    void fileTransferManager.resumeAllTransfers().catch((error) => {
      if (isChatMountedRef.current && activeChatIdRef.current === chatId) {
        triggerPinnedToast(t('chat.fileTransferFailed') + ': ' + (error instanceof Error ? error.message : String(error)));
      }
    });
  }, [fileTransferManager, chatId, t]);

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
    const item = chatRepository.listChats().find((chat) => chat.id === chatId);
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
    const item = chatRepository.listChats().find((chat) => chat.id === chatId);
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
            await p2pManager.sendMessage(peerFingerprint, JSON.stringify(signal), { requireDeliveryAck: false });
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
    chatRepository.getProfile(chatId) ||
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
        : {
            name: chatItem?.name ?? t('chat.newConversation'),
            avatar: chatItem?.avatar ?? '',
            status: t('common.offline'),
            phone: '—',
            nickname: '',
            mediaCount: 0,
            filesCount: 0,
            linksCount: 0,
            voiceCount: 0,
            mediaItems: [],
          });
  const isProfileOnline = /^online$/i.test((profile.status ?? '').trim());

  useEffect(() => {
    let active = true;
    registerCreatedGroups();
    setPeerKeyChanges([]);
    setLocalPeerFingerprint(null);
    setMessages(chatRepository.getMessages(chatId).map((msg, idx) => {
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

    // Restore only versioned chat-view records. Older encrypted ratchet
    // payloads remain untouched and are not mistaken for UI messages.
    if (isInitialized && dbAvailable && dbInstance.isReady()) {
      // Retry durable chat/attachment cleanup jobs after every vault unlock.
      void processPendingChatDeletionCleanups().catch((error: unknown) => {
        console.warn('Pending chat deletion cleanup remains queued:', error);
      });
      void recoverExpiredChatMessages({
        isReady: () => dbInstance.isReady(),
        getExpiredEncryptedMessages: () => dbInstance.getExpiredEncryptedMessages(),
        saveEncryptedMessage: (targetChatId, messageId, payload, cleanupPending) =>
          dbInstance.saveEncryptedMessage(targetChatId, messageId, payload, undefined, cleanupPending),
        deleteAttachment: (storageKey) => deleteReceivedAttachment(storageKey),
        deleteEncryptedMessage: (messageId) => dbInstance.deleteEncryptedMessage(messageId),
      }).catch((error: unknown) => {
        console.warn('Global expired-message recovery failed:', error);
      }).then(async () => {
        // Sweep abandoned staging namespaces only after expired-message
        // recovery has committed its tombstones and removed attachment refs.
        await cleanupOrphanedAttachmentChunks().catch((error: unknown) => {
          console.warn('Orphan attachment cleanup deferred:', error);
        });
        return dbInstance.getEncryptedMessages(chatId);
      }).then(async (records) => {
        // Deletion tombstones survive process death. Retry attachment cleanup
        // before removing each marker; a failed cleanup leaves the marker in
        // place so the deleted message can never reappear on a later launch.
        const tombstones = records
          .map(parseDeletedChatMessageTombstone)
          .filter((tombstone): tombstone is { id: string; storageKey?: string } => tombstone !== null);
        await Promise.all(tombstones.map(async (tombstone) => {
          try {
            if (tombstone.storageKey) await deleteReceivedAttachment(tombstone.storageKey);
            await dbInstance.deleteEncryptedMessage(tombstone.id);
          } catch (error) {
            console.warn('Deleted message cleanup retry failed:', error);
          }
        }));
        const parsedRecords = records
          .map(parsePersistedChatMessage)
          .filter((message): message is ChatMessage => message !== null);
        const expiredMessages = parsedRecords.filter(
          (message) => message.expiresAt !== undefined && message.expiresAt <= Date.now(),
        );
        await Promise.all(expiredMessages.map(async (message) => {
          try {
            await cleanupExpiredChatMessage(chatId, message, {
              isReady: () => dbInstance.isReady(),
              saveEncryptedMessage: (targetChatId, messageId, payload, cleanupPending) =>
                dbInstance.saveEncryptedMessage(targetChatId, messageId, payload, undefined, cleanupPending),
              deleteAttachment: (storageKey) => deleteReceivedAttachment(storageKey),
              deleteEncryptedMessage: (messageId) => dbInstance.deleteEncryptedMessage(messageId),
            });
          } catch (error) {
            console.warn('Expired message cleanup retry failed:', error);
          }
        }));
        if (!active) return;
        const expiredIds = new Set(expiredMessages.map((message) => message.id));
        const cleanupIds = new Set([
          ...tombstones.map((tombstone) => tombstone.id),
          ...expiredIds,
        ]);
        if (cleanupIds.size > 0) {
          chatRepository.setMessages(
          chatId,
            chatRepository.getMessages(chatId).filter((message) => !cleanupIds.has(message.id)),
          );
          setMessages((current) => current.filter((message) => {
            if (!cleanupIds.has(message.id)) return true;
            const url = message.document?.url;
            if (url?.startsWith('blob:')) {
              receivedFileUrlsRef.current.delete(url);
              URL.revokeObjectURL(url);
            }
            return false;
          }));
        }
        const parsed = parsedRecords.filter((message) => !expiredIds.has(message.id));
        if (parsed.length === 0) return;
        const restored = await Promise.all(parsed.map(async (message) => {
          const storageKey = message.document?.storageKey;
          if (!storageKey) {
            if (!message.document?.url) return message;
            return { ...message, document: { ...message.document, url: undefined } };
          }
          try {
            const attachment = await createReceivedAttachmentObjectUrl(storageKey);
            if (!attachment) {
              return { ...message, document: { ...message.document!, url: undefined } };
            }
            if (!active) {
              URL.revokeObjectURL(attachment.url);
              return message;
            }
            receivedFileUrlsRef.current.add(attachment.url);
            return { ...message, document: { ...message.document!, name: attachment.name, url: attachment.url } };
          } catch (error) {
            console.warn('Encrypted attachment restore failed:', error);
            return { ...message, document: { ...message.document!, url: undefined } };
          }
        }));
        if (!active) {
          restored.forEach((message) => {
            const url = message.document?.url;
            if (url?.startsWith('blob:')) {
              receivedFileUrlsRef.current.delete(url);
              URL.revokeObjectURL(url);
            }
          });
          return;
        }
        setMessages((current) => {
          if (!active || activeChatIdRef.current !== chatId) {
            restored.forEach((message) => {
              const url = message.document?.url;
              if (url?.startsWith('blob:')) {
                receivedFileUrlsRef.current.delete(url);
                URL.revokeObjectURL(url);
              }
            });
            return current;
          }
          const merged = new Map<string, ChatMessage>();
          for (const message of current) {
            if (expiredIds.has(message.id)) {
              const url = message.document?.url;
              if (url?.startsWith('blob:')) {
                receivedFileUrlsRef.current.delete(url);
                URL.revokeObjectURL(url);
              }
              continue;
            }
            merged.set(message.id, message);
          }
          chatRepository.setMessages(
          chatId,
            chatRepository.getMessages(chatId).filter((message) => !expiredIds.has(message.id)),
          );
          for (const message of restored) {
            if (deletedMessageIdsRef.current.has(message.id)) {
              const url = message.document?.url;
              if (url?.startsWith('blob:')) {
                receivedFileUrlsRef.current.delete(url);
                URL.revokeObjectURL(url);
              }
              continue;
            }
            merged.set(message.id, { ...merged.get(message.id), ...message });
          }
          return Array.from(merged.values()).sort(
            (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0),
          );
        });
      }).catch((error: unknown) => {
        console.warn('Chat history restore failed:', error);
      });
    }

    return () => { active = false; };
  }, [chatId, dbAvailable, isInitialized]);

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
          chatRepository.getMessages(chatId).map((message) => message.id),
        );
        const missingMessages = securityMessages.filter((message) => !existingIds.has(message.id));
        if (missingMessages.length === 0) return;

        chatRepository.appendMessages(chatId, missingMessages);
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

    const onMessage = (event: CustomEvent<{
      chatId: string;
      fromFingerprint: string;
      message: ChatMessage;
    }>) => {
      if (event.detail.chatId !== chatId) return;
      const { message } = event.detail;
      const text = message.text ?? '';
      playSound('incoming');
      vibrate();
      setMessages((prev) => prev.some((item) => item.id === message.id)
        ? prev
        : [...prev, message]);
      // Durability and repository caching are owned by App's transport-boundary
      // receiver. This mounted screen only renders and forwards bot events.
      // Доставить ботам, если это чат с ботом.
      if (botId && getBotSession) {
        void getBotSession().deliverMessage(botId, {
          type: 'message',
          payload: {
            messageId: message.id,
            chat: { id: chatId, kind: 'direct' },
            text,
            isCommand: text.startsWith('/'),
            command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
            mentionsBot: false,
            from: 'other',
            timestamp: message.createdAt ?? Date.now(),
          },
        });
      }
    };

    const onReceipt = (event: CustomEvent<{ peerFingerprint: string; signal: ReceiptSignal }>) => {
      // The peer fingerprint comes from the authenticated ratchet envelope,
      // not from the sender-controlled receipt payload.
      receiptManager.handleIncoming(event.detail.signal, event.detail.peerFingerprint, chatId);
    };

    const onFile = (event: CustomEvent<{ peerFingerprint: string; message: FileTransferMessage }>) => {
      void fileManagerRef.current?.handleIncoming(event.detail.peerFingerprint, event.detail.message);
    };

    window.addEventListener('nova:p2p:message', onMessage as EventListener);
    window.addEventListener('nova:p2p:receipt', onReceipt as EventListener);
    window.addEventListener('nova:p2p:file', onFile as EventListener);

    // Handle scroll to thread message from sidebar
    const onScrollToThread = (event: CustomEvent<{ msgId: string }>) => {
      const msgId = event.detail.msgId;
      const el = document.getElementById(`msg-${msgId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgId(msgId);
        scheduleTimeout(() => setHighlightedMsgId((curr) => (curr === msgId ? null : curr)), 2200);
      }
    };
    window.addEventListener('nova:scrollToThreadMessage', onScrollToThread as EventListener);

    return () => {
      window.removeEventListener('nova:p2p:message', onMessage as EventListener);
      window.removeEventListener('nova:p2p:receipt', onReceipt as EventListener);
      window.removeEventListener('nova:p2p:file', onFile as EventListener);
      window.removeEventListener('nova:scrollToThreadMessage', onScrollToThread as EventListener);
    };
  }, [chatId, chatItem?.type, identity, botId, getBotSession, receiptManager]);

  useEffect(() => {
    if (loadedMessagesChatId !== chatId) return;
    const unreadIds = messages
      .filter((message) => message.senderId === 'other' && !message.isRead)
      .map((message) => message.id);
    if (unreadIds.length === 0) return;

    markChatRead(chatId);
    const unreadIdSet = new Set(unreadIds);
    setMessages((current) =>
      current.map((message) =>
        unreadIdSet.has(message.id) ? { ...message, isRead: true } : message,
      ),
    );
  }, [chatId, loadedMessagesChatId, messages]);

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
        // Capture attachment handles before secureWipeMessage clears the
        // nested document object; otherwise expiry silently leaks the blob URL
        // and encrypted attachment record.
        const attachmentStorageKey = message.document?.storageKey;
        const attachmentObjectUrl = message.document?.url;
        // secureWipeMessage clears the nested document, so retain only the
        // cleanup metadata needed by the durable tombstone operation.
        const cleanupMessage = {
          ...message,
          document: message.document
            ? { ...message.document, storageKey: attachmentStorageKey }
            : undefined,
        };
        secureWipeMessage(message);
        if (attachmentObjectUrl?.startsWith('blob:')) {
          receivedFileUrlsRef.current.delete(attachmentObjectUrl);
          URL.revokeObjectURL(attachmentObjectUrl);
        }
        void (async () => {
          try {
            await cleanupExpiredChatMessage(chatId, cleanupMessage, {
              isReady: () => dbInstance.isReady(),
              saveEncryptedMessage: (targetChatId, messageId, payload, cleanupPending) =>
                dbInstance.saveEncryptedMessage(targetChatId, messageId, payload, undefined, cleanupPending),
              deleteAttachment: (storageKey) => deleteReceivedAttachment(storageKey),
              deleteEncryptedMessage: (messageId) => dbInstance.deleteEncryptedMessage(messageId),
            });
          } catch (error) {
            console.error('Expired message storage cleanup failed:', error);
            if (active) {
              triggerPinnedToast(
                `Expired message cleanup is deferred: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              );
            }
          }
        })();
      });
      chatRepository.setMessages(
      chatId,
        chatRepository.getMessages(chatId).filter((message) => !expiredIds.has(message.id)),
      );
      setMessages((current) => current.filter((message) => !expiredIds.has(message.id)));
    }, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [chatId, triggerPinnedToast]);

  const [inputText, setInputText] = useState(() => getDraft(chatId));

  useEffect(() => {
    setInputText(getDraft(chatId));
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
  const [formatState, _setFormatState] = useState<{ bold: boolean; italic: boolean; code: boolean; strike: boolean }>({
    bold: false,
    italic: false,
    code: false,
    strike: false,
  });
  const [isTyping, setIsTyping] = useState(false);
  const [typingActivity, setTypingActivity] = useState<'typing' | 'recording'>('typing');
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null);
  const [pickerPosition, setPickerPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const pickerTriggerRef = useRef<HTMLButtonElement | null>(null);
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
  // Recalculate on both layout- and visual-viewport changes (notably Android IME
  // open/close), because the WebView viewport can change after the long press.
  useLayoutEffect(() => {
    if (!activeReactionMsgId) {
      setPickerPosition(null);
      longPressPosRef.current = null;
      return;
    }

    const updatePickerPosition = () => {
      const viewportWidth = window.innerWidth;
      const pickerWidth = Math.min(304, viewportWidth - 16);
      const viewportHeight = window.innerHeight;
      const pickerHeight = Math.min(370, viewportHeight * 0.7);

      // Use long press position if available, otherwise fall back to trigger ref.
      let left: number;
      let top: number | undefined;
      let bottom: number | undefined;

      if (longPressPosRef.current) {
        // Center picker horizontally on the long press position.
        left = longPressPosRef.current.x - pickerWidth / 2;
        left = Math.min(Math.max(left, 8), viewportWidth - pickerWidth - 8);

        // Keep the expanded reaction grid inside the current viewport.
        const openUpwards = longPressPosRef.current.y + pickerHeight > viewportHeight - 8;
        if (openUpwards) {
          bottom = viewportHeight - longPressPosRef.current.y + 6;
        } else {
          top = longPressPosRef.current.y + 6;
        }
      } else if (pickerTriggerRef.current) {
        const rect = pickerTriggerRef.current.getBoundingClientRect();
        left = rect.left + rect.width / 2 - pickerWidth / 2;
        left = Math.min(Math.max(left, 8), viewportWidth - pickerWidth - 8);

        const openUpwards = rect.bottom + pickerHeight > viewportHeight - 8;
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
    };

    updatePickerPosition();
    window.addEventListener('resize', updatePickerPosition);
    window.visualViewport?.addEventListener('resize', updatePickerPosition);

    return () => {
      window.removeEventListener('resize', updatePickerPosition);
      window.visualViewport?.removeEventListener('resize', updatePickerPosition);
    };
  }, [activeReactionMsgId]);

  // Premium chat theme (persisted). 'default' keeps the existing design exactly as-is.
  const [chatTheme, setChatTheme] = useState<'default' | 'sapphire' | 'amethyst' | 'emerald'>(() => {
    try {
      const saved = localStorage.getItem(CHAT_THEME_KEY) as
        | 'default' | 'sapphire' | 'amethyst' | 'emerald'
        | undefined;
      return saved && Object.prototype.hasOwnProperty.call(PREMIUM_THEMES, saved) ? saved : 'default';
    } catch {
      return 'default';
    }
  });

  const theme = PREMIUM_THEMES[chatTheme];

  // Sync chat colour theme to global accent CSS variable (menu icons, highlights, etc.)
  useEffect(() => {
    applyAccentColor(ACCENT_COLORS[chatTheme]);
  }, [chatTheme]);

  const {
    isSearchOpen,
    setIsSearchOpen,
    searchQuery,
    setSearchQuery,
    activeMatchIndex,
    setActiveMatchIndex,
    searchFilterMode,
    setSearchFilterMode,
    matchingMessages,
    matchingMessageIds,
    closeSearch: handleCloseSearch,
  } = useChatSearch(messages);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Wallpaper theme state persisting to localStorage
  const [wallpaperId, setWallpaperId] = useState<WallpaperId>(() => {
    try {
      const saved = localStorage.getItem(WALLPAPER_STORAGE_KEY) as WallpaperId;
      if (saved && WALLPAPER_OPTIONS.some((o) => o.id === saved)) {
        return saved;
      }
    } catch {
      void 0;
    }
    return DEFAULT_WALLPAPER_ID;
  });
  const [wallpaperIntensity, setWallpaperIntensity] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(WALLPAPER_INTENSITY_KEY);
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 20 && val <= 100) return val;
      }
    } catch {
      void 0;
    }
    return 70;
  });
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
  const [_toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const [chatNotificationsEnabled, setChatNotificationsEnabled] = useState<boolean>(() =>
    isNotificationsEnabled(chatId),
  );

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimer.current !== null) {
      cancelScheduledTimeout(toastTimer.current);
    }
    toastTimer.current = scheduleTimeout(() => setToastMessage(null), 2200);
  };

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
  const mediaTouchStartRef = useRef<{ x: number; y: number; distance: number; scale: number } | null>(null);
  const [isVideoCallOpen, setIsVideoCallOpen] = useState(false);
  const [isVideoCallMinimized, setIsVideoCallMinimized] = useState(false);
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
  const [isGroupCallMinimized, setIsGroupCallMinimized] = useState(false);
  const [groupCallManager, setGroupCallManager] = useState<GroupCallManager | null>(null);
  const [groupCallStatus, setGroupCallStatus] = useState<GroupCallStatus>('idle');
  const groupCallManagerRef = useRef<GroupCallManager | null>(null);

  // Pinned Messages Carousel State
  const [isPinnedCarouselOpen, setIsPinnedCarouselOpen] = useState(false);
  const [isProtectionOpen, setIsProtectionOpen] = useState(false);
  const protectionDialogRef = useFocusTrap<HTMLDivElement>(isProtectionOpen, () => setIsProtectionOpen(false));
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const messagesListWrapperRef = useRef<HTMLDivElement | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [currentPinIndex, setCurrentPinIndex] = useState(0);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<{ message: ChatMessage; index: number } | null>(null);
  const undoDeleteTimer = useRef<number | null>(null);
  const [activeHeaderTab, setActiveHeaderTab] = useState<'chat' | 'gallery'>('chat');
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [disappearAfter, setDisappearAfter] = useState(0);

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
    files?: File[];
    file?: File;
  } | null>(null);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);

  // Forward / Multi-select state
  const [isForwardSelecting, setIsForwardSelecting] = useState(false);
  const [forwardSelectedIds, setForwardSelectedIds] = useState<Set<string>>(new Set());
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);

  // Message deletion animation: the id of the bubble currently collapsing.
  const [deletingMsgId, setDeletingMsgId] = useState<string | null>(null);

  // Scheduled Messages State
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessageItem[]>([]);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const sendLongPressTimerRef = useRef<number | null>(null);
  const sendPointerIdRef = useRef<number | null>(null);
  const isSendPointerPressedRef = useRef(false);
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

  // Text selection state for message bubbles
  const [textSelection, setTextSelection] = useState<{
    messageId: string;
    text: string;
    position: { x: number; y: number };
  } | null>(null);

  // Swipe-to-reply gesture states
  const [swipingMsgId, setSwipingMsgId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<number>(0);
  const swipeTriggeredRef = useRef(false);
  const swipeOffsetRef = useRef(0);
  const swipingMsgIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef(false);
  const mainInputRef = useRef<HTMLTextAreaElement>(null);

  // Recalculate the composer after every controlled value change, including
  // programmatic clears after send/schedule and draft restoration on chat switch.
  // Without this, a long draft leaves the textarea stuck at its expanded height.
  useLayoutEffect(() => {
    const textarea = mainInputRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    const contentHeight = textarea.scrollHeight;
    textarea.style.height = `${Math.min(contentHeight, 144)}px`;
    textarea.style.overflowY = contentHeight > 144 ? 'auto' : 'hidden';
  }, [inputText, chatId]);

const longPressTimerRef = useRef<number | null>(null);
  const isLongPressFiredRef = useRef(false);
  const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const quickSearchChipsRef = useWheelScroll();
  const attachmentMenuRef = useWheelScroll();
  const emojiBarRef = useWheelScroll();


  const pinnedMessages = messages.filter((m) => m.isPinned);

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
    () => messages.map((m) => m.id).join('|'),
    [messages],
  );
  const lastScrollSignatureRef = useRef<string | null>(null);
  useEffect(() => {
    if (lastScrollSignatureRef.current === messageListSignature) return;
    lastScrollSignatureRef.current = messageListSignature;
    scrollToBottom();
  }, [messageListSignature, isTyping, recordedVoiceNote]);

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
    if (!isSearchOpen) return;
    const timer = scheduleTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
    return () => cancelScheduledTimeout(timer);
  }, [isSearchOpen, scheduleTimeout, cancelScheduledTimeout]);

  // Keep currentPinIndex within bounds when pinnedMessages changes
  useEffect(() => {
    if (currentPinIndex >= pinnedMessages.length && pinnedMessages.length > 0) {
      setCurrentPinIndex(pinnedMessages.length - 1);
    }
  }, [pinnedMessages.length, currentPinIndex]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) cancelScheduledTimeout(longPressTimerRef.current);
      if (sendLongPressTimerRef.current) cancelScheduledTimeout(sendLongPressTimerRef.current);
    };
  }, [cancelScheduledTimeout]);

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
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        setMediaLightbox((current) => {
          if (!current || current.urls.length < 2) return current;
          const offset = event.key === 'ArrowLeft' ? -1 : 1;
          return { ...current, index: (current.index + offset + current.urls.length) % current.urls.length };
        });
        setMediaScale(1);
        setMediaPosition({ x: 0, y: 0 });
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

  // Groups consecutive messages from the same sender into visual blocks and
  // inserts day separators ("Today", "Yesterday", DD.MM.YYYY). In search
  // mode grouping is disabled so every match keeps its full context.
  // First message the contact sent that hasn't been read yet. Everything from
  // that point on (inclusive) is "new" for this session and gets an unread
  // divider so the user can see where they left off.
  const firstUnreadId = useMemo(() => {
    const unread = messages.find((m) => m.senderId === 'other' && !m.isRead);
    return unread ? unread.id : null;
  }, [messages]);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.senderId === 'other' && !m.isRead).length,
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
        items.push({ type: 'date', label: formatDateSeparator(ts) });
        prevDateKey = dateKey;
      }

      if (firstUnreadId && !unreadDividerShown && msg.id === firstUnreadId) {
        items.push({ type: 'unread', label: t('common.unread') });
        unreadDividerShown = true;
      }

      const groupStart = prevSender !== msg.senderId;
      items.push({ type: 'message', msg, groupStart });
      prevSender = msg.senderId;
    }

    return items;
  }, [displayedMessages, t, firstUnreadId]);

  const scrollToMessage = (msgId: string) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(msgId);
      scheduleTimeout(() => {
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
    scheduleTimeout(() => {
      const match = messages.find((m) => {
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
    scheduleTimeout(() => {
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

  // Wallpaper Handlers
  const handleSelectWallpaper = (id: WallpaperId) => {
    setWallpaperId(id);
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, id);
    } catch {
      void 0;
    }
    const item = WALLPAPER_OPTIONS.find((o) => o.id === id);
    triggerPinnedToast(`Wallpaper: ${item?.name || id}`);
  };

  const handleIntensityChange = (intensity: number) => {
    setWallpaperIntensity(intensity);
    try {
      localStorage.setItem(WALLPAPER_INTENSITY_KEY, intensity.toString());
    } catch {
      void 0;
    }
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
      cancelScheduledTimeout(callInviteTimerRef.current);
      callInviteTimerRef.current = null;
    }
  }, [cancelScheduledTimeout]);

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

    callInviteTimerRef.current = scheduleTimeout(() => {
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

    const privacyPrefs = loadPrivacyPrefs();
    const turnServers = privacyPrefs.turnServers.length > 0
      ? privacyPrefs.turnServers
      : resolveTurnServers();
    if (privacyPrefs.webrtcRelayOnly && turnServers.length === 0) {
      triggerPinnedToast('TURN is required for relay-only calls; configure it in Settings → Privacy');
      return;
    }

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
      mode,
      signalingUrl: resolveSignalingUrl(),
      signaling: callSignalingRef.current ?? undefined,
      icePolicy: privacyPrefs.webrtcRelayOnly ? 'relay-only' : 'direct',
      iceServers: turnServers,
      onStatusChange: (status) => setGroupCallStatus(status),
      onParticipantsChange: () => {}, // State updates via manager ref
      onLocalStream: (stream) => setLocalCallStream(stream),
      onLocalScreenStream: (stream) => {}, // handled by manager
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
    setIsGroupCallMinimized(false);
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

  const handleDeclineIncomingCall = () => {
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
    setIsGroupCallMinimized(false);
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
        cancelScheduledTimeout(callInviteTimerRef.current);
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
      scheduleTimeout(() => setHighlightedMsgId(null), 2400);
    }
  };

  // Send Button Long Press for Send Options
  const clearSendPointerGesture = () => {
    if (sendLongPressTimerRef.current) {
      cancelScheduledTimeout(sendLongPressTimerRef.current);
      sendLongPressTimerRef.current = null;
    }
    isSendPointerPressedRef.current = false;
    sendPointerIdRef.current = null;
  };

  const handleSendPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || e.isPrimary === false) return;
    clearSendPointerGesture();
    const anchor = e.currentTarget as HTMLElement;
    sendPointerIdRef.current = e.pointerId;
    isSendPointerPressedRef.current = true;
    isSendLongPressTriggeredRef.current = false;
    sendLongPressTimerRef.current = scheduleTimeout(() => {
      if (!isSendPointerPressedRef.current) return;
      isSendLongPressTriggeredRef.current = true;
      sendOptionsAnchorRef.current = anchor;
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(50);
      }
      setIsSendOptionsOpen(true);
    }, 450);
  };

  const handleSendPointerUp = (e: React.PointerEvent) => {
    if (
      e.button !== 0 ||
      !isSendPointerPressedRef.current ||
      sendPointerIdRef.current !== e.pointerId
    ) return;
    const wasLongPress = isSendLongPressTriggeredRef.current;
    clearSendPointerGesture();
    if (!wasLongPress) handleSendMessage();
  };

  const handleSendPointerCancel = () => {
    clearSendPointerGesture();
    isSendLongPressTriggeredRef.current = false;
  };

  const handleScheduleMessage = (targetDate: Date, formattedTime: string) => {
    const text = inputText.trim();
    if (!text && !recordedVoiceNote) return;

    const newItem: ScheduledMessageItem = {
      id: 'sched-' + Date.now(),
      text: text || undefined,
      voiceNote: recordedVoiceNote || undefined,
      targetTimestamp: targetDate.getTime(),
      formattedTime,
    };

    setScheduledMessages((prev) => [...prev, newItem]);
    setInputText('');
    setRecordedVoiceNote(null);
    triggerPinnedToast(`Message scheduled (${formattedTime})`);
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

    setMessages((prev) => [...prev, newMessage]);
    setRecordedVoiceNote(null);
    setReplyingTo(null);

    chatRepository.appendMessages(chatId, [newMessage]);
  };

  const handleCycleChatTheme = () => {
    if (!canUse('chat_themes')) {
      if (chatTheme !== 'default') {
        setChatTheme('default');
        try {
          localStorage.setItem(CHAT_THEME_KEY, 'default');
        } catch {
          void 0;
        }
      }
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
    setChatTheme(next);
    try {
      localStorage.setItem(CHAT_THEME_KEY, next);
    } catch {
      void 0;
    }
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
      cancelScheduledTimeout(longPressTimerRef.current);
    }

    longPressTimerRef.current = scheduleTimeout(() => {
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

    // Detect horizontal swipe to the right
    if (dx > 8 && Math.abs(dx) > Math.abs(dy)) {
      if (longPressTimerRef.current) {
        cancelScheduledTimeout(longPressTimerRef.current);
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
    } else if (Math.abs(dy) > 10 && !isDraggingRef.current) {
      if (longPressTimerRef.current) {
        cancelScheduledTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent, msg: ChatMessage) => {
    if (longPressTimerRef.current) {
      cancelScheduledTimeout(longPressTimerRef.current);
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
      const shouldReply = finalOffset >= 42 && !isForwardSelecting && !fromInteractiveChild;
      if (shouldReply) {
        handleReplyMessage(msg);
        triggerPinnedToast(`${t('chat.replyingTo')} ${msg.senderId === 'me' ? t('chat.yourself') : profile.name}`);
        scheduleTimeout(() => {
          mainInputRef.current?.focus();
        }, 80);
      }
      swipeOffsetRef.current = 0;
      setSwipeOffset(0);
      scheduleTimeout(() => {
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
      cancelScheduledTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartPosRef.current = null;
    if (isDraggingRef.current) {
      resetSwipeState();
    }
  };

  const handleSelectReaction = (msgId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== msgId) return msg;

        const existing = msg.reactions || [];
        const existingReaction = existing.find((r) => r.emoji === emoji);

        let updatedReactions;
        if (existingReaction) {
          if (existingReaction.fromMe) {
            if (existingReaction.count <= 1) {
              updatedReactions = existing.filter((r) => r.emoji !== emoji);
            } else {
              updatedReactions = existing.map((r) =>
                r.emoji === emoji ? { ...r, count: r.count - 1, fromMe: false } : r
              );
            }
          } else {
            updatedReactions = existing.map((r) =>
              r.emoji === emoji ? { ...r, count: r.count + 1, fromMe: true } : r
            );
          }
        } else {
          updatedReactions = [...existing, { emoji, count: 1, fromMe: true }];
        }

        if (existingReaction && existingReaction.fromMe) {
          triggerPinnedToast(`Removed reaction ${emoji}`);
        } else {
          triggerPinnedToast(`Reacted ${emoji}`);
        }

        return { ...msg, reactions: updatedReactions };
      })
    );

    setActiveReactionMsgId(null);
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
      scheduleTimeout(() => setCopiedMsgId(null), 1800);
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
    const preview = msg.text || (msg.voiceNote ? t('voiceMessage', { duration: msg.voiceNote.duration }) : t('chat.photoAttachment'));
    const sender = msg.senderId === 'me' ? 'myself' : profile.name;
    triggerPinnedToast(`Replying to ${sender}: "${preview.slice(0, 26)}${preview.length > 26 ? '...' : ''}"`);
    setHighlightedMsgId(msg.id);
    scheduleTimeout(() => {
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

  // Duration of the bubble-collapse animation (must match .msg-deleting in
  // index.css). The bubble stays in the DOM for this long, then is removed
  // from state so nothing — not even the "deleted" placeholder — remains.
  const DELETE_ANIMATION_MS = 300;
  const DELETE_UNDO_MS = 5000;

  const restoreMessageAfterFailedDelete = async (message: ChatMessage, index: number) => {
    deletedMessageIdsRef.current.delete(message.id);
    let restored = message;
    const storageKey = message.document?.storageKey;
    if (!storageKey && message.document?.url?.startsWith('blob:')) {
      restored = { ...message, document: { ...message.document, url: undefined } };
    }
    if (storageKey) {
      try {
        const attachment = await createReceivedAttachmentObjectUrl(storageKey);
        if (attachment) {
          restored = {
            ...message,
            document: { ...message.document!, name: attachment.name, url: attachment.url },
          };
          receivedFileUrlsRef.current.add(attachment.url);
        } else {
          restored = { ...message, document: { ...message.document!, url: undefined } };
        }
      } catch (error) {
        console.warn('Failed deletion rollback could not restore attachment preview:', error);
        restored = { ...message, document: { ...message.document!, url: undefined } };
      }
    }
    if (activeChatIdRef.current !== chatId) return;
    setMessages((current) => {
      if (current.some((item) => item.id === restored.id)) return current;
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, restored);
      return next;
    });
  };

  const handleDeleteMessage = (msgId: string, forEveryone: boolean = true) => {
    if (editingMsgId === msgId) handleCancelEdit();

    // Keep a copy so the Undo toast can put the message back where it was.
    // The clone is taken before the secure wipe, which mutates the object.
    const index = messages.findIndex((m) => m.id === msgId);
    // Deep-clone the undo snapshot: secureWipeMessage recursively mutates
    // nested attachment/media objects, so a shallow clone would lose its
    // storageKey and blob URL before the undo window closes.
    const removed = index >= 0 ? structuredClone(messages[index]) : undefined;
    if (removed) deletedMessageIdsRef.current.add(msgId);

    // Start the collapse animation on the original bubble (it keeps its
    // content while it fades). The message is wiped and physically removed
    // from state once the animation finishes, so no "deleted" placeholder
    // is left behind afterwards.
    setDeletingMsgId(msgId);
    scheduleTimeout(() => {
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
        if (undoDeleteTimer.current) {
          cancelScheduledTimeout(undoDeleteTimer.current);
          undoDeleteTimer.current = null;
          // There is only one Undo slot. Finalize the older pending deletion
          // before replacing it, otherwise its encrypted file/message leaks.
          const previous = deletedUndo?.message;
          if (previous) {
            const finalizePreviousDeletion = async () => {
              let tombstoneCommitted = false;
              try {
                if (!dbInstance.isReady()) throw new Error('Secure storage is locked; previous deletion cleanup is deferred');
                await dbInstance.saveEncryptedMessage(
                  chatId,
                  previous.id,
                  serializeDeletedChatMessageTombstone(previous.id, previous.document?.storageKey),
                  undefined,
                  true,
                );
                tombstoneCommitted = true;
                if (previous.document?.storageKey) {
                  await deleteReceivedAttachment(previous.document.storageKey);
                }
                await dbInstance.deleteEncryptedMessage(previous.id);
                deletedMessageIdsRef.current.delete(previous.id);
              } catch (error) {
                console.error('Previous deleted message cleanup failed:', error);
                if (!tombstoneCommitted) {
                  await restoreMessageAfterFailedDelete(previous, deletedUndo?.index ?? 0);
                  triggerPinnedToast('Previous deletion was rolled back because secure storage is unavailable.');
                } else {
                  triggerPinnedToast('Previous deletion is recorded; attachment cleanup will retry after the next vault unlock.');
                }
              }
            };
            if (previous.document?.url?.startsWith('blob:')) {
              receivedFileUrlsRef.current.delete(previous.document.url);
              URL.revokeObjectURL(previous.document.url);
            }
            void finalizePreviousDeletion();
          }
        }
        setDeletedUndo({ message: removed, index });
        undoDeleteTimer.current = scheduleTimeout(() => {
          setDeletedUndo(null);
          if (removed?.document?.url?.startsWith('blob:')) {
            receivedFileUrlsRef.current.delete(removed.document.url);
            URL.revokeObjectURL(removed.document.url);
          }
          const cleanup = async () => {
            let tombstoneCommitted = false;
            try {
              if (!dbInstance.isReady()) throw new Error('Secure storage is locked; deletion cleanup is deferred');
              // Commit the encrypted tombstone first. If attachment cleanup or
              // final record deletion fails, history restore still cannot
              // resurrect the original message after an app restart.
              await dbInstance.saveEncryptedMessage(
                chatId,
                msgId,
                serializeDeletedChatMessageTombstone(msgId, removed?.document?.storageKey),
                undefined,
                true,
              );
              tombstoneCommitted = true;
              if (removed?.document?.storageKey) {
                await deleteReceivedAttachment(removed.document.storageKey);
              }
              await dbInstance.deleteEncryptedMessage(msgId);
              deletedMessageIdsRef.current.delete(msgId);
            } catch (error) {
              console.error('Deleted message cleanup failed:', error);
              if (!tombstoneCommitted) {
                await restoreMessageAfterFailedDelete(removed!, index);
                triggerPinnedToast('Deletion was rolled back because secure storage is unavailable.');
              } else {
                triggerPinnedToast('Deletion is recorded; attachment cleanup will retry when the chat opens.');
              }
            }
          };
          void cleanup();
        }, DELETE_UNDO_MS);
      }
    }, DELETE_ANIMATION_MS);
  };

  const handleUndoDelete = () => {
    const pending = deletedUndo;
    if (undoDeleteTimer.current) {
      cancelScheduledTimeout(undoDeleteTimer.current);
      undoDeleteTimer.current = null;
    }
    setDeletedUndo(null);
    if (!pending) return;
    deletedMessageIdsRef.current.delete(pending.message.id);
    const restoreMessage = async () => {
      let restoredMessage = pending.message;
      const storageKey = pending.message.document?.storageKey;
      if (storageKey) {
        try {
          const attachment = await createReceivedAttachmentObjectUrl(storageKey);
          if (attachment) {
            const previousUrl = pending.message.document?.url;
            if (previousUrl?.startsWith('blob:')) {
              receivedFileUrlsRef.current.delete(previousUrl);
              URL.revokeObjectURL(previousUrl);
            }
            receivedFileUrlsRef.current.add(attachment.url);
            restoredMessage = {
              ...pending.message,
              document: {
                ...pending.message.document!,
                name: attachment.name,
                url: attachment.url,
              },
            };
          }
        } catch (error) {
          console.warn('Undo attachment restore failed:', error);
        }
      }
      if (activeChatIdRef.current !== chatId) {
        const url = restoredMessage.document?.url;
        if (url?.startsWith('blob:')) {
          receivedFileUrlsRef.current.delete(url);
          URL.revokeObjectURL(url);
        }
        return;
      }
      setMessages((prev) => {
        if (prev.some((message) => message.id === restoredMessage.id)) return prev;
        const next = [...prev];
        next.splice(Math.min(pending.index, next.length), 0, restoredMessage);
        return next;
      });
    };
    void restoreMessage();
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
    const selectedMsgs = messages.filter((m) => forwardSelectedIds.has(m.id) && !m.deleted);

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

    const targetName = chatRepository.listChats().find((c) => c.id === targetChatId)?.name || 'contact';

    // Persist into the target chat history so forwarded messages are there when opened.
    chatRepository.appendMessages(targetChatId, newMsgs);

    // If forwarding back into the currently open chat, update local state too.
    if (targetChatId === chatId) {
      setMessages((prev) => [...prev, ...newMsgs]);
    }

    triggerPinnedToast(`Forwarded ${newMsgs.length} message${newMsgs.length > 1 ? 's' : ''} to ${targetName}`);

    setIsForwardModalOpen(false);
    setIsForwardSelecting(false);
    setForwardSelectedIds(new Set());
  };

  const handleAttachItem = (type: 'photo' | 'location' | 'document' | 'voice' | 'poll' | 'stickers') => {
    setIsAttachmentMenuOpen(false);
    if (type === 'voice') {
      voiceMemoRef.current?.startRecording();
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
    scheduleTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    }, 600);

    scheduleTimeout(() => {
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
      scheduleTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
        );
      }, 600);
      chatRepository.appendMessages(chatId, [newMsg]);
      return;
    }

    scheduleTimeout(() => {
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

    if (isGroupChat) {
      scheduleTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
        );
      }, 600);
      chatRepository.appendMessages(chatId, [newMsg]);
      return;
    }

    scheduleTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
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

    scheduleTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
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
    triggerPinnedToast(location.isLive ? 'Live location shared' : 'Location sent');

    if (isGroupChat) {
      scheduleTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
        );
      }, 600);
      chatRepository.appendMessages(chatId, [newMsg]);
      return;
    }

    scheduleTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    }, 600);
  };

  const startLocalFileTransfer = async (file: File) => {
    try {
      if (isGroupChat) {
        throw new Error('File transfer is currently available in direct chats only');
      }
      if (!peerFingerprint || isDemo) {
        throw new Error('Secure peer identity is not established; file was not sent');
      }
      const buffer = typeof file.arrayBuffer === 'function'
        ? await file.arrayBuffer()
        : await new Promise<ArrayBuffer>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              if (reader.result instanceof ArrayBuffer) resolve(reader.result);
              else reject(new Error('Unable to read selected file'));
            };
            reader.onerror = () => reject(reader.error ?? new Error('Unable to read selected file'));
            reader.readAsArrayBuffer(file);
          });
      await fileTransferManager.startTransfer(peerFingerprint, file.name, new Uint8Array(buffer), file.type);
    } catch (error) {
      triggerPinnedToast(
        `${t('chat.fileTransferFailed')}: ${error instanceof Error ? error.message : file.name}`,
      );
    }
  };

  const handleDownloadDocument = (attachment: DocumentAttachment) => {
    if (!attachment.url) {
      triggerPinnedToast(t('chat.fileUnavailableOnDevice', { defaultValue: 'File is not available on this device' }));
      return;
    }
    const link = document.createElement('a');
    link.href = attachment.url;
    link.download = attachment.name;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSendAttachmentFromModal = (payload: {
    text?: string;
    images?: string[];
    document?: DocumentAttachment;
    files?: File[];
    file?: File;
  }) => {
    if (payload.file) void startLocalFileTransfer(payload.file);
    payload.files?.forEach((file) => void startLocalFileTransfer(file));
    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: payload.text,
      images: payload.images,
      document: payload.document,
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

    setMessages((prev) => [...prev, newMessage]);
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
      scheduleTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
        );
      }, 500);
      chatRepository.appendMessages(chatId, [newMessage]);
      return;
    }

    // Transition read status after 500ms
    scheduleTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    }, 500);

    // Katie begins real-time typing after 750ms
    scheduleTimeout(() => {
      setTypingActivity('typing');
      setIsTyping(true);
    }, 750);

    // Ответы собеседника приходят по реальному P2P-каналу (nova:p2p:message),
    // а не симулируются через setTimeout.
  };

  const wrapSelection = (open: string, close: string) => {
    setInputText((prev) => {
      const el = mainInputRef.current;
      if (el && typeof el.selectionStart === 'number') {
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const before = prev.slice(0, start);
        const selected = prev.slice(start, end);
        const after = prev.slice(end);
        return before + open + selected + close + after;
      }
      return prev ? `${open}${prev}${close}` : prev;
    });
    mainInputRef.current?.focus();
  };

  const handleSendMessage = (customText?: string, forcedReplyTo?: ChatMessage | null) => {
    const text = (customText ?? inputText).trim();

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

    setMessages((prev) => [...prev, newMessage]);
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
        ? (dbInstance.isReady()
            ? dbInstance.saveEncryptedMessage(
                chatId,
                messageId,
                JSON.stringify({ kind: 'chat-message-v1', message: newMessage }),
                newMessage.expiresAt,
              )
            : Promise.resolve()
          ).then(() => groupManager.sendText(text)).then(() => ({ queued: false }))
        : encryptAndSendMessage(chatId, text, {
            messageId,
            expiresAt: newMessage.expiresAt,
            historyMessage: newMessage,
          });
      void promise.then(({ queued }) => {
        const deliveryStatus = queued ? 'queued' as const : 'sent' as const;
        const persistedMessage = { ...newMessage, deliveryStatus };
        setMessages((prev) =>
          prev.map((m) => m.id === messageId ? persistedMessage : m)
        );
        if (dbInstance.isReady()) {
          void dbInstance.saveEncryptedMessage(
            chatId,
            messageId,
            JSON.stringify({ kind: 'chat-message-v1', message: persistedMessage }),
            persistedMessage.expiresAt,
          ).catch((error: unknown) => {
            console.error('Outgoing chat message status persistence failed:', error);
          });
        }
      }).catch((err) => {
        console.warn('Message send failed:', err);
        const failedMessage = { ...newMessage, deliveryStatus: 'error' as const };
        setMessages((prev) =>
          prev.map((m) => m.id === messageId ? failedMessage : m)
        );
        if (dbInstance.isReady()) {
          void dbInstance.saveEncryptedMessage(
            chatId,
            messageId,
            JSON.stringify({ kind: 'chat-message-v1', message: failedMessage }),
            failedMessage.expiresAt,
          ).catch((error: unknown) => {
            console.error('Failed chat message persistence failed:', error);
          });
        }
      });
    }
    if (currentAttachment?.file) void startLocalFileTransfer(currentAttachment.file);
    currentAttachment?.files?.forEach((file) => void startLocalFileTransfer(file));
    // Bot typing indicator: when chatting with a bot, show "typing" briefly
    // to simulate the bot composing a reply (receipts path reused per B2).
    if (botId) {
      setBotTyping(true);
      scheduleTimeout(() => setBotTyping(false), 1800);
    }
    void receiptManager.sendReceipt(chatId, chatId, 'typing_stop');
    clearDraft(chatId);
    if (!customText) {
      setInputText('');
    }
    setReplyingTo(null);
    setStagedAttachment(null);

    if (sendSilently) {
      chatRepository.appendMessages(chatId, [newMessage]);
      return;
    }
  };

  /** Send /start <payload> once when arriving from a nova://bot/<id>?start=… link. */
  useEffect(() => {
    if (!pendingBotStart || pendingBotStart.chatId !== chatId) return;
    const payload = pendingBotStart.payload.trim();
    // An empty payload still represents an explicit /start from the bot
    // directory; only omit the argument, never the command itself.
    const cmd = payload ? `/start ${payload}` : '/start';
    handleSendMessage(cmd);
    setInputText('');
    void onBotStartSent?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, pendingBotStart]);

  const handleRetrySend = (messageId: string) => {
    const msg = messages.find((m) => m.id === messageId);
    if (!msg) return;
    const reply = msg.replyTo ? msg : null;
    handleSendMessage(msg.text ?? undefined, reply);
    // Remove the failed duplicate after the optimistic re-send is queued.
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  };

  // Context-aware Smart Reply suggestions based on the last received message content.
  // They only make sense right after an incoming message: suggesting "For sure!"
  // under your own message replies to nothing.
  

  const sharedMediaCount = useMemo(() => {
    const urls = new Set<string>();
    messages.forEach((m) => {
      m.images?.forEach((u) => urls.add(u));
    });
    (profile.sharedMedia || KATIE_SHARED_MEDIA).forEach((item) => {
      urls.add(item.url);
    });
    return urls.size;
  }, [messages, profile.sharedMedia]);

  const handleJumpFromGallery = (msgId: string) => {
    setActiveHeaderTab('chat');
    scheduleTimeout(() => {
      handleJumpToMessage(msgId);
    }, 150);
  };

  const currentPinnedMsg =
    pinnedMessages.length > 0
      ? pinnedMessages[Math.min(currentPinIndex, pinnedMessages.length - 1)]
      : null;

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
      data-testid="chat-screen"
      className="nova-chat-surface flex flex-col h-full bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] relative overflow-hidden"
    >
      <h1 className="sr-only">{profile.name}</h1>
      {/* Edge Swipe Back Gesture Indicator for One-Handed Operation */}
      {edgeSwipeOffset > 10 && (
        <div
          style={{ opacity: Math.min(1, edgeSwipeOffset / 50) }}
          className="fixed left-3 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] shadow-2xl flex items-center justify-center pointer-events-none transition-opacity"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
        </div>
      )}
      {/* Dynamic Background Wallpaper with session persistence */}
      <DoodleBackground wallpaperId={wallpaperId} intensity={wallpaperIntensity} />

      {/* Animated, accessible feedback anchored above the composer and Undo action. */}
      <ChatFeedbackToast message={pinnedToast} hasUndo={Boolean(deletedUndo)} />

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <Clock className="w-3.5 h-3.5 text-[var(--nova-text-muted)]" />
          <span>You appear to be offline — messages will send when reconnected</span>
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
            className="inline-flex min-h-11 items-center justify-center rounded-full px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-overlay-medium)] cursor-pointer"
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
      <AnimatePresence initial={false}>
        {isSearchOpen && (
          <motion.div
            ref={quickSearchChipsRef}
            initial={prefersReducedMotion ? false : { opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={searchChipTransition}
            data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
            className="px-3 -mt-1 mb-2 shrink-0 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            data-testid="quick-search-chips"
          >
            <span className="text-[11px] text-[var(--nova-text-muted)] shrink-0 font-medium pl-1">Suggested:</span>
            <LayoutGroup id="chat-quick-search-chips">
              {QUICK_SEARCH_CHIPS.map((chip, index) => {
                const selected = searchQuery.toLowerCase() === chip.toLowerCase();
                return (
                  <motion.button
                    key={chip}
                    type="button"
                    onClick={() => setSearchQuery(chip)}
                    aria-pressed={selected}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { ...searchChipTransition, delay: index * 0.018 }
                    }
                    className={`relative isolate shrink-0 overflow-hidden rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] ${
                      selected
                        ? 'text-[var(--nova-on-accent)]'
                        : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="chat-quick-search-active-indicator"
                        data-testid="quick-search-active-indicator"
                        aria-hidden="true"
                        transition={searchChipTransition}
                        className="absolute inset-0 z-0 rounded-full bg-[var(--nova-accent-color,#881337)]"
                      />
                    )}
                    <span className="relative z-10">{chip}</span>
                  </motion.button>
                );
              })}
            </LayoutGroup>
          </motion.div>
        )}
      </AnimatePresence>

      <ChatProtectionCard
        isProtectionOpen={isProtectionOpen}
        setIsProtectionOpen={setIsProtectionOpen}
        protectionDialogRef={protectionDialogRef}
        chatId={chatId}
        isDemoPeer={isDemoPeer}
        profile={profile}
        peerFingerprint={peerFingerprint}
        peerKeyChanges={peerKeyChanges}
        keyChangedLabel={keyChangedLabel}
        disappearAfter={disappearAfter}
      />

      <ChatPinnedCarousel
        isPinnedCarouselOpen={isPinnedCarouselOpen}
        setIsPinnedCarouselOpen={setIsPinnedCarouselOpen}
        pinnedMessages={pinnedMessages}
        currentPinIndex={currentPinIndex}
        setCurrentPinIndex={setCurrentPinIndex}
        currentPinnedMsg={currentPinnedMsg}
        profile={profile}
        handlePrevPin={handlePrevPin}
        handleNextPin={handleNextPin}
        handleJumpToMessage={handleJumpToMessage}
        handleUnpinMessage={handleUnpinMessage}
      />

      {/* Date Pill Divider */}
      <div className="sticky top-0 z-20 flex justify-center my-1 shrink-0 bg-[var(--nova-canvas)]/70 backdrop-blur-sm py-1">
        <span className="text-[12px] font-medium text-[var(--nova-text-muted)] bg-[var(--nova-surface)]/80 backdrop-blur-md px-3.5 py-1 rounded-full border border-[var(--nova-border-subtle)] shadow-inner">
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
            <p className="text-sm font-semibold text-[var(--nova-text-primary)]">No words found in this chat</p>
            <p className="text-xs text-[var(--nova-text-muted)] mt-1 max-w-[240px]">
              No messages match &quot;{searchQuery}&quot;. Try searching for words like &quot;Harry&apos;s&quot;, &quot;hang out&quot;, or &quot;Sunday&quot;.
            </p>
            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={() => setSearchQuery('')}
                className="px-3.5 py-1.5 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs font-semibold transition cursor-pointer"
              >
                Clear Search
              </button>
              <button
                onClick={() => handleSelectSearchQuery("Harry's")}
                className="px-3.5 py-1.5 rounded-full bg-[var(--nova-accent-color,#881337)]/20 border border-[var(--nova-accent-color,#881337)]/40 text-[var(--nova-accent-color,#881337)] text-xs font-semibold hover:bg-[var(--nova-accent-color,#881337)]/30 transition cursor-pointer"
              >
                Try &quot;Harry&apos;s&quot;
              </button>
            </div>
          </div>
        )}

        {isGroupChat && membershipStatus === 'pending' && (
          <div
            data-testid="join-request-status"
            className="mb-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[12px] text-amber-200 flex items-center gap-2"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="flex-1">{t('chat.joinRequestWaiting')}</span>
          </div>
        )}
        {isGroupChat && membershipStatus === 'rejected' && (
          <div
            data-testid="join-request-status"
            className="mb-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-[12px] text-red-200 flex items-center gap-2"
          >
            <span className="flex-1">{t('chat.joinRequestDeclined')}</span>
            <button
              type="button"
              onClick={handleAskToJoinAgain}
              aria-label={t('chat.joinRequestRetry')}
              className="inline-flex min-h-11 items-center justify-center px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-[11px] font-semibold transition cursor-pointer shrink-0"
            >
              {t('chat.joinRequestRetry')}
            </button>
          </div>
        )}
      </div>

      <ChatMessageList
        account={account}
        profile={profile}
        messages={messages}
        renderedMessages={renderedMessages}
        messagesListWrapperRef={messagesListWrapperRef}
        messagesScrollRef={messagesScrollRef}
        messagesViewportHeight={messagesViewportHeight}
        setShowScrollToBottom={setShowScrollToBottom}
        activeReactionMsgId={activeReactionMsgId}
        setActiveReactionMsgId={setActiveReactionMsgId}
        highlightedMsgId={highlightedMsgId}
        isSearchOpen={isSearchOpen}
        searchQuery={searchQuery}
        matchingMessages={matchingMessages}
        activeMatchIndex={activeMatchIndex}
        matchingMessageIds={matchingMessageIds}
        swipingMsgId={swipingMsgId}
        swipeOffset={swipeOffset}
        deletingMsgId={deletingMsgId}
        isDraggingRef={isDraggingRef}
        pickerPosition={pickerPosition}
        pickerTriggerRef={pickerTriggerRef}
        copiedMsgId={copiedMsgId}
        translatingMsgId={translatingMsgId}
        translationResult={translationResult}
        setTranslationResult={setTranslationResult}
        editingMsgId={editingMsgId}
        editingText={editingText}
        setEditingText={setEditingText}
        isForwardSelecting={isForwardSelecting}
        forwardSelectedIds={forwardSelectedIds}
        stickerPx={stickerPx}
        isTyping={isTyping}
        typingActivity={typingActivity}
        handlePointerDown={handlePointerDown}
        handlePointerMove={handlePointerMove}
        handlePointerUp={handlePointerUp}
        handlePointerCancel={handlePointerCancel}
        handleSelectReaction={handleSelectReaction}
        handleReplyMessage={handleReplyMessage}
        handleTogglePinMessage={handleTogglePinMessage}
        handlePinMessage={handlePinMessage}
        handleCopyMessage={handleCopyMessage}
        handleTranslateMessage={handleTranslateMessage}
        handleStartForward={handleStartForward}
        handleStartEdit={handleStartEdit}
        handleDeleteMessage={handleDeleteMessage}
        handleJumpToMessage={handleJumpToMessage}
        handleVotePoll={handleVotePoll}
        handleRetractVote={handleRetractVote}
        handleDownloadDocument={handleDownloadDocument}
        handleBotCallback={handleBotCallback}
        handleOpenWebApp={handleOpenWebApp}
        handleRetrySend={handleRetrySend}
        handleSaveEdit={handleSaveEdit}
        handleCancelEdit={handleCancelEdit}
        setActiveThreadRootId={setActiveThreadRootId}
        setMediaLightbox={setMediaLightbox}
        setTextSelection={setTextSelection}
        triggerPinnedToast={triggerPinnedToast}
      />


      <AnimatePresence initial={false}>
        {showScrollToBottom && (
          <motion.button
            type="button"
            data-testid="scroll-to-latest"
            data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.84 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.88 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 560, damping: 34, mass: 0.48 }
            }
            whileTap={prefersReducedMotion ? undefined : { scale: 0.93 }}
            onClick={() => {
              const node = messagesScrollRef.current;
              if (node) node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
            }}
            className="absolute bottom-20 right-4 z-30 flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color,#881337)]/30 transition-[filter] hover:brightness-110 motion-reduce:transition-none"
            aria-label={`Scroll to ${unreadCount} new message${unreadCount === 1 ? '' : 's'}`}
            title="Scroll to latest messages"
          >
            <ChevronDown className="h-4 w-4" />
            {unreadCount > 0 && (
              <span
                data-testid="scroll-to-bottom-count"
                className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--nova-on-accent)] text-[var(--nova-accent-color,#881337)] text-[11px] font-bold flex items-center justify-center leading-none"
                aria-hidden="true"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      <ChatSearchNavigator
        isSearchOpen={isSearchOpen}
        searchQuery={searchQuery}
        matchingMessages={matchingMessages}
        activeMatchIndex={activeMatchIndex}
        searchFilterMode={searchFilterMode}
        handlePrevMatch={handlePrevMatch}
        handleNextMatch={handleNextMatch}
      />

      <ChatForwardToolbar
        isForwardSelecting={isForwardSelecting}
        forwardSelectedIds={forwardSelectedIds}
        handleOpenForwardModal={handleOpenForwardModal}
        handleCancelForward={handleCancelForward}
      />

      <ChatReplyBanner
        replyingTo={replyingTo}
        profile={profile}
        handleJumpToMessage={handleJumpToMessage}
        setReplyingTo={setReplyingTo}
        triggerPinnedToast={triggerPinnedToast}
      />

      <ChatScheduledBanner
        scheduledMessages={scheduledMessages}
        setScheduledMessages={setScheduledMessages}
        setMessages={setMessages}
        triggerPinnedToast={triggerPinnedToast}
      />

      <ChatComposer
        chatId={chatId}
        profile={profile}
        botId={botId}
        botCommands={botCommands}
        receiptManager={receiptManager}
        mainInputRef={mainInputRef}
        voiceMemoRef={voiceMemoRef}
        attachmentMenuRef={attachmentMenuRef}
        emojiBarRef={emojiBarRef}
        sendOptionsPanelRef={sendOptionsPanelRef}
        sendOptionsPosition={sendOptionsPosition}
        isSendOptionsOpen={isSendOptionsOpen}
        setIsSendOptionsOpen={setIsSendOptionsOpen}
        openSendOptions={openSendOptions}
        sendSilently={sendSilently}
        setSendSilently={setSendSilently}
        disappearAfter={disappearAfter}
        setDisappearAfter={setDisappearAfter}
        viewOnceMode={viewOnceMode}
        setViewOnceMode={setViewOnceMode}
        isAttachmentMenuOpen={isAttachmentMenuOpen}
        setIsAttachmentMenuOpen={setIsAttachmentMenuOpen}
        isEmojiPickerOpen={isEmojiPickerOpen}
        setIsEmojiPickerOpen={setIsEmojiPickerOpen}
        isFileModalOpen={isFileModalOpen}
        setIsFileModalOpen={setIsFileModalOpen}
        isStickerDrawerOpen={isStickerDrawerOpen}
        setIsStickerDrawerOpen={setIsStickerDrawerOpen}
        mediaPreferences={mediaPreferences}
        setMediaPreferences={setMediaPreferences}
        stagedAttachment={stagedAttachment}
        setStagedAttachment={setStagedAttachment}
        inputText={inputText}
        setInputText={setInputText}
        replyingTo={replyingTo}
        commandMenuOpen={commandMenuOpen}
        setCommandMenuOpen={setCommandMenuOpen}
        formatState={formatState}
        wrapSelection={wrapSelection}
        scheduledMessages={scheduledMessages}
        setIsScheduleModalOpen={setIsScheduleModalOpen}
        setRecordedVoiceNote={setRecordedVoiceNote}
        isSearchOpen={isSearchOpen}
        handleAttachItem={handleAttachItem}
        handleSendSticker={handleSendSticker}
        handleSendGif={handleSendGif}
        handleInsertStickerText={handleInsertStickerText}
        handleSendVoiceNote={handleSendVoiceNote}
        handleSendMessage={handleSendMessage}
        handleSendPointerDown={handleSendPointerDown}
        handleSendPointerUp={handleSendPointerUp}
        handleSendPointerCancel={handleSendPointerCancel}
        triggerPinnedToast={triggerPinnedToast}
      />
        </>
      )}

      {/* GROUP MEMBERS DIALOG */}
      {isGroupChat && isGroupMembersOpen && (
        <GroupMembersPanel
          dialogRef={groupMembersRef}
          groupMembers={groupMembers}
          groupRoles={groupRoles}
          pendingJoinRequests={pendingJoinRequests}
          currentUserIsGroupAdmin={currentUserIsGroupAdmin}
          localFingerprint={localFingerprint}
          groupInvite={groupInvite}
          newMemberFingerprint={newMemberFingerprint}
          onNewMemberFingerprintChange={setNewMemberFingerprint}
          onClose={() => setIsGroupMembersOpen(false)}
          onApproveJoinRequest={handleApproveJoinRequest}
          onRejectJoinRequest={handleRejectJoinRequest}
          onToggleGroupRole={handleToggleGroupRole}
          onRemoveGroupMember={handleRemoveGroupMember}
          onRegenerateGroupInvite={handleRegenerateGroupInvite}
          onCopyGroupInvite={handleCopyGroupInvite}
          onAddGroupMember={handleAddGroupMember}
        />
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
              <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--nova-text-primary)]">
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
                  className="h-full rounded-full bg-[var(--nova-accent-color,#881337)] transition-[width] duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--nova-text-muted)]">
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() => {
                    void fileTransferManager.cancelTransfer(fileTransfer.id);
                    setFileTransfer(null);
                  }}
                  className="text-[var(--nova-accent-color,#881337)] hover:underline cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          );
        })()}

      {/* Wallpaper Settings Modal */}
      <WallpaperSettingsModal
        isOpen={isWallpaperModalOpen}
        currentWallpaper={wallpaperId}
        intensity={wallpaperIntensity}
        onSelect={handleSelectWallpaper}
        onIntensityChange={handleIntensityChange}
        onCycle={handleCycleWallpaper}
        onClose={() => setIsWallpaperModalOpen(false)}
      />

      {/* SCHEDULE MESSAGE MODAL */}
      <ScheduleMessageModal
        isOpen={isScheduleModalOpen}
        messageText={inputText || (recordedVoiceNote ? t('voiceMessage', { duration: recordedVoiceNote.duration }) : '')}
        onSchedule={handleScheduleMessage}
        onClose={() => setIsScheduleModalOpen(false)}
      />

      {/* REPORT BOT MODAL */}
      <ChatReportBotModal
        isOpen={isReportBotOpen}
        botId={botId}
        onClose={() => setIsReportBotOpen(false)}
        showToast={showToast}
      />

      {/* BLOCK BOT CONFIRM MODAL */}
      <ChatBlockBotConfirmModal
        isOpen={isBlockBotConfirm}
        botId={botId}
        getBotSession={getBotSession}
        onClose={() => setIsBlockBotConfirm(false)}
        onBlocked={() => {
          setBotBlocked(true);
          setBotTyping(false);
        }}
        showToast={showToast}
      />

      <ChatIncomingCallDialog
        incomingCall={incomingCall}
        profileName={profile.name}
        onAccept={handleAcceptIncomingCall}
        onDecline={handleDeclineIncomingGroupCall}
      />

      {/* FULL-SCREEN MEDIA CALL OVERLAY */}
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

      {/* GROUP VIDEO CALL OVERLAY */}
      <GroupVideoCallOverlay
        isOpen={isGroupCallOpen}
        onEndCall={handleEndGroupCall}
        isMinimized={isGroupCallMinimized}
        onMinimize={() => setIsGroupCallMinimized(true)}
        onMaximize={() => setIsGroupCallMinimized(false)}
        callManager={groupCallManager}
        mode={callMode}
        hidesIp={loadPrivacyPrefs().webrtcRelayOnly}
        localName={account.displayName}
        localAvatar={account.avatar}
      />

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
      <ChatForwardRecipientModal
        isOpen={isForwardModalOpen}
        chatId={chatId}
        onClose={() => setIsForwardModalOpen(false)}
        onForwardToChat={handleForwardToChat}
      />
      <ChatThreadDialog
        activeThreadRootId={activeThreadRootId}
        messages={messages}
        onClose={() => setActiveThreadRootId(null)}
      />
      <ChatMoreMenu
        isMoreMenuOpen={isMoreMenuOpen}
        setIsMoreMenuOpen={setIsMoreMenuOpen}
        moreMenuPanelRef={moreMenuPanelRef}
        moreMenuAnchorRef={moreMenuAnchorRef}
        moreMenuPosition={moreMenuPosition}
        onOpenProfile={onOpenProfile}
        isGroupChat={isGroupChat}
        setIsGroupMembersOpen={setIsGroupMembersOpen}
        setActiveHeaderTab={setActiveHeaderTab}
        setIsWallpaperModalOpen={setIsWallpaperModalOpen}
        handleCycleChatTheme={handleCycleChatTheme}
        chatNotificationsEnabled={chatNotificationsEnabled}
        toggleChatNotifications={toggleChatNotifications}
        scheduledMessages={scheduledMessages}
        setIsScheduleModalOpen={setIsScheduleModalOpen}
        botId={botId}
        setIsReportBotOpen={setIsReportBotOpen}
        botBlocked={botBlocked}
        getBotSession={getBotSession}
        setBotBlocked={setBotBlocked}
        setIsBlockBotConfirm={setIsBlockBotConfirm}
        showToast={showToast}
      />

      <ChatMediaLightbox
        mediaLightbox={mediaLightbox}
        setMediaLightbox={setMediaLightbox}
        mediaLightboxRef={mediaLightboxRef}
        mediaScale={mediaScale}
        setMediaScale={setMediaScale}
        mediaPosition={mediaPosition}
        setMediaPosition={setMediaPosition}
        mediaTouchStartRef={mediaTouchStartRef}
        triggerPinnedToast={triggerPinnedToast}
      />


        {/* Mini App overlay (Phase B7) — opens on top of the chat when a `web_app` button is pressed. */}
        {textSelection && (
          <TextSelectionMenu
            position={textSelection.position}
            onClose={() => setTextSelection(null)}
            onCopy={() => {
              void navigator.clipboard.writeText(textSelection.text);
              setTextSelection(null);
              triggerPinnedToast('Copied');
            }}
            onTranslate={() => setTextSelection(null)}
          />
        )}

      <ChatMiniAppOverlay
        app={openMiniApp}
        onClose={() => setOpenMiniApp(null)}
        onInlineQuery={(query) => {
          const app = openMiniApp;
          setOpenMiniApp(null);
          if (!app || !getBotSession) return;
          const session = getBotSession();
          void session.deliverUpdate(app.botId, {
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
        }}
        onMainButtonClick={() => {
          if (openMiniApp) appendSystemMessage(`Mini App: ${openMiniApp.botId} main button pressed`);
        }}
      />
    </div>
  );
};
