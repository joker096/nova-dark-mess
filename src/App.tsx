import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import {
  MessageSquare,
  Radio,
  Bot,
  BarChart3,
  Settings,
  Folder,
  Users,
  MapPin,
  ArrowLeft,
  Crown,
} from 'lucide-react';
import {
  NovaIconButton,
  NovaTooltip,
  NovaBadge,
} from './lib/ui';
import { ChannelListPanel } from './components/ChannelListPanel';
import { LazyMedia } from './components/LazyMedia';
import { JoinRequestNotice, type JoinRequestNoticeData } from './components/JoinRequestNotice';
import { PinLockScreen } from './components/PinLockScreen';
import { SanctionGate } from './components/SanctionGate';
import { EncryptedBotStorage } from './lib/bots/runtime';
import { dbInstance } from './lib/storage/db';
import { botSession } from './lib/bots/session';
import { ThreadSidebar } from './components/ThreadSidebar';
import { PrimaryNavigation, type PrimaryNavItem } from './components/ChatsMobileNavigation';
import { NovaChatGlyph, NovaChannelGlyph, NovaMoviesGlyph, NovaProfileGlyph } from './lib/ui/NovaTabIcons';

// ChatScreen and ChatsScreen are the two heaviest entry points; load them on
// demand so the initial bundle stays small. MeshMap, Settings, Profile and
// Anonymous are already lazy below.
const ChatScreen = lazy(() =>
  import('./components/ChatScreen').then((m) => ({ default: m.ChatScreen })),
);
const ChatsScreen = lazy(() =>
  import('./components/ChatsScreen').then((m) => ({ default: m.ChatsScreen })),
);
const ChannelScreen = lazy(() =>
  import('./components/ChannelScreen').then((m) => ({ default: m.ChannelScreen })),
);

// Secondary screens and the settings modal are loaded on demand, so their code
// (qr-code rendering, analytics charts, crypto backup UI) stays out of the
// initial bundle.
const ProfileScreen = lazy(() =>
  import('./components/ProfileScreenRedesigned').then((m) => ({ default: m.ProfileScreen })),
);
const AnalyticsScreen = lazy(() =>
  import('./components/AnalyticsScreen').then((m) => ({ default: m.AnalyticsScreen })),
);
const MeshMapScreen = lazy(() =>
  import('./components/MeshMap').then((m) => ({ default: m.MeshMap })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const AnonymousMessengerScreen = lazy(() =>
  import('./components/AnonymousMessengerScreen').then((m) => ({ default: m.AnonymousMessengerScreen })),
);
const SitesScreen = lazy(() =>
  import('./features/sites/SitesScreen').then((m) => ({ default: m.default })),
);
const MoviesScreen = lazy(() =>
  import('./components/MoviesScreen').then((m) => ({ default: m.MoviesScreen })),
);
const ScreenFallback: React.FC = () => (
      <div className="flex h-full w-full items-center justify-center bg-[var(--bg-app)]">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--nova-accent-color)]" />
  </div>
);
import { useLanguage } from './context/LanguageContext';
import { useAccount } from './hooks/useAccount';
import { useSecurity } from './hooks/useSecurity';
import { isChatHidden } from './lib/chats/hiddenChatsStore';
import { mediaCache } from './lib/media/mediaCache';
import { clearCache } from './lib/api';
import type { P2PManager, P2PStorage } from './lib/p2p/p2pManager';
import type { RatchetMessagePayload } from './lib/crypto/ratchet';
import { resolveTurnServers } from './lib/p2p/signalingConfig';
import type { P2PSignalingClient } from './lib/p2p/signaling';
import type { MeshRelay } from './lib/p2p/relay';
import type { TransportManager } from './lib/network/TransportManager';
import { observePeerKey } from './lib/security/peerKeyJournal';
import type { TransportBackend } from './lib/network/TransportManager';
import { isPremium } from './lib/premium';
import { useSocialData } from './hooks/useSocialData';
import { KYIV_CHANNEL_ID } from './lib/social/store';
import {
  ACCENT_COLORS,
  applyAccentColor,
  applyAppTheme,
  applyFontSize,
  SYSTEM_FONT_SCALE_EVENT,
  readAppTheme,
  readFontSize,
} from './lib/ui/appearance';
import { parseDeepLinkFromHash, parseDeepLink, type DeepLinkTarget } from './lib/network/deepLinks';
import { type SiteHandoff } from './features/sites/HandoffPrompt';
import { subscribeTauriDeepLinks } from './lib/network/tauriDeepLinks';
import { playSound } from './lib/notifications/sounds';
import { buildLiveMeshSnapshot, clearLastGpsFix, GPS_FIX_EVENT } from './lib/p2p/meshMapNodes';
import { heartbeatPresence, fetchPresence, resolvePresenceIds } from './lib/p2p/presence';
import { loadPrivacyPrefs } from './lib/network/privacyMode';
import { flushOfflineQueueViaRelay } from './lib/network/offlineRelay';
import { markJoinPending } from './lib/social/groupJoinRequests';
import { applyContactOverrides } from './lib/contacts/contactOverrides';
import { isGroupAdmin, loadGroupRoles } from './lib/social/groupRoles';
import {
  JOIN_RETRY_MAX_MS,
  JoinRequestRelay,
  nextJoinOutboxDelay,
} from './lib/social/joinRequestRelay';
import { chatRepository } from './lib/chats/chatRepository';
import { createOrGetDirectChat, listDirectChats } from './lib/chats/directChatsStore';
import { persistIncomingDirectMessageWhileLifecycleLocked, resolveIncomingDirectChatId } from './lib/chats/incomingDirectMessage';
import { isOnboardingComplete } from './lib/onboarding';
import { useFocusTrap } from './lib/ui/useFocusTrap';
const OnboardingWizard = lazy(() =>
  import('./components/OnboardingWizardV2').then((m) => ({ default: m.OnboardingWizard })),
);

type ScreenId = 'chats' | 'chat-katie' | 'channels' | 'channel-kyiv' | 'movies' | 'movie-detail' | 'profile' | 'profile-katie' | 'analytics' | 'mesh-map' | 'anonymous' | 'sites';

export default function App() {
  const { t, language } = useLanguage();
  const { account } = useAccount();
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const {
    isLocked,
    pinHash,
    unlock,
    identity,
    isInitialized,
    secureStorage,
    dbAvailable,
    setP2PManager,
    peerFingerprintsByChat,
    pinEnabled,
    verifyPin,
  } = useSecurity();

  // Media is memory-only and account-scoped: drop cached private bytes when
  // the vault locks, storage becomes unavailable, or the active identity changes.
  useEffect(() => {
    mediaCache.clear();
    clearCache();
  }, [identity?.fingerprint, isLocked, secureStorage, dbAvailable]);


  const premium = isPremium();
  const [onboardingDone, setOnboardingDone] = useState(() => isOnboardingComplete());
  const [isDesktopLayout, setIsDesktopLayout] = useState(() => (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(min-width: 1024px)').matches
  ));

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(min-width: 1024px)');
    const updateLayout = () => setIsDesktopLayout(query.matches);
    updateLayout();
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', updateLayout);
      return () => query.removeEventListener('change', updateLayout);
    }
    query.addListener(updateLayout);
    return () => query.removeListener(updateLayout);
  }, []);

  // Retry durable chat-deletion cleanup after the encrypted vault is unlocked.
  // Failed jobs remain encrypted in IndexedDB and are safe to retry on next boot.
  useEffect(() => {
    if (!onboardingDone || !isInitialized || !dbAvailable || !secureStorage || isLocked) return;
    let cancelled = false;
    const recoverCleanup = async () => {
      while (!cancelled && !dbInstance.isReady()) {
        await new Promise((resolve) => window.setTimeout(resolve, 200));
      }
      if (cancelled) return;
      try {
        const { processPendingChatDeletionCleanups } = await import('./lib/storage/chatDeletionCleanup');
        if (!cancelled) await processPendingChatDeletionCleanups();
      } catch (error) {
        console.warn('Pending chat deletion cleanup will be retried later:', error);
      }
    };
    void recoverCleanup();
    return () => { cancelled = true; };
  }, [onboardingDone, isInitialized, dbAvailable, secureStorage, isLocked]);

  // Bots track (docs/bots-roadmap.md §B2): one session per app lifetime.
  // With VITE_NOVA_BOTS=false the UI never receives a session, so the feature
  // is absent rather than merely inert.
  const botsEnabled = (import.meta.env.VITE_NOVA_BOTS ?? 'true') !== 'false';
  const botSessionRef = useRef<typeof botSession | null>(null);
  const getBotSession = useCallback(() => {
    if (!botSessionRef.current) botSessionRef.current = botSession;
    return botSessionRef.current;
  }, []);
  // Keep the latest fingerprint→chatId map so P2PManager.onMessage can route
  // incoming messages to the right bot or chat UI without recreating the transport.
  const peerFingerprintsRef = useRef(peerFingerprintsByChat);
  const relayRef = useRef<MeshRelay | null>(null);
  useEffect(() => {
    peerFingerprintsRef.current = peerFingerprintsByChat;
  }, [peerFingerprintsByChat]);

  // Wire the real P2P transport once the local identity is available. The
  // signaling client uses the configured WebSocket endpoint when available;
  // without one it falls back to the in-page BroadcastChannel bus (same
  // browser/tabs only), which is not a remote transport.
  useEffect(() => {
    if (!identity || !secureStorage || !dbAvailable || isLocked || !setP2PManager || !onboardingDone) return;
    let cancelled = false;
    let manager: P2PManager | null = null;
    let signaling: P2PSignalingClient | null = null;
    let relay: MeshRelay | null = null;
    let transportManager: TransportManager | null = null;
    let unsubscribeCallInvite: (() => void) | null = null;
    let unsubscribePrivacyPrefs: (() => void) | null = null;
    let unsubscribeP2POnline: (() => void) | null = null;
    let unsubscribeDirectChatLifecycle: (() => void) | null = null;
    const start = async () => {
      const [signalingModule, signalingConfig, identityCrypto, aesCrypto, relayModule, transportModule, managerModule] = await Promise.all([
        import('./lib/p2p/signaling'),
        import('./lib/p2p/signalingConfig'),
        import('./lib/crypto/identity'),
        import('./lib/crypto/aes'),
        import('./lib/p2p/relay'),
        import('./lib/network/TransportManager'),
        import('./lib/p2p/p2pManager'),
      ]);
      if (cancelled) return;
      const { P2PSignalingClient } = signalingModule;
      const { resolveSignalingUrls } = signalingConfig;
      const { identityPrivateKeys } = identityCrypto;
      const { bufferToBase64 } = aesCrypto;
      const { MeshRelay } = relayModule;
      const { TransportManager } = transportModule;
      const { P2PManager } = managerModule;
      const privacyPrefs = loadPrivacyPrefs();
      const turnServers = privacyPrefs.turnServers.length > 0
        ? privacyPrefs.turnServers
        : resolveTurnServers();
      signaling = new P2PSignalingClient({
        urls: resolveSignalingUrls(),
        registerFingerprint: identity.fingerprint,
        signingPrivateKey: identity.privateKeyRaw ? bufferToBase64(identityPrivateKeys(identity).ed25519Secret) : undefined,
        signingPublicKey: identity.signingPublicKey,
      });
      setCallSignaling(signaling);
      unsubscribeCallInvite = signaling.onMessage((message) => {
        if (message.targetFingerprint !== identity.fingerprint) return;
        if (message.type !== 'call_invite') return;
        const payload = (message.payload ?? {}) as { callId?: unknown; mode?: unknown };
        const callId = typeof payload.callId === 'string' ? payload.callId : null;
        const mode = payload.mode === 'voice' || payload.mode === 'video' ? payload.mode : null;
        if (!callId || !mode) return;
        const chatId = Object.entries(peerFingerprintsRef.current)
          .find(([, fp]) => fp === message.senderFingerprint)?.[0];
        if (!chatId) return;
        setPendingIncomingCall({ chatId, callId, mode, from: message.senderFingerprint });
        if (viewRef.current.chatId !== chatId || viewRef.current.screen !== 'chat-katie') {
          navigate('chat-katie', { chatId });
        }
      });
      relay = new MeshRelay(identity.fingerprint);
      relayRef.current = relay;

      // Multi-backend transport manager: WebRTC DataChannel is handled per-peer
      // directly by P2PManager (channel.sendData). TransportManager provides the
      // fallback mesh relay (BroadcastChannel) plus auto-probing, latency
      // tracking and failover, and is extensible to WebSocket/TOR backends.
      const meshBackend: TransportBackend = {
        id: 'mesh',
        name: 'Mesh Relay',
        priority: 1,
        isAvailable: true,
        isBlocked: false,
        latency: 0,
        lastProbe: null,
        async connect() { /* mesh relay is connectionless */ },
        async disconnect() { /* no-op */ },
        async send(data: Uint8Array) {
          const payload = JSON.parse(new TextDecoder().decode(data));
          if (!relay!.send(identity.fingerprint, payload)) {
            throw new Error('Mesh relay send failed');
          }
        },
      };

      transportManager = new TransportManager({
        backends: [meshBackend],
        autoProbeInterval: 30_000,
        probeTimeout: 5_000,
        failoverThreshold: 3,
      });
      await transportManager.connect();
      if (cancelled) {
        await transportManager.disconnect();
        signaling.close();
        relay.close();
        return;
      }

      // Keep prekeys and ratchet state inside the already-open encrypted
      // IndexedDB vault. Without this adapter, a process restart would create
      // fresh prekeys and lose every active conversation session.
      const p2pStorage: P2PStorage = {
        loadPreKeyStore: <T,>(owner: string) => dbInstance.loadPreKeyStore<T>(owner),
        savePreKeyStore: (owner, store) => dbInstance.savePreKeyStore(owner, store),
        loadSession: <T,>(chatId: string) => dbInstance.loadSession<T>(chatId),
        saveSession: (chatId, session) => dbInstance.saveSession(chatId, session),
        saveSessionAndPendingPayloads: (sessionKey, session, pendingKey, payloads, preKeyStore) =>
          dbInstance.saveSessionAndPendingPayloads(sessionKey, session, pendingKey, payloads, preKeyStore),
        loadPendingPayloads: (key) => dbInstance.loadSetting<RatchetMessagePayload[]>(key),
        savePendingPayloads: (key, payloads) => dbInstance.savePendingPayloads(key, payloads),
        isPeerContactActive: async (fingerprint) =>
          Boolean(await dbInstance.loadChat<unknown>(`direct:${fingerprint}`)),
      };

      manager = new P2PManager({ 
        identity, 
        signaling, 
        relay,
        transportManager,
        storage: p2pStorage,
        iceServers: turnServers,
        icePolicy: privacyPrefs.webrtcRelayOnly ? 'relay-only' : 'direct',
        // B4: every bundle the transport accepts (including a bot's) goes
        // through the key-change journal, so a rotated bot key is recorded the
        // same way a contact's is.
        onPeerBundle: (fingerprint, bundle) => {
          const chatId = Object.entries(peerFingerprintsRef.current)
            .find(([, fp]) => fp === fingerprint)?.[0] ?? fingerprint;
          void observePeerKey(chatId, {
            fingerprint: bundle.fingerprint,
            signingKey: bundle.signingKey,
            identityKey: bundle.identityKey,
          }).catch(() => undefined);
        },
        // B4 (L2 gateway transport): route incoming P2P/relay messages.
        // Encrypted ratchet payloads arrive here already decrypted as plain
        // text. They are either: (a) receipt signals (type: delivered/read/typing/…),
        // (b) file-transfer chunks (type: file_meta/…), or (c) plain chat text.
        // Non-bot chat text is forwarded to the active chat UI via a ref so
        // ChatScreen can render it without remounting this effect.
        onMessage: async (fromFingerprint, text, updatedSession, updatedPreKeyStore) => {
          const chatId = resolveIncomingDirectChatId(fromFingerprint, peerFingerprintsRef.current);
          if (!chatId) throw new Error('Incoming P2P message has no matching direct chat record.');

          let parsed: unknown;
          try {
            parsed = JSON.parse(text);
          } catch {
            parsed = null;
          }

          const signal = parsed as { type?: string; [key: string]: unknown } | null;
          const isReceipt = signal && typeof signal.type === 'string'
            && /^(delivered|read|typing|typing_stop)$/.test(signal.type);
          const isFile = signal && typeof signal.type === 'string'
            && /^(file_meta|file_chunk|file_ack|file_resume|file_complete|file_abort)$/.test(signal.type);

          if (isReceipt && signal) {
            return {
              afterCommit: () => {
                window.dispatchEvent(
                  new CustomEvent('nova:p2p:receipt', { detail: { peerFingerprint: fromFingerprint, signal } }),
                );
              },
            };
          }
          if (isFile && signal) {
            return {
              afterCommit: () => {
                window.dispatchEvent(
                  new CustomEvent('nova:p2p:file', { detail: { peerFingerprint: fromFingerprint, message: signal } }),
                );
              },
            };
          }

          if (botsEnabled) {
            const session = getBotSession();
            if (session.isBot(chatId)) {
              // Persist the bot chat message before acknowledging durable delivery.
              await persistIncomingDirectMessageWhileLifecycleLocked(chatId, fromFingerprint, text, updatedSession, updatedPreKeyStore);
              void session.deliverMessage(chatId, {
                type: 'message',
                payload: {
                  messageId: 'p2p_' + Date.now(),
                  chat: { id: chatId, kind: 'direct' },
                  text,
                  isCommand: text.startsWith('/'),
                  command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
                  mentionsBot: false,
                  from: 'other',
                  timestamp: Date.now(),
                  language,
                },
              });
              return true;
            }
          }

          // Regular chat messages must reach the chat UI regardless of whether
          // the optional bot runtime is enabled.
          // Persist at the app/transport boundary: the matching ChatScreen
          // may not be mounted while this peer message arrives.
          await persistIncomingDirectMessageWhileLifecycleLocked(chatId, fromFingerprint, text, updatedSession, updatedPreKeyStore);
          return true;
        },
      });
      await manager.initialize();
      if (cancelled) {
        manager.close();
        return;
      }
      // Recreate in-memory peer records from the encrypted direct-chat index.
      // This lets persisted outboxes resume immediately after a cold process restart.
      await manager.resumePendingDeliveries(listDirectChats().map((chat) => chat.id));
      const activeManager = manager;
      if (!activeManager) throw new Error('P2P manager did not initialize.');
      const handleDirectChatDeleting = (event: Event) => {
        const detail = (event as CustomEvent<{
          fingerprint: string;
          prepare: Promise<void>[];
          waits: Promise<void>[];
        }>).detail;
        if (!detail || !Array.isArray(detail.prepare) || !Array.isArray(detail.waits)) return;
        detail.waits.push((async () => {
          // Block the peer transport first, so an in-flight transfer cannot
          // send another chunk while ChatScreen aborts and drains its handlers.
          await activeManager.removePeer(detail.fingerprint);
          // Stop and drain live transfer handlers, but do not delete attachment
          // or transfer records before deleteChatData commits its durable cleanup
          // job. The post-commit cleanup worker checks shared references and retries
          // safely after crashes; pre-commit deletion could orphan a live chat. 
          await Promise.all(detail.prepare);
        })());
      };
      const handleDirectChatAdded = (event: Event) => {
        const detail = (event as CustomEvent<{ fingerprint: string }>).detail;
        if (detail?.fingerprint) activeManager.allowPeer(detail.fingerprint);
      };
      window.addEventListener('nova:direct-chat-deleting', handleDirectChatDeleting);
      window.addEventListener('nova:direct-chat-added', handleDirectChatAdded);
      unsubscribeDirectChatLifecycle = () => {
        window.removeEventListener('nova:direct-chat-deleting', handleDirectChatDeleting);
        window.removeEventListener('nova:direct-chat-added', handleDirectChatAdded);
      };
      const handlePrivacyPrefsChanged = (event: Event) => {
        const detail = (event as CustomEvent<{
          webrtcRelayOnly: boolean;
          turnServers: RTCIceServer[];
        }>).detail;
        if (!detail || !manager) return;
        const currentTurnServers = detail.turnServers.length > 0
          ? detail.turnServers
          : resolveTurnServers();
        void manager.updateNetworkOptions({
          iceServers: currentTurnServers,
          icePolicy: detail.webrtcRelayOnly ? 'relay-only' : 'direct',
        });
      };
      window.addEventListener('nova:privacy-prefs-changed', handlePrivacyPrefsChanged);
      unsubscribePrivacyPrefs = () => {
        window.removeEventListener('nova:privacy-prefs-changed', handlePrivacyPrefsChanged);
      };
      const handleP2POnline = () => {
        void manager?.resumePendingDeliveries(listDirectChats().map((chat) => chat.id));
      };
      window.addEventListener('online', handleP2POnline);
      unsubscribeP2POnline = () => {
        window.removeEventListener('online', handleP2POnline);
      };
      setP2PManager(manager);
    };
    void start().catch((error) => {
      if (!cancelled) console.warn('[P2P] Startup failed:', error);
      manager?.close();
      unsubscribeDirectChatLifecycle?.();
      unsubscribeP2POnline?.();
      void transportManager?.disconnect();
      signaling?.close();
      relay?.close();
    });
    return () => {
      cancelled = true;
      manager?.close();
      void transportManager?.disconnect();
      unsubscribeCallInvite();
      unsubscribePrivacyPrefs?.();
      unsubscribeP2POnline?.();
      unsubscribeDirectChatLifecycle?.();
      signaling?.close();
      setCallSignaling(null);
      relay?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity, secureStorage, dbAvailable, isLocked, setP2PManager, onboardingDone]);

  // Auto-flush the offline message queue when connectivity returns or on a
  // periodic tick, so messages sent while offline are delivered without the
  // user having to open Settings → Join Outbox → Retry.
  useEffect(() => {
    if (!onboardingDone || !dbAvailable || !secureStorage || isLocked) return;
    const flush = async () => {
      const relay = relayRef.current;
      if (!relay) return;
      try {
        await flushOfflineQueueViaRelay(relay);
      } catch {
        /* relay flush failures are retried on the next tick */
      }
    };

    const onOnline = () => void flush();
    window.addEventListener('online', onOnline);

    const interval = window.setInterval(flush, 30_000);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(interval);
    };
  }, [onboardingDone, dbAvailable, secureStorage, isLocked]);
  const {
    stories,
    channels,
    posts,
    now,
    createStory,
    deleteStory,
    viewStory,
    toggleStoryReaction,
    createChannel,
    deleteChannel,
    setChannelSound,
    createChannelPost,
    voteChannelPoll,
    deleteChannelPost,
    editChannelPost,
    addChannelComment,
    togglePostReaction,
    pinChannelPost,
    unpinChannelPost,
    addChannelAdmin,
    removeChannelAdmin,
    toggleChannelAdmin,
    setChannelDiscussionGroup,
    toggleChannelPopular,
    toggleChannelSubscriberPrivacy,
  } = useSocialData();
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('chats');
  // Navigation history: each entry is the screen state we came from, so the
  // back button restores the previous view instead of jumping to a fixed menu.
  const [, setNavHistory] = useState<
    Array<{ screen: ScreenId; chatId: string; profileId: string; channelId: string }>
  >([]);
  const [activeChatId, setActiveChatId] = useState<string>('katie');
  const [callSignaling, setCallSignaling] = useState<P2PSignalingClient | null>(null);
  const [pendingIncomingCall, setPendingIncomingCall] = useState<{
    chatId: string;
    callId: string;
    mode: 'voice' | 'video';
    from: string;
  } | null>(null);
  const [activeProfileId, setActiveProfileId] = useState<string>('katie');
  const [activeChannelId, setActiveChannelId] = useState<string>(KYIV_CHANNEL_ID);
  // Set when a link points at one post's comments; cleared once the channel
  // screen has opened the sheet.
  const [pendingCommentsPostId, setPendingCommentsPostId] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [openBotsOnSettings, setOpenBotsOnSettings] = useState(false);
  const openBotDirectory = useCallback(() => {
    setOpenBotsOnSettings(true);
    setIsSettingsOpen(true);
  }, []);
  const handleBotsOpenHandled = useCallback(() => setOpenBotsOnSettings(false), []);
  const [pendingInvite, setPendingInvite] = useState<{ chatId: string; groupName: string } | null>(
    null,
  );
  const [pendingContactInvite, setPendingContactInvite] = useState<string | null>(null);
  const [pendingDirectInvite, setPendingDirectInvite] = useState<string | null>(null);
  const [pendingSiteHandoff, setPendingSiteHandoff] = useState<SiteHandoff | null>(null);
  const [pendingBotStart, setPendingBotStart] = useState<{ chatId: string; payload: string } | null>(null);
  const [pendingBotInstall, setPendingBotInstall] = useState<{ id: string; startPayload?: string } | null>(null);
  const handleBotInstallHandled = useCallback(() => setPendingBotInstall(null), []);
  const [activeThreadRootId, setActiveThreadRootId] = useState<string | null>(null);

  useEffect(() => {
    if (!botsEnabled || !onboardingDone || !dbAvailable || !secureStorage || isLocked) return;
    void getBotSession().ensureReady();
  }, [botsEnabled, getBotSession, onboardingDone, dbAvailable, secureStorage, isLocked]);

  // Switch bot registry to the encrypted vault once it is ready (SecurityContext
  // initializes dbInstance with the user's master key). Until then the registry
  // lives in memory and is lost on reload — acceptable for dev fixtures; real
  // bots installed via Phase B3 UI will persist once the vault is up.
  useEffect(() => {
    if (!botsEnabled || !onboardingDone || !dbAvailable || !secureStorage || isLocked) return;
    let cancelled = false;
    const waitForVault = async () => {
      while (!dbInstance.isReady() && !cancelled) {
        await new Promise((r) => setTimeout(r, 200));
      }
      if (cancelled) return;
      await getBotSession().ensureReady();
      getBotSession().switchStorage(new EncryptedBotStorage(dbInstance));
    };
    void waitForVault();
    return () => { cancelled = true; };
  }, [botsEnabled, getBotSession, onboardingDone, dbAvailable, secureStorage, isLocked]);
  const openMoviesRef = useRef<() => void>(() => {});
  const handleBotCallback = useCallback(
    (botId: string, chatId: string, messageId: string, callbackData: string) => {
      if (!botsEnabled) return false;
      if (botId === 'movie_catalog' && callbackData === 'open_catalog') {
        openMoviesRef.current();
        return true;
      }
      return getBotSession().dispatchCallback(botId, chatId, messageId, callbackData);
    },
    [botsEnabled, getBotSession],
  );
  const pendingInviteRef = useFocusTrap<HTMLDivElement>(
    Boolean(pendingInvite),
    () => setPendingInvite(null),
  );

  const foldersRef = useRef<{ openFolderModal: () => void } | null>(null);
  const handledDeepLinkRef = useRef<string | null>(null);

  const [joinNotice, setJoinNotice] = useState<JoinRequestNoticeData | null>(null);
  // The relay effect outlives screen switches, so it reads the current view
  // from a ref instead of restarting on every navigation.
  const viewRef = useRef({ screen: currentScreen, chatId: activeChatId });
  useEffect(() => {
    viewRef.current = { screen: currentScreen, chatId: activeChatId };
  }, [currentScreen, activeChatId]);

  useEffect(() => {
    if (!joinNotice) return;
    const timer = window.setTimeout(() => setJoinNotice(null), 8_000);
    return () => window.clearTimeout(timer);
  }, [joinNotice]);

  // A new GPS fix changes where the local node belongs, so recompute the
  // snapshot when one lands (the map writes it, we only listen).
  const [meshTick, setMeshTick] = useState(0);
  useEffect(() => {
    const onFix = () => setMeshTick((tick) => tick + 1);
    window.addEventListener(GPS_FIX_EVENT, onFix);
    return () => window.removeEventListener(GPS_FIX_EVENT, onFix);
  }, []);
  useEffect(() => {
    if (currentScreen !== 'mesh-map') clearLastGpsFix();
  }, [currentScreen]);

  // Relay presence (strictly opt-in): announce ourselves and refresh the list
  // of online peers so the mesh map reflects who is actually reachable right
  // now. With presence sharing off, nothing is sent and nothing is fetched.
  const [presencePeers, setPresencePeers] = useState<string[]>([]);
  const presencePrefs = loadPrivacyPrefs();
  const knownFingerprints = useMemo(() => {
    const known = new Set<string>();
    for (const chat of chatRepository.listChats()) {
      if (chat.id && chat.id !== 'me') known.add(chat.id);
    }
    return [...known];
  }, [currentScreen, isLocked]);
  useEffect(() => {
    const fingerprint = identity?.fingerprint;
    if (!onboardingDone || !dbAvailable || !secureStorage || isLocked || !fingerprint || !presencePrefs.presenceSharing) return;
    const beat = () => identity && heartbeatPresence(identity).catch(() => void 0);
    beat();
    const interval = window.setInterval(beat, 60_000);
    return () => {
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity?.fingerprint, presencePrefs.presenceSharing, presencePrefs.presenceHashing, presencePrefs.presenceTtl, onboardingDone, dbAvailable, secureStorage, isLocked]);
  useEffect(() => {
    if (isLocked || !secureStorage || !dbAvailable || currentScreen !== 'mesh-map' || !presencePrefs.presenceSharing) {
      setPresencePeers([]);
      return;
    }
    let cancelled = false;
    const refresh = async () => {
      const ids = await fetchPresence();
      const peers = await resolvePresenceIds(ids, knownFingerprints, presencePrefs.presenceHashing);
      if (!cancelled) setPresencePeers(peers);
    };
    refresh();
    const interval = window.setInterval(refresh, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentScreen, presencePrefs.presenceSharing, presencePrefs.presenceHashing, knownFingerprints, isLocked, secureStorage, dbAvailable]);

  // Real mesh map points: computed whenever the mesh-map screen mounts.
  // useMemo keyed on the screen keeps the GPS fix read out of other renders.
  const liveMesh = useMemo(
    () =>
      currentScreen === 'mesh-map'
        ? buildLiveMeshSnapshot({
            localFingerprint: identity?.fingerprint,
            onlinePeers: presencePeers,
          })
        : { nodes: [], links: [] },
    [currentScreen, identity?.fingerprint, meshTick, presencePeers],
  );


  // Join requests and admin decisions travel through a session-wide mesh relay,
  // so a request survives closing the group (or the app) before an admin sees it.
  useEffect(() => {
    const fingerprint = identity?.fingerprint;
    if (!onboardingDone || !secureStorage || !dbAvailable || isLocked || !fingerprint) return;
    const relay = new JoinRequestRelay({
      localFingerprint: fingerprint,
      // Only admins of a group record incoming requests for it.
      isAdminOf: (groupId) => isGroupAdmin(loadGroupRoles(groupId), fingerprint),
      onApplied: (applied) => {
        if (applied.kind !== 'request') return;
        const view = viewRef.current;
        // Inside that very group the chat itself already shows the request.
        if (view.screen === 'chat-katie' && view.chatId === applied.groupId) return;
        playSound('notification');
        setJoinNotice({
          groupId: applied.groupId,
          groupName:
            chatRepository.listChats().find((chat) => chat.id === applied.groupId)?.name ?? applied.groupId,
          who: applied.name || applied.fingerprint,
        });
      },
    });
    relay.start();

    // Wake up when the earliest queued job is due (its backoff expiry), not on
    // a fixed tick; an idle outbox is only polled occasionally for new work.
    let timer: number | undefined;
    let stopped = false;
    const schedule = () => {
      if (stopped) return;
      const delay = nextJoinOutboxDelay();
      const wait = delay === null ? 15_000 : Math.min(Math.max(delay, 1_000), JOIN_RETRY_MAX_MS);
      timer = window.setTimeout(() => {
        relay.flush();
        schedule();
      }, wait);
    };
    schedule();

    const flush = () => relay.flush();
    window.addEventListener('online', flush);
    window.addEventListener('focus', flush);
    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('online', flush);
      window.removeEventListener('focus', flush);
      relay.stop();
    };
  }, [identity?.fingerprint, onboardingDone, secureStorage, dbAvailable, isLocked]);

  useEffect(() => {
    applyAppTheme(readAppTheme());
    applyFontSize(readFontSize());
    try {
      const saved = localStorage.getItem('nova_accent_color') || ACCENT_COLORS.default;
      applyAccentColor(saved);
    } catch {
      applyAccentColor(ACCENT_COLORS.default);
    }
    applyContactOverrides();
  }, []);

  useEffect(() => {
    const applySystemFontScale = () => applyFontSize(readFontSize());
    window.addEventListener(SYSTEM_FONT_SCALE_EVENT, applySystemFontScale);
    return () => window.removeEventListener(SYSTEM_FONT_SCALE_EVENT, applySystemFontScale);
  }, []);

  const openAnalytics = () => {
    setIsSettingsOpen(false);
    navigate('analytics');
  };

  const openSites = () => {
    setIsSettingsOpen(false);
    navigate('sites');
  };

  const openChannel = (channelId?: string) => {
    if (typeof channelId === 'string' && channelId) {
      setActiveChannelId(channelId);
    }
    setPendingCommentsPostId(null);
    navigate('channels');
  };

  // Central navigation: push the current view onto the history stack, then
  // switch to the requested screen (updating the relevant active ids).
  const navigate = useCallback(
    (screen: ScreenId, opts?: { chatId?: string; profileId?: string; channelId?: string }) => {
      setNavHistory((h) => [
        ...h,
        { screen: currentScreen, chatId: activeChatId, profileId: activeProfileId, channelId: activeChannelId },
      ]);
      if (opts?.chatId) setActiveChatId(opts.chatId);
      if (opts?.profileId) setActiveProfileId(opts.profileId);
      if (opts?.channelId) setActiveChannelId(opts.channelId);
      setCurrentScreen(screen);
    },
    [currentScreen, activeChatId, activeProfileId, activeChannelId],
  );

  const goBack = useCallback(() => {
    setNavHistory((h) => {
      if (h.length === 0) {
        // No previous view recorded (e.g. top-level tab or deep link):
        // fall back to the chats list instead of doing nothing.
        setCurrentScreen('chats');
        return h;
      }
      const prev = h[h.length - 1];
      setActiveChatId(prev.chatId);
      setActiveProfileId(prev.profileId);
      setActiveChannelId(prev.channelId);
      setCurrentScreen(prev.screen);
      return h.slice(0, -1);
    });
  }, []);

  // Deep links are handled locally; contact invites carry one-time payloads
  // in the fragment, never in the request path or query.
  const handleTarget = useCallback(
    (target: DeepLinkTarget, link: string) => {
      if (!target || target.type === 'device-link') return;

      if (target.type === 'site-handoff') {
        setPendingSiteHandoff({ token: target.token, key: target.key });
        navigate('sites');
        return;
      }

      if (target.type === 'contact-invite') {
        setPendingContactInvite(target.code);
        navigate('anonymous');
        return;
      }

      if (target.type === 'direct-invite') {
        setPendingDirectInvite(target.fingerprint);
        return;
      }

      if (target.type === 'chat') {
        // An invite link asks first: joining a group is never silent.
        if (/(?:\?|&)invite=([a-f0-9]+)/i.test(link)) {
          const groupName =
            chatRepository.listChats().find((chat) => chat.id === target.id)?.name ?? target.id;
          setPendingInvite({ chatId: target.id, groupName });
          return;
        }
        navigate('chat-katie', { chatId: target.id });
        return;
      }
      if (target.type === 'profile') {
        navigate('profile-katie', { profileId: target.id });
        return;
      }
      if (target.type === 'bot') {
        if (!botsEnabled) return;
        // Check if bot is installed
        const session = getBotSession();
        const bot = session.listBots().find((b) => b.manifest.id === target.id);
        
        if (bot) {
          // Bot is installed - open chat and send /start if payload provided
          setPendingBotStart(target.startPayload ? { chatId: target.id, payload: target.startPayload } : null);
          navigate('chat-katie', { chatId: target.id });
        } else {
          // Bot not installed - open Settings → Bots with install prompt
          setPendingBotInstall({ id: target.id, startPayload: target.startPayload });
          setIsSettingsOpen(true);
        }
        return;
      }
      if (
        target.type === 'channel' &&
        channels.some((channel) => channel.id === target.id)
      ) {
        setActiveChannelId(target.id);
        setPendingCommentsPostId(
          target.postId && target.comments ? target.postId : null,
        );
        navigate('channel-kyiv', { channelId: target.id });
      }
    },
    [botsEnabled, channels, getBotSession, navigate],
  );

  // Deep links (`#nova://chat/<id>`, `#nova://channel/<id>`, universal links)
  // stay offline: they carry an id, not an account lookup.
  useEffect(() => {
    const applyDeepLink = () => {
      const hash = window.location.hash;
      const locationKey = window.location.pathname + window.location.search + hash;
      // `/c/<token>#<key>` handoff links carry the key in the fragment only.
      const pathMatch = /^\/c\/([A-Za-z0-9_-]{16,256})/.exec(window.location.pathname);
      const target =
        parseDeepLinkFromHash(hash) ??
        (pathMatch
          ? parseDeepLink(`nova://site-handoff/${pathMatch[1]}#${hash.replace(/^#/, '')}`)
          : parseDeepLink(window.location.href));
      if (!target || locationKey === handledDeepLinkRef.current) return;
      handledDeepLinkRef.current = locationKey;
      handleTarget(target, locationKey);
    };

    applyDeepLink();
    window.addEventListener('hashchange', applyDeepLink);
    return () => window.removeEventListener('hashchange', applyDeepLink);
  }, [handleTarget]);

  // The Tauri shells hand links to the webview instead of using a hash.
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    let lastLink: string | null = null;
    void subscribeTauriDeepLinks((target, link) => {
      if (link === lastLink) return;
      lastLink = link;
      handleTarget(target, link);
    }).then((fn) => {
      if (cancelled) fn();
      else unsubscribe = fn;
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [handleTarget]);

  // Complete contact invites only after the encrypted vault is available.
  // A link opened on the lock screen stays pending until the user unlocks.
  useEffect(() => {
    if (
      !pendingDirectInvite || !onboardingDone || !isInitialized || !dbAvailable ||
      !secureStorage || isLocked || !identity?.fingerprint || !dbInstance.isReady()
    ) return;

    let cancelled = false;
    const fingerprint = pendingDirectInvite;
    if (fingerprint === identity.fingerprint.toLowerCase()) {
      setPendingDirectInvite(null);
      navigate('profile-katie', { profileId: account.id });
      return;
    }

    void createOrGetDirectChat(fingerprint, identity.fingerprint)
      .then((chat) => {
        if (cancelled) return;
        setPendingDirectInvite(null);
        navigate('chat-katie', { chatId: chat.id });
      })
      .catch((error) => {
        if (cancelled) return;
        setPendingDirectInvite(null);
        console.warn('[Contact invite] Could not add contact from link:', error);
        navigate('chats');
      });

    return () => { cancelled = true; };
  }, [pendingDirectInvite, onboardingDone, isInitialized, dbAvailable, secureStorage, isLocked, identity?.fingerprint, account.id, navigate]);

  const handleDeleteChannel = (channelId: string) => {
    deleteChannel(channelId);
    if (channelId === activeChannelId) {
      setActiveChannelId(KYIV_CHANNEL_ID);
    }
  };

  const handleDeleteChannels = (channelIds: string[]) => {
    channelIds.forEach((channelId) => deleteChannel(channelId));
    if (channelIds.includes(activeChannelId)) {
      setActiveChannelId(KYIV_CHANNEL_ID);
    }
  };

  const handleCreateChannel = (draft: Parameters<typeof createChannel>[0]) => {
    const channel = createChannel(draft);
    setActiveChannelId(channel.id);
    return channel;
  };

  const handleToggleChannelPopular = (channelId: string) => {
    toggleChannelPopular(channelId);
  };

  const channelScreenProps = {
    channelId: activeChannelId,
    channels,
    posts,
    now,
    onCreateChannel: handleCreateChannel,
    onSelectChannel: setActiveChannelId,
    onDeleteChannel: handleDeleteChannel,
    onDeleteChannels: handleDeleteChannels,
    onCreatePost: createChannelPost,
    onVotePoll: voteChannelPoll,
    onDeletePost: deleteChannelPost,
    onEditPost: editChannelPost,
    onAddComment: addChannelComment,
    onToggleReaction: togglePostReaction,
    onPinPost: pinChannelPost,
    onUnpinPost: unpinChannelPost,
    onManageAdmins: () => {}, // Just opens the panel
    onAddAdmin: (adminId: string, isOwner = false) => addChannelAdmin(activeChannelId, adminId, isOwner),
    onRemoveAdmin: (adminId: string) => removeChannelAdmin(activeChannelId, adminId),
    onToggleAdmin: (memberId: string, makeAdmin: boolean) => toggleChannelAdmin(activeChannelId, memberId, makeAdmin),
    onSetDiscussionGroup: (discussionGroupId: string | undefined) => setChannelDiscussionGroup(activeChannelId, discussionGroupId),
    onToggleSound: setChannelSound,
    onToggleSubscriberPrivacy: toggleChannelSubscriberPrivacy,
    initialCommentsPostId: pendingCommentsPostId,
    onInitialCommentsHandled: () => setPendingCommentsPostId(null),
  };

  // Desktop Main Panel renderer
  const renderDesktopMainScreen = () => {
    switch (currentScreen) {
      case 'channels':
      case 'channel-kyiv':
        return (
          <ChannelScreen
            key={`${activeChannelId}:${pendingCommentsPostId ?? ''}`}
            {...channelScreenProps}
            onBack={goBack}
          />
        );
      case 'profile':
      case 'profile-katie':
        return (
          <ProfileScreen
            profileId={activeProfileId}
            onBack={goBack}
            onOpenChat={() => navigate('chat-katie')}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        );
      case 'movies':
      case 'movie-detail':
        return <MoviesScreen onBack={goBack} />;
      case 'analytics':
        return <AnalyticsScreen onBack={goBack} />;
      case 'sites':
        return <SitesScreen onBack={goBack} />;
      case 'mesh-map':
        return (
          <div className="w-full h-full p-4">
            <MeshMapScreen
              nodes={liveMesh.nodes}
              links={liveMesh.links}
            />
          </div>
        );
      case 'anonymous':
        return (
          <AnonymousMessengerScreen
            onBack={goBack}
            initialInvite={pendingContactInvite}
            onInviteConsumed={() => setPendingContactInvite(null)}
          />
        );
      case 'chat-katie':
      case 'chats':
      default: {
        const botId = botsEnabled && getBotSession().isBot(activeChatId) ? activeChatId : undefined;
        const botCommands = botId
          ? getBotSession().listBots().find((b) => b.manifest.id === botId)?.manifest.commands ?? []
          : [];
        return (
          <ChatScreen
            chatId={activeChatId}
            onBack={goBack}
            onOpenProfile={() => openProfile(activeChatId)}
            botId={botId}
            botCommands={botCommands}
            getBotSession={botsEnabled ? getBotSession : undefined}
            pendingBotStart={pendingBotStart}
            onBotStartSent={() => setPendingBotStart(null)}
            onBotCallback={handleBotCallback}
            sharedCallSignaling={callSignaling}
            pendingIncomingCall={pendingIncomingCall}
            onPendingIncomingCallConsumed={() => setPendingIncomingCall(null)}
            threadRootId={activeThreadRootId}
            onThreadRootChange={setActiveThreadRootId}
            onScrollToThreadMessage={(msgId) => {
              window.dispatchEvent(new CustomEvent('nova:scrollToThreadMessage', { detail: { msgId } }));
            }}
          />
        );
      }
    }
  };

  const openMovies = useCallback(() => {
    navigate('movies');
  }, [navigate]);
  openMoviesRef.current = openMovies;


  const openProfile = useCallback((profileId?: string) => {
    if (profileId) {
      navigate('profile', { profileId });
    } else {
      navigate('profile', { profileId: account.id });
    }
  }, [navigate, account.id]);

  // Mobile Single-Pane Screen renderer
  const renderMobileScreen = () => {
    switch (currentScreen) {
      case 'channels':
        if (isDesktopLayout) return null;
        return (
          <ChannelListPanel
            key="channel-list"
            channels={channels}
            activeChannelId={activeChannelId}
            onSelectChannel={openChannel}
            onCreateChannel={handleCreateChannel}
            onTogglePopular={handleToggleChannelPopular}
            onDeleteChannels={handleDeleteChannels}
            onBack={goBack}
          />
        );
      case 'channel-kyiv':
        return (
          <ChannelScreen
            key={`${activeChannelId}:${pendingCommentsPostId ?? ''}`}
            {...channelScreenProps}
            onBack={goBack}
          />
        );
      case 'chats':
        return (
          <ChatsScreen
            showGettingStartedOnMount={!isDesktopLayout}
            showPrimaryNavigation={false}
            onSelectChat={(id) => {
              navigate('chat-katie', { chatId: id });
            }}
            onOpenChannel={openChannel}
            onOpenMovies={openMovies}
            onOpenProfile={openProfile}
            onOpenAnonymous={() => navigate('anonymous')}
            onOpenSettings={() => setIsSettingsOpen(true)}
            pinEnabled={pinEnabled}
            onVerifyPin={verifyPin}
            activeChatId={activeChatId}
            activeNavTab={currentScreen === 'chats' ? 'chats' : undefined}
            stories={stories}
            channels={channels}
            localFingerprint={identity?.fingerprint}
            getBotSession={botsEnabled ? getBotSession : undefined}
            now={now}
            onCreateStory={createStory}
            onDeleteStory={deleteStory}
            onViewStory={viewStory}
            onToggleStoryReaction={toggleStoryReaction}
          />
        );
      case 'chat-katie': {
        const botId = botsEnabled && getBotSession().isBot(activeChatId) ? activeChatId : undefined;
        const botCommands = botId
          ? getBotSession().listBots().find((b) => b.manifest.id === botId)?.manifest.commands ?? []
          : [];
        return (
          <ChatScreen
            chatId={activeChatId}
            onBack={goBack}
            onOpenProfile={() => openProfile(activeChatId)}
            botId={botId}
            botCommands={botCommands}
            getBotSession={botsEnabled ? getBotSession : undefined}
            pendingBotStart={pendingBotStart}
            onBotStartSent={() => setPendingBotStart(null)}
            onBotCallback={handleBotCallback}
            sharedCallSignaling={callSignaling}
            pendingIncomingCall={pendingIncomingCall}
            onPendingIncomingCallConsumed={() => setPendingIncomingCall(null)}
          />
        );
      }
      case 'movies':
      case 'movie-detail':
        return (
          <MoviesScreen
            onBack={goBack}
          />
        );
      case 'profile':
      case 'profile-katie':
        return (
          <ProfileScreen
            profileId={activeProfileId}
            onBack={goBack}
            onOpenChat={() => navigate('chat-katie')}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        );
      case 'analytics':
        return <AnalyticsScreen onBack={goBack} />;
      case 'sites':
        return <SitesScreen onBack={goBack} />;
      case 'mesh-map':
        return (
          <div className="flex h-full w-full flex-col bg-[var(--nova-canvas)]">
            <header className="flex items-center gap-2 px-3 py-2 border-b border-[var(--nova-border-color)] shrink-0">
              <NovaTooltip label={t('common.back')}>
                <NovaIconButton
                  label={t('common.back')}
                  icon={<ArrowLeft />}
                  size={44}
                  variant="subtle"
                  onClick={goBack}
                />
              </NovaTooltip>
              <MapPin className="w-5 h-5 shrink-0 text-[var(--nova-accent-color)]" />
            <h1 className="min-w-0 truncate text-[15px] font-bold text-[var(--text-primary)]">
                {t('meshMap.title')}
              </h1>
            </header>
            <div className="flex-1 min-h-0 p-3">
              <MeshMapScreen
                nodes={liveMesh.nodes}
                links={liveMesh.links}
              />
            </div>
          </div>
        );
      case 'anonymous':
        return (
          <AnonymousMessengerScreen
            onBack={goBack}
            initialInvite={pendingContactInvite}
            onInviteConsumed={() => setPendingContactInvite(null)}
          />
        );
      default:
        return null;
    }
  };   const isDesktopChatActive = currentScreen === 'chats' || currentScreen === 'chat-katie' || currentScreen === 'anonymous';
   const isDesktopChannelActive = currentScreen === 'channel-kyiv' || currentScreen === 'channels';
   const totalUnreadChats = chatRepository.listChats().reduce((acc, chat) => acc + (isChatHidden(chat.id) ? 0 : chat.unreadCount || 0), 0);
   const totalUnreadChannels = channels.reduce((acc, channel) => acc + (channel.unreadCount || 0), 0);
  const primaryNavItems: PrimaryNavItem[] = [
    {
      key: 'chats',
      label: t('chats.title'),
      icon: NovaChatGlyph,
      active: currentScreen === 'chats',
      onClick: () => navigate('chats'),
      badge: totalUnreadChats,
    },
    {
      key: 'channels',
      label: t('channels'),
      icon: NovaChannelGlyph,
      active: currentScreen === 'channels',
      onClick: () => navigate('channels'),
      badge: totalUnreadChannels,
    },
    {
      key: 'movies',
      label: t('movies.title'),
      icon: NovaMoviesGlyph,
      active: currentScreen === 'movies' || currentScreen === 'movie-detail',
      onClick: () => navigate('movies'),
    },
    {
      key: 'profile',
      label: t('profile.title'),
      icon: NovaProfileGlyph,
      active: currentScreen === 'profile' || currentScreen === 'profile-katie',
      onClick: () => openProfile(account.id),
    },
  ];
  const showMobilePrimaryNavigation = ['chats', 'channels', 'movies', 'movie-detail', 'profile', 'profile-katie'].includes(currentScreen);

  // A fresh install has no setup record yet, so it goes through the wizard
  // instead of landing on a pre-filled "Hello, Joseph" profile.
  if (!onboardingDone) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <OnboardingWizard onDone={() => setOnboardingDone(true)} />
      </Suspense>
    );
  }

  // Existing accounts must not render chat content until encrypted storage,
  // identity and lock state have finished initializing.
  if (!isInitialized) return <ScreenFallback />;

  if (secureStorage === false) {
    return (
      <main
        data-testid="secure-storage-unavailable"
        className="flex min-h-screen min-h-[100dvh] items-center justify-center bg-[#0b0c10] px-6 py-10 text-[var(--fixed-white-100)]"
      >
        <section role="alert" className="w-full max-w-md space-y-4 rounded-3xl border border-amber-400/25 bg-[var(--fixed-white-3)] p-6">
          <h1 className="text-xl font-bold">{t('settings.secureStorageUnavailable')}</h1>
          <p className="text-sm leading-relaxed text-[var(--fixed-white-65)]">{t('settings.secureStorageUnavailableHint')}</p>
          <button
            type="button"
            className="w-full rounded-2xl border border-[var(--fixed-white-15)] bg-[var(--fixed-white-6)] px-4 py-3 text-sm font-semibold hover:bg-[var(--fixed-white-10)]"
            onClick={() => window.location.reload()}
          >
            {t('common.retry')}
          </button>
        </section>
      </main>
    );
  }

  if (dbAvailable === false && !(isLocked && pinHash)) {
    return (
      <main
        data-testid="encrypted-storage-unavailable"
        className="flex min-h-screen min-h-[100dvh] items-center justify-center bg-[#0b0c10] px-6 py-10 text-[var(--fixed-white-100)]"
      >
        <section role="alert" className="w-full max-w-md space-y-4 rounded-3xl border border-amber-400/25 bg-[var(--fixed-white-3)] p-6">
          <h1 className="text-xl font-bold">{t('settings.encryptedStorageUnavailable')}</h1>
          <p className="text-sm leading-relaxed text-[var(--fixed-white-65)]">{t('settings.secureStorageUnavailableHint')}</p>
          <button
            type="button"
            className="w-full rounded-2xl border border-[var(--fixed-white-15)] bg-[var(--fixed-white-6)] px-4 py-3 text-sm font-semibold hover:bg-[var(--fixed-white-10)]"
            onClick={() => window.location.reload()}
          >
            {t('common.retry')}
          </button>
        </section>
      </main>
    );
  }

  // If an encrypted identity exists but cannot be opened, do not create a
  // replacement profile or render chats under a new anonymous identity.
  // Route the user to explicit recovery; the wizard disables "Create".
  if (!identity) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <OnboardingWizard onDone={() => setOnboardingDone(true)} />
      </Suspense>
    );
  }

  return (
    <>
      {isLocked && pinHash ? (
        <PinLockScreen onUnlock={unlock} />
      ) : (
        <SanctionGate>
        <div className="h-screen h-[100dvh] w-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col lg:flex-row font-sans selection:bg-[var(--nova-accent-color)]/30 select-none safe-area-screen vow-design-system vow-app-bg">
      {/* ======================================================== */}
      {/* 1. DESKTOP LAYOUT (>= 768px md: breakpoint)               */}
      {/* ======================================================== */}

      {/* Left Navigation Rail (Desktop Only) */}
      <aside className="hidden lg:flex w-[72px] shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border)] flex-col items-center justify-between py-4 z-30 select-none shadow-xl">
        {/* Primary Navigation Icons */}
        <nav className="flex flex-col items-center gap-2.5 w-full px-2">
          {/* Chats tab */}
          <NovaTooltip label={t('common.chats')}>
          <button
            onClick={() => {
              setActiveChatId('katie');
              setCurrentScreen('chat-katie');
            }}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
                isDesktopChatActive
                  ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
              }`}
            title={t('common.chats')}
          >
            <MessageSquare className="w-5 h-5" />
            {isDesktopChatActive && <span className="absolute inset-0 rounded-2xl bg-[var(--nova-accent-color)]/10" aria-hidden="true" />}
            {totalUnreadChats > 0 && (
              <NovaBadge value={totalUnreadChats} max={99} variant="danger" className="absolute -top-0.5 -right-0.5" />
            )}
            {/* Active Pill Indicator on left edge */}
            {isDesktopChatActive && (
              <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
          </NovaTooltip>

          {/* Kyiv Channel tab */}
          <NovaTooltip label={t('common.channels')}>
          <button
            onClick={() => openChannel()}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
              isDesktopChannelActive
                ? 'bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
            }`}
            title={t('common.channels')}
          >
            <Radio className={`w-5 h-5 ${isDesktopChannelActive ? 'fill-[var(--nova-accent-color)]' : ''}`} />
            {totalUnreadChannels > 0 && (
              <NovaBadge value={totalUnreadChannels} max={99} variant="danger" className="absolute -top-0.5 -right-0.5" />
            )}
            {isDesktopChannelActive && (
              <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
          </NovaTooltip>

          {/* Bots entry */}
          {botsEnabled && (
            <NovaTooltip label={t('bot.title')}>
              <button
                type="button"
                data-testid="desktop-open-bots"
                aria-label={t('bot.title')}
                onClick={openBotDirectory}
                className="w-11 h-11 rounded-2xl text-[var(--text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--bg-surface-2)] flex items-center justify-center transition cursor-pointer"
                title={t('bot.title')}
              >
                <Bot className="w-5 h-5" />
              </button>
            </NovaTooltip>
          )}

          {/* Folders tab */}
          <button
            onClick={() => foldersRef.current?.openFolderModal()}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]`}
            data-testid="desktop-open-folders"
            title={t('folders')}
          >
            <Folder className="w-5 h-5" />
          </button>
      </nav>
        <div className="flex flex-col items-center gap-2">
          {/* Settings Trigger (language switch moved into Settings) */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-11 h-11 rounded-2xl text-[var(--text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--bg-surface-2)] flex items-center justify-center transition cursor-pointer"
            title={t('settings.title')}
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* User Avatar with Status indicator */}
          <button
            onClick={() => openProfile(account.id)}
            className="w-10 h-10 rounded-full border border-[var(--border-strong)] overflow-hidden relative cursor-pointer active:scale-95 transition hover:ring-2 hover:ring-[var(--nova-accent-color)]/60 group"
            title={`${account.displayName} (Online)`}
          >
            {account.avatar && !avatarLoadFailed && (
              <LazyMedia
                src={account.avatar}
                alt={account.displayName}
                eager
                className="w-full h-full object-cover"
                onError={() => {
                  setAvatarLoadFailed(true);
                }}
              />
            )}
            {(!account.avatar || avatarLoadFailed) && (
              <div className="w-full h-full bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-bold text-xs flex items-center justify-center">
                {account.displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
            {premium && (
              <span
                data-testid="premium-crown"
                aria-label={t('premium.active')}
                title={t('premium.active')}
                className="absolute top-1 right-1 text-amber-300 drop-shadow"
              >
                <Crown className="w-3 h-3" />
              </span>
            )}
            {/* Online Green Beacon */}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[var(--online)] ring-2 ring-[var(--bg-surface)]" />
          </button>
        </div>
      </aside>

      {/* Left Column (Desktop Only) */}
      <section className="hidden lg:flex w-[380px] xl:w-[410px] shrink-0 border-r border-[var(--nova-border-color)] bg-[var(--nova-canvas)] h-full flex-col overflow-hidden relative">
        {/* ChatsScreen stays mounted so the Folders button in the rail always
            has a live ref (it used to go dead on the Channels screen). */}
        <ChatsScreen
          ref={foldersRef}
          showGettingStartedOnMount={isDesktopLayout}
          showPrimaryNavigation={false}
          onSelectChat={(id) => {
            navigate('chat-katie', { chatId: id });
          }}
          onOpenChannel={openChannel}
          onOpenMovies={openMovies}
          onOpenProfile={() => openProfile(account.id)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenAnonymous={() => navigate('anonymous')}
          pinEnabled={pinEnabled}
          onVerifyPin={verifyPin}
          activeChatId={activeChatId}
          activeNavTab={currentScreen === 'chats' ? 'chats' : undefined}
          stories={stories}
          channels={channels}
          localFingerprint={identity?.fingerprint}
          getBotSession={botsEnabled ? getBotSession : undefined}
          now={now}
          onCreateStory={createStory}
          onDeleteStory={deleteStory}
          onViewStory={viewStory}
          onToggleStoryReaction={toggleStoryReaction}
        />
        {isDesktopChannelActive && isDesktopLayout && (
          <div className="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">
            <ChannelListPanel
              channels={channels}
              activeChannelId={activeChannelId}
              onSelectChannel={openChannel}
              onCreateChannel={handleCreateChannel}
              onTogglePopular={handleToggleChannelPopular}
              onDeleteChannels={handleDeleteChannels}
            />
          </div>
        )}
      </section>

      {/* Right Main Content Stage (Desktop Only) */}
      <main className="hidden lg:flex flex-1 min-w-0 h-full overflow-hidden bg-[#090a0e] flex-col relative">
        <Suspense fallback={<ScreenFallback />}>{renderDesktopMainScreen()}</Suspense>
      </main>

      {/* Thread Sidebar (Desktop Only) - appears when thread is open in chat */}
      {(currentScreen === 'chat-katie' || currentScreen === 'chats') && activeThreadRootId && (
        <ThreadSidebar
          threadRootId={activeThreadRootId}
          chatId={activeChatId}
          onClose={() => setActiveThreadRootId(null)}
          onScrollToMessage={(msgId) => {
            window.dispatchEvent(new CustomEvent('nova:scrollToThreadMessage', { detail: { msgId } }));
          }}
          profile={chatRepository.getProfile(activeChatId)}
          isOwnProfile={activeChatId === account.id}
          accountDisplayName={account.displayName}
          accountAvatar={account.avatar}
        />
      )}

      {/* ======================================================== */}
      {/* 2. MOBILE VIEW (< 768px md: breakpoint)                   */}
      {/* ======================================================== */}
        <div className="flex-1 w-full h-full lg:hidden overflow-hidden flex flex-col relative bg-[var(--bg-app)]">
        <Suspense fallback={<ScreenFallback />}>{renderMobileScreen()}</Suspense>
        {showMobilePrimaryNavigation && <PrimaryNavigation items={primaryNavItems} />}
      </div>



      <JoinRequestNotice
        notice={joinNotice}
        onDismiss={() => setJoinNotice(null)}
        onOpen={(groupId) => {
          navigate('chat-katie', { chatId: groupId });
          setJoinNotice(null);
        }}
      />

      {pendingInvite && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setPendingInvite(null)}
        >
          <div
            ref={pendingInviteRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('chat.joinTitle')}
            data-testid="join-group-dialog"
            className="w-full max-w-sm bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-3xl shadow-2xl shadow-black/80 p-5 space-y-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)]/15 border border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)]">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-[var(--nova-text-primary)] truncate">
                  {pendingInvite.groupName}
                </h3>
                <p className="text-[11px] text-[var(--nova-text-muted)]">{t('chat.joinTitle')}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[var(--nova-text-secondary)]">
              {t('chat.joinPrompt', { group: pendingInvite.groupName })}
            </p>
            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={() => setPendingInvite(null)}
                className="px-3 py-2 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-xs font-semibold text-[var(--nova-text-secondary)] transition cursor-pointer"
              >
                {t('chat.joinDecline')}
              </button>
              <button
                type="button"
                onClick={() => {
                  // Joining is a request, not membership: an admin has to approve it.
                  markJoinPending(pendingInvite.chatId);
                  navigate('chat-katie', { chatId: pendingInvite.chatId });
                  setPendingInvite(null);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-xs font-semibold text-[var(--fixed-white-100)] transition cursor-pointer"
              >
                {t('chat.joinAccept')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* App Settings Modal (language switch lives here) */}
      <Suspense fallback={<ScreenFallback />}>
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => {
            setIsSettingsOpen(false);
            setOpenBotsOnSettings(false);
          }}
          onOpenAnalytics={openAnalytics}
          onOpenSites={openSites}
          getBotSession={botsEnabled ? getBotSession : undefined}
          openBotsOnOpen={openBotsOnSettings}
          onBotsOpenHandled={handleBotsOpenHandled}
          pendingBotInstall={pendingBotInstall}
          onBotInstallHandled={handleBotInstallHandled}
          onOpenBotChat={(botId) => {
            setIsSettingsOpen(false);
            setOpenBotsOnSettings(false);
            setPendingBotStart({ chatId: botId, payload: '' });
            navigate('chat-katie', { chatId: botId });
          }}
          onOpenMeshMap={() => navigate('mesh-map')}
        />
      </Suspense>

        </div>
        </SanctionGate>
      )}
    </>
  );
}
