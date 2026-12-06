import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { installGlobalErrorHandler } from './lib/logging/errorHandler';
import { logger } from './lib/logging/logger';
import { localAnalytics } from './lib/analytics/localAnalytics';
import { useTauriTray, useNativeNotifications } from './hooks/useTauriTray';
import {
  IconRadio as Radio,
  IconSettings as Settings,
  IconFolder as Folder,
  IconUsers as Users,
  IconMapPin as MapPin,
  IconArrowLeft as ArrowLeft,
  IconCrown as Crown,
  IconMessageCircle as MessageSquare,
} from '@tabler/icons-react';
import {
  NovaIconButton,
  NovaTooltip,
  NovaBadge,
  Typography} from './lib/ui';
import { useFocusVisible } from './lib/accessibility';
import { TOUCH_TARGET, ICON_SIZE } from './lib/ui/designTokens';
import { initPrefetching } from './lib/network';
import { ChannelListPanel } from './components/ChannelListPanel';
import { LazyMedia } from './components/LazyMedia';
import { JoinRequestNotice, type JoinRequestNoticeData } from './components/JoinRequestNotice';
import { PinLockScreen } from './components/PinLockScreen';
import { SanctionGate } from './components/SanctionGate';
import { EncryptedBotStorage, NOVA_BOTS } from './lib/bots/runtime';
import { dbInstance } from './lib/storage/db';
import { botSession } from './lib/bots/session';
import { ThreadSidebar } from './components/ThreadSidebar';
import { BottomNav } from './components/BottomNav';
import { KeepAlive, useSeenScreens } from './components/KeepAlive';
import SkipLink from './components/SkipLink';
import { DoodleBackground } from './components/DoodleBackground';
import type { WallpaperId } from './data/wallpapers';
import { useSettings } from './context/SettingsContext';

// Extracted components for better code splitting and maintainability
import { ScreenFallback } from './components/ui/ScreenFallback';
import { PanelErrorBoundary } from './components/ui/PanelErrorBoundary';
import { UserAvatarButton } from './components/ui/UserAvatarButton';
import { DesktopNavigationRail } from './components/layout/DesktopNavigationRail';
import { DesktopLeftColumn } from './components/layout/DesktopLeftColumn';
import { DesktopMainContent } from './components/layout/DesktopMainContent';
import { DesktopScreenRenderer } from './components/layout/DesktopScreenRenderer';
import { MobileScreenRenderer } from './components/layout/MobileScreenRenderer';
import { MobileView } from './components/layout/MobileView';
import { PendingInviteDialog } from './components/dialogs/PendingInviteDialog';
import { SettingsModalWrapper } from './components/dialogs/SettingsModalWrapper';
import { PremiumCheckoutModal } from './components/dialogs/PremiumCheckoutModal';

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
  import('./components/ProfileScreen').then((m) => ({ default: m.ProfileScreen })),
);
const AnalyticsScreen = lazy(() =>
  import('./components/AnalyticsScreen').then((m) => ({ default: m.AnalyticsScreen })),
);
const MeshMapScreen = lazy(() =>
  import('./components/MeshMap').then((m) => ({ default: m.MeshMap })),
);
const SettingsModalOptimized = lazy(() =>
  import('./components/SettingsModalOptimized').then((m) => ({ default: m.SettingsModalOptimized })),
);
const AnonymousMessengerScreen = lazy(() =>
  import('./components/AnonymousMessengerScreen').then((m) => ({ default: m.AnonymousMessengerScreen })),
);
const SitesScreen = lazy(() =>
  import('./features/sites/SitesScreen').then((m) => ({ default: m.default })),
);
const SavedMessagesScreen = lazy(() =>
  import('./components/SavedMessagesScreen').then((m) => ({ default: m.SavedMessagesScreen })),
);
const RewardsScreen = lazy(() =>
  import('./components/RewardsScreen').then((m) => ({ default: m.RewardsScreen })),
);
const DocumentsScreen = lazy(() =>
  import('./components/collab/DocumentsScreen').then((m) => ({ default: m.DocumentsScreen })),
);
const CryptoCheckoutModal = lazy(() =>
  import('./components/CryptoCheckoutModal').then((m) => ({ default: m.CryptoCheckoutModal })),
);

import { useLanguage } from './context/LanguageContext';
import { useAccount } from './hooks/useAccount';
import { ACTIVE_ACCOUNT_CHANGED_EVENT } from './lib/account/multiAccount';
import { useSecurity } from './hooks/useSecurity';
import { P2PManager } from './lib/p2p/p2pManager';
import { P2PSignalingClient } from './lib/p2p/signaling';
import { resolveSignalingUrl } from './lib/p2p/signalingConfig';
import { identityPrivateKeys } from './lib/crypto/identity';
import { bufferToBase64 } from './lib/crypto/aes';
import { observePeerKey } from './lib/security/peerKeyJournal';
import { MeshRelay } from './lib/p2p/relay';
import { TransportManager } from './lib/network/TransportManager';
import type { TransportBackend } from './lib/network/TransportManager';
import { isPremium } from './lib/premium';
import { useSocialData } from './hooks/useSocialData';
import { useChannelGrantDaemon } from './hooks/useChannelGrantDaemon';
import { useUnreadCounters } from './hooks/useUnreadCounters';
import { KYIV_CHANNEL_ID } from './lib/social/store';
import {
  ACCENT_COLORS,
  applyAccentColor,
  applyAppTheme,
  applyFontSize,
  readAppTheme,

  readFontSize} from './lib/ui/appearance';
import { parseDeepLinkFromHash, parseDeepLink, type DeepLinkTarget } from './lib/network/deepLinks';
import { subscribeTauriDeepLinks } from './lib/network/tauriDeepLinks';
import { playSound } from './lib/notifications/sounds';
import { buildLiveMeshSnapshot, clearLastGpsFix } from './lib/p2p/meshMapNodes';
import { heartbeatPresence, fetchPresence, resolvePresenceIds } from './lib/p2p/presence';
import { loadPrivacyPrefs } from './lib/network/privacyMode';
import { flushOfflineQueueViaRelay } from './lib/network/offlineRelay';
import { markJoinPending } from './lib/social/groupJoinRequests';
import { applyContactOverrides } from './lib/contacts/contactOverrides';
import { isGroupAdmin, loadGroupRoles } from './lib/social/groupRoles';
import {
  JOIN_RETRY_MAX_MS,
  JoinRequestRelay,
  nextJoinOutboxDelay} from './lib/social/joinRequestRelay';
import { MOCK_CHATS, CONTACT_PROFILES } from './data/mockMessengerData';
import { isOnboardingComplete } from './lib/onboarding';
import { useFocusTrap } from './lib/ui/useFocusTrap';
import { ScreenSkeleton } from './lib/ui/Skeleton';
import { BotSessionProvider } from './context/BotSessionContext';
import { useBotInstall } from './context/BotInstallContext';
import {
  screenForBottomTab,
  type BottomTab,
  type ScreenId} from './types/navigation';

const OnboardingWizard = lazy(() =>
  import('./components/AnonymousOnboardingWizard').then((m) => ({ default: m.default })),
);

export default function App() {
  // Install global error handler for production
  useEffect(() => {
    installGlobalErrorHandler();
    logger.info('[App] initialized', { env: import.meta.env.DEV ? 'dev' : 'prod' });
  }, []);

  // Whisper model is loaded on first voice note instead of on boot, to avoid
  // pulling the ~1 MB runtime and 40 MB weights during startup.
  const { t, language } = useLanguage();
  const { account } = useAccount();
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const { isLocked, pinHash, unlock, identity, isInitialized, setP2PManager, peerFingerprintsByChat } = useSecurity();
  const { state: settingsState } = useSettings();
  const wallpaperId = (settingsState?.app?.wallpaperId as WallpaperId) ?? 'neon-nebula';
  const wallpaperIntensity = settingsState?.app?.wallpaperIntensity ?? 70;
  const premium = isPremium();

  // Bots track (docs/bots-roadmap.md §B2): one session per app lifetime.
  // With VITE_NOVA_BOTS=false the UI never receives a session, so the feature
  // is absent rather than merely inert.
  const botsEnabled = NOVA_BOTS;
  useFocusVisible();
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

  // Auto-flush the offline message queue when connectivity returns or on a
  // periodic tick, so messages sent while offline are delivered without the
  // user having to open Settings → Join Outbox → Retry.
  useEffect(() => {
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
  }, []);

  // Initialize default collectible gift series on first run (legacy mode without signatures)
  useEffect(() => {
    const initCollectibles = async () => {
      try {
        const { initializeDefaultSeries } = await import('./lib/collectibleGifts');
        await initializeDefaultSeries();
      } catch (err) {
        logger.warn('[App] Failed to initialize default collectible series', err);
      }
    };
    void initCollectibles();
  }, []);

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
  // Paid channels owned by this device: their pending entitlements can only be
  // granted while the author is online, so the daemon runs with the app open.
  const ownedPaidChannelIds = useMemo(
    () => channels.filter((channel) => channel.isOwned && channel.access === 'paid').map((channel) => channel.id),
    [channels],
  );
  useChannelGrantDaemon(ownedPaidChannelIds);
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
  // Mobile has a single pane, so the Channels tab needs its own level: the
  // channel list is shown first, and a channel feed only after one is picked.
  const [mobileChannelListOpen, setMobileChannelListOpen] = useState(true);
  // Set when a link points at one post's comments; cleared once the channel
  // screen has opened the sheet.
  const [pendingCommentsPostId, setPendingCommentsPostId] = useState<string | null>(null);
  // Bottom navigation active tab for mobile
  const [activeBottomTab, setActiveBottomTab] = useState<BottomTab>('chats');
  // One-handed FAB side, persisted across reloads.


  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(() => isOnboardingComplete());
  const [pendingInvite, setPendingInvite] = useState<{ chatId: string; groupName: string } | null>(
    null,
  );
  const [pendingContactInvite, setPendingContactInvite] = useState<string | null>(null);
  const [pendingBotStart, setPendingBotStart] = useState<{ chatId: string; payload: string } | null>(null);
  const { pendingBotInstall, setPendingBotInstall } = useBotInstall();
  const [activeThreadRootId, setActiveThreadRootId] = useState<string | null>(null);

  useEffect(() => {
    if (!botsEnabled) return;
    void getBotSession().ensureReady();
  }, [botsEnabled, getBotSession]);

  // Switch bot registry to the encrypted vault once it is ready (SecurityContext
  // initializes dbInstance with the user's master key). Until then the registry
  // lives in memory and is lost on reload — acceptable for dev fixtures; real
  // bots installed via Phase B3 UI will persist once the vault is up.
  useEffect(() => {
    if (!botsEnabled) return;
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
  }, [botsEnabled, getBotSession]);
  const handleBotCallback = useCallback(
    (botId: string, chatId: string, messageId: string, callbackData: string) => {
      if (!botsEnabled) return false;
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
    for (const chat of MOCK_CHATS) {
      if (chat.id && chat.id !== 'me') known.add(chat.id);
    }
    return [...known];
  }, []);
  useEffect(() => {
    const fingerprint = identity?.fingerprint;
    if (!fingerprint || !presencePrefs.presenceSharing) return;
    const beat = () => heartbeatPresence(fingerprint, fetch, { identity }).catch(() => void 0);
    beat();
    const interval = window.setInterval(beat, 60_000);
    return () => {
      window.clearInterval(interval);
    };
  }, [identity, presencePrefs.presenceSharing, presencePrefs.presenceHashing, presencePrefs.presenceTtl]);
  useEffect(() => {
    if (currentScreen !== 'mesh-map' || !presencePrefs.presenceSharing) {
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
  }, [currentScreen, presencePrefs.presenceSharing, presencePrefs.presenceHashing, knownFingerprints]);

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
    [currentScreen, identity?.fingerprint, presencePeers],
  );


  // Join requests and admin decisions travel through a session-wide mesh relay,
  // so a request survives closing the group (or the app) before an admin sees it.
  useEffect(() => {
    const fingerprint = identity?.fingerprint;
    if (!fingerprint) return;
    const relay = new JoinRequestRelay({
      localFingerprint: fingerprint,
      // Only admins of a group record incoming requests for it.
      isAdminOf: (groupId) => isGroupAdmin(loadGroupRoles(groupId), fingerprint),
      onApplied: (applied) => {
        if (applied.kind !== 'request') return;
        const view = viewRef.current;
        // Inside that very group the chat itself already shows the request.
        if (view.screen === 'chat' && view.chatId === applied.groupId) return;
        playSound('notification');
        setJoinNotice({
          groupId: applied.groupId,
          groupName:
            MOCK_CHATS.find((chat) => chat.id === applied.groupId)?.name ?? applied.groupId,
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
  }, [identity?.fingerprint]);

  useEffect(() => {
    // Use SettingsContext state as single source of truth for theme
    const theme = settingsState?.app?.appTheme || readAppTheme();
    applyAppTheme(theme);
    applyFontSize(readFontSize());
    const saved = settingsState?.app?.accentColor || ACCENT_COLORS.default;
    applyAccentColor(saved);
    applyContactOverrides();
  }, [settingsState]);

  // Initialize prefetching based on current route
  useEffect(() => {
    initPrefetching(window.location.pathname);
  }, []);

  // Follow a switch to another local account. The active profile (history,
  // drafts, encryption journal, folders) is read from localStorage on read, so
  // dropping the in-memory caches leaves no room for one account's state to
  // leak into another's; a reload then rebuilds everything from the new id.
  useEffect(() => {
    const onAccountChanged = () => {
      // A full reload is the only way to guarantee no in-memory state (P2P
      // manager, bot session, caches) survives into the other account.
      window.location.reload();
    };
    window.addEventListener(ACTIVE_ACCOUNT_CHANGED_EVENT, onAccountChanged);
    return () => window.removeEventListener(ACTIVE_ACCOUNT_CHANGED_EVENT, onAccountChanged);
  }, []);

  const openProfile = (profileId: string) => {
    navigate('profile', { profileId });
  };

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
      setMobileChannelListOpen(false);
    } else {
      // The Channels tab opens the list; picking a channel opens its feed.
      setMobileChannelListOpen(true);
    }
    setPendingCommentsPostId(null);
    navigate('channel');
  };

  // Central navigation: push the current view onto the history stack, then
  // switch to the requested screen (updating the relevant active ids).
  const navigate = useCallback(
    (screen: ScreenId, params?: any) => {
      setNavHistory((h) => [
        ...h,
        { screen: currentScreen, chatId: activeChatId, profileId: activeProfileId, channelId: activeChannelId },
      ]);
      if (params?.chatId) setActiveChatId(params.chatId);
      if (params?.profileId) setActiveProfileId(params.profileId);
      if (params?.channelId) setActiveChannelId(params.channelId);
      setCurrentScreen(screen);

      // Update bottom nav tab for mobile when navigating to main tabs
      if (screen === 'chats' || screen === 'chat') setActiveBottomTab('chats');
      else if (screen === 'channel') setActiveBottomTab('channels');
      else if (screen === 'anonymous' || screen === 'contacts') setActiveBottomTab('contacts');
      else if (screen === 'profile') setActiveBottomTab('profile');
      else if (screen === 'saved') setActiveBottomTab('saved');
      else if (screen === 'documents') setActiveBottomTab('saved');
      else if (screen === 'sites' || screen === 'analytics' || screen === 'mesh-map') {
        // These open as modals/full screens, keep current tab
      }
    },
    [currentScreen, activeChatId, activeProfileId, activeChannelId],
  );

  const goBack = useCallback(() => {
    setNavHistory((h) => {
      if (h.length === 0) {
        // No previous view recorded (e.g. top-level tab or deep link):
        // fall back to the chats list instead of doing nothing.
        setCurrentScreen('chats');
        setActiveBottomTab('chats');
        return h;
      }
      const prev = h[h.length - 1];
      if (!prev) return h;
      setActiveChatId(prev.chatId);
      setActiveProfileId(prev.profileId);
      setActiveChannelId(prev.channelId);
      setCurrentScreen(prev.screen);
      // Keep mobile bottom nav in sync with the restored screen.
      if (prev.screen === 'chats' || prev.screen === 'chat') setActiveBottomTab('chats');
      else if (prev.screen === 'channel') setActiveBottomTab('channels');
      else if (prev.screen === 'anonymous' || prev.screen === 'contacts') setActiveBottomTab('contacts');
      else if (prev.screen === 'profile') setActiveBottomTab('profile');
      else if (prev.screen === 'saved' || prev.screen === 'documents') setActiveBottomTab('saved');
      return h.slice(0, -1);
    });
  }, []);

  // Wire the real P2P transport once the local identity is available. The
  // signaling client uses the configured WebSocket endpoint when available;
  // without one it falls back to the in-page BroadcastChannel bus (same
  // browser/tabs only), which is not a remote transport.
useEffect(() => {
    if (!identity || !setP2PManager) return;
    let manager: P2PManager | null = null;
    let signaling: P2PSignalingClient | null = null;
    let relay: MeshRelay | null = null;
    const transportManagerRef = { current: null as TransportManager | null };
    let unsubscribeCallInvite: (() => void) | null = null;
    const start = async () => {
      signaling = new P2PSignalingClient({
        url: resolveSignalingUrl(),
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
        if (viewRef.current.chatId !== chatId || viewRef.current.screen !== 'chat') {
          navigate('chat', { chatId });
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

      const transportManagerInstance = new TransportManager({
        backends: [meshBackend],
        autoProbeInterval: 30_000,
        probeTimeout: 5_000,
        failoverThreshold: 3,
      });
      await transportManagerInstance.connect();
      transportManagerRef.current = transportManagerInstance;

      manager = new P2PManager({ 
        identity, 
        signaling, 
        relay,
        transportManager: transportManagerRef.current,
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
        onMessage: (fromFingerprint, text) => {
          const chatId = Object.entries(peerFingerprintsRef.current)
            .find(([, fp]) => fp === fromFingerprint)?.[0];
          if (!chatId) return;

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
            window.dispatchEvent(new CustomEvent('nova:p2p:receipt', { detail: { signal } }));
            return;
          }
          if (isFile && signal) {
            window.dispatchEvent(new CustomEvent('nova:p2p:file', { detail: { peerFingerprint: fromFingerprint, message: signal } }));
            return;
          }

          if (!botsEnabled) return;
          const session = getBotSession();
          if (session.isBot(chatId)) {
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
            return;
          }

          // Regular chat message for a human contact: broadcast to chat UI.
          window.dispatchEvent(new CustomEvent('nova:p2p:message', {
            detail: { chatId, fromFingerprint, text },
          }));
        },
      });
      await manager.initialize();
      setP2PManager(manager);
    };
    void start();
return () => {
      manager?.close();
      (transportManagerRef.current as any)?.disconnect?.();
      unsubscribeCallInvite?.();
      signaling?.close();
      setCallSignaling(null);
      relay?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity, setP2PManager]);

  // Deep links are handled locally; contact invites carry one-time payloads
  // in the fragment, never in the request path or query.
  const handleTarget = useCallback(
    (target: DeepLinkTarget, link: string) => {
      if (!target || target.type === 'device-link') return;

      // Handle referral deep link - store referrer code for later use
      if (target.type === 'referral') {
        try {
          localStorage.setItem('nova_referrer_code', target.code);
          // Track referral in analytics if consented
          const consent = localStorage.getItem('nova_analytics_consent');
          if (consent === 'true') {
            logger.debug('[Analytics] Referral received:', target.code);
          }
        } catch { /* ignore */ }
        // Don't navigate - just store the referrer
        return;
      }

      if (target.type === 'site-handoff') {
        navigate('sites');
        return;
      }

      if (target.type === 'contact-invite') {
        setPendingContactInvite(target.code);
        navigate('anonymous');
        return;
      }

      if (target.type === 'chat') {
        // An invite link asks first: joining a group is never silent.
        if (/(?:\?|&)invite=([a-f0-9]+)/i.test(link)) {
          const groupName =
            MOCK_CHATS.find((chat) => chat.id === target.id)?.name ?? target.id;
          setPendingInvite({ chatId: target.id, groupName });
          return;
        }
        navigate('chat', { chatId: target.id });
        return;
      }
      if (target.type === 'profile') {
        navigate('profile', { profileId: target.id });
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
          navigate('chat', { chatId: target.id });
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
        setMobileChannelListOpen(false);
        setPendingCommentsPostId(
          target.postId && target.comments ? target.postId : null,
        );
        navigate('channel', { channelId: target.id });
      }
    },
    [botsEnabled, channels, getBotSession, navigate],
  );

  // Deep links (`#nova://chat/<id>`, `#nova://channel/<id>`, universal links)
  // stay offline: they carry an id, not an account lookup.
  useEffect(() => {
    const applyDeepLink = () => {
      const hash = window.location.hash;
      const locationKey = window.location.pathname + hash;
      // `/c/<token>#<key>` handoff links carry the key in the fragment only.
      const pathMatch = /^\/c\/([A-Za-z0-9_-]{16,256})/.exec(window.location.pathname);
      const target =
        parseDeepLinkFromHash(hash) ??
        (pathMatch
          ? parseDeepLink(`nova://site-handoff/${pathMatch[1]}#${hash.replace(/^#/, '')}`)
          : null);
      if (!target) return;
      // Only mark as handled if we successfully processed it (channels loaded, etc.)
      // This allows retry when channels load asynchronously
      if (locationKey === handledDeepLinkRef.current) return;
      handleTarget(target, locationKey);
      // Only mark as handled after successful processing
      handledDeepLinkRef.current = locationKey;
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
    onBack: goBack,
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
    localFingerprint: identity?.fingerprint ?? null,
    onChannelJoinRequest: (channelId: string) => {
      // Owner-side request handling lives in localStorage; nothing to relay.
      void channelId;
    },
  };

  // Desktop main stage.
  //
  // Each screen is mounted the first time it is visited and then only toggled
  // between visible and hidden (see KeepAlive). ChatScreen/ChannelScreen are
  // thousands of lines with dozens of effects, so returning to them used to
  // cost a remount plus a full layout pass; now it is a style change.
  const desktopScreenSlot: ScreenId = currentScreen === 'chats' ? 'chat' : currentScreen;
  const desktopScreenSlots = useSeenScreens<ScreenId>(desktopScreenSlot, ['chat']);

  // Mobile single-pane navigation. It follows the same keep-alive contract as
  // the desktop stage: a tab is mounted on its first visit and then shown or
  // hidden, so moving between tabs does not remount the screen underneath.
  const mobileScreen = screenForBottomTab(activeBottomTab);
  const mobileChannelListVisible =
    mobileScreen === 'channel' && (mobileChannelListOpen || !activeChannelId);
  const mobileScreenSlot: string =
    currentScreen === 'chat'
      ? 'chat'
      : mobileScreen === 'channel'
        ? mobileChannelListVisible
          ? 'channel-list'
          : 'channel'
        : mobileScreen === 'anonymous'
          ? 'contacts'
          : mobileScreen;
  const mobileScreenSlots = useSeenScreens<string>(mobileScreenSlot, ['chats']);
  const isDesktopChatActive = currentScreen === 'chats' || currentScreen === 'chat' || currentScreen === 'anonymous';
  const isDesktopChannelActive = currentScreen === 'channel';
  const isDesktopContactsActive = currentScreen === 'contacts';
  
  const { getTotal: getTotalUnreadContacts } = useUnreadCounters();
  
  const totalUnreadChats = MOCK_CHATS.reduce((acc, chat) => acc + (chat.unreadCount || 0), 0);
  const totalUnreadChannels = channels.reduce((acc, channel) => acc + (channel.unreadCount || 0), 0);
  const totalUnreadContacts = getTotalUnreadContacts();
  const totalUnread = totalUnreadChats + totalUnreadChannels + totalUnreadContacts;

  // Tauri tray integration for unread badge and native notifications
  useTauriTray(() => totalUnread);
  
  // Native notifications for new messages
  const { notifyNewMessage, notifyMention } = useNativeNotifications();

  // Sync unread counts from MOCK_CHATS to unread counters store
  const { set: setUnreadCount } = useUnreadCounters();
  useEffect(() => {
    MOCK_CHATS.forEach((chat) => {
      if (chat.type === 'direct' && chat.unreadCount) {
        setUnreadCount(chat.id, chat.unreadCount);
      }
    });
  }, [setUnreadCount, MOCK_CHATS]);

  // A fresh install has no setup record yet, so it goes through the wizard
  // instead of landing on a pre-filled "Hello, Joseph" profile.
  const [forceRender, setForceRender] = useState(false);
  useEffect(() => {
    if (!isInitialized) {
      const timer = setTimeout(() => setForceRender(true), 5000);
      return () => clearTimeout(timer);
    }
  }, [isInitialized]);

  if (!onboardingDone) {
    if (isInitialized === false && !forceRender) return <ScreenFallback />;
    return (
      <Suspense fallback={<ScreenFallback />}>
        <OnboardingWizard onDone={() => setOnboardingDone(true)} />
      </Suspense>
    );
  }

  return (
    <BotSessionProvider getBotSession={getBotSession}>
        <ErrorBoundary>
          <>
        {isLocked && pinHash ? (
        <PinLockScreen onUnlock={unlock} />
      ) : (
        <SanctionGate>
        <SkipLink />
        <div className="h-screen h-[100dvh] w-screen overflow-hidden bg-transparent text-[var(--nova-text-primary)] flex flex-col lg:flex-row font-sans selection:bg-[var(--nova-accent-color)]/30 select-none safe-area-screen relative">
          <DoodleBackground
            wallpaperId={wallpaperId}
            intensity={wallpaperIntensity}
            aria-hidden="true"
          />
      {/* ======================================================== */}
      {/* 1. DESKTOP LAYOUT (>= 768px md: breakpoint)               */}
      {/* ======================================================== */}

      {/* Left Navigation Rail (Desktop Only) */}
      <DesktopNavigationRail
        isDesktopChatActive={isDesktopChatActive}
        isDesktopChannelActive={isDesktopChannelActive}
        isDesktopContactsActive={isDesktopContactsActive}
        totalUnreadChats={totalUnreadChats}
        totalUnreadChannels={totalUnreadChannels}
        totalUnreadContacts={totalUnreadContacts}
        account={account}
        premium={premium}
        avatarLoadFailed={avatarLoadFailed}
        setAvatarLoadFailed={setAvatarLoadFailed}
        foldersRef={foldersRef}
        onChatClick={() => {
          setActiveChatId('katie');
          setCurrentScreen('chat');
        }}
        onChannelClick={openChannel}
        onFoldersClick={() => foldersRef.current?.openFolderModal()}
        onContactsClick={() => navigate('contacts')}
        onSettingsClick={() => setIsSettingsOpen(true)}
        onProfileClick={() => openProfile(account.id)}
        t={t}
      />

      {/* Left Column (Desktop Only) */}
      <DesktopLeftColumn
        foldersRef={foldersRef}
        isDesktopChannelActive={isDesktopChannelActive}
        activeChatId={activeChatId}
        navigate={navigate}
        openChannel={openChannel}
        setIsSettingsOpen={setIsSettingsOpen}
        setIsPremiumOpen={setIsPremiumOpen}
        stories={stories}
        channels={channels}
        localFingerprint={identity?.fingerprint}
        getBotSession={botsEnabled ? getBotSession : undefined}
        now={now}
        onCreateStory={createStory}
        onDeleteStory={deleteStory}
        onViewStory={viewStory}
        onToggleStoryReaction={toggleStoryReaction}
        handleCreateChannel={handleCreateChannel}
        handleToggleChannelPopular={handleToggleChannelPopular}
        handleDeleteChannels={handleDeleteChannels}
      />

      {/* Right Main Content Stage (Desktop Only) */}
      <DesktopMainContent
        desktopScreenSlots={desktopScreenSlots}
        desktopScreenSlot={desktopScreenSlot}
        activeThreadRootId={activeThreadRootId}
        currentScreen={currentScreen}
        activeChatId={activeChatId}
        account={account}
        renderScreen={(screen) => (
          <DesktopScreenRenderer
            screen={screen}
            activeChannelId={activeChannelId}
            pendingCommentsPostId={pendingCommentsPostId}
            channelScreenProps={channelScreenProps}
            activeProfileId={activeProfileId}
            account={account}
            liveMesh={liveMesh}
            pendingContactInvite={pendingContactInvite}
            setPendingContactInvite={setPendingContactInvite}
            botsEnabled={botsEnabled}
            getBotSession={getBotSession}
            activeChatId={activeChatId}
            pendingBotStart={pendingBotStart}
            setPendingBotStart={setPendingBotStart}
            handleBotCallback={handleBotCallback}
            callSignaling={callSignaling}
            pendingIncomingCall={pendingIncomingCall}
            setPendingIncomingCall={setPendingIncomingCall}
            activeThreadRootId={activeThreadRootId}
            setActiveThreadRootId={setActiveThreadRootId}
            onBack={goBack}
            navigate={navigate}
            setIsSettingsOpen={setIsSettingsOpen}
            t={t}
          />
        )}
        onThreadClose={() => setActiveThreadRootId(null)}
        onScrollToThreadMessage={(msgId) => {
          window.dispatchEvent(new CustomEvent('nova:scrollToThreadMessage', { detail: { msgId } }));
        }}
      />

      {/* Mobile View */}
      <MobileView
        mobileScreenSlots={mobileScreenSlots}
        mobileScreenSlot={mobileScreenSlot}
        mobileScreen={mobileScreen}
        currentScreen={currentScreen}
        activeBottomTab={activeBottomTab}
        setActiveBottomTab={setActiveBottomTab}
        mobileChannelListOpen={mobileChannelListOpen}
        setMobileChannelListOpen={setMobileChannelListOpen}
        navigate={navigate}
        openChannel={openChannel}
        openProfile={openProfile}
        setIsSettingsOpen={setIsSettingsOpen}
        account={account}
        totalUnreadChats={totalUnreadChats}
        totalUnreadChannels={totalUnreadChannels}
        botsEnabled={botsEnabled}
        getBotSession={botsEnabled ? getBotSession : undefined}
        pendingBotInstall={pendingBotInstall}
        setPendingBotInstall={setPendingBotInstall}
        pendingBotStart={pendingBotStart}
        setPendingBotStart={setPendingBotStart}
        navigateFn={navigate}
        renderMobileScreen={(slot) => (
          <MobileScreenRenderer
            slot={slot}
            channels={channels}
            activeChannelId={activeChannelId}
            pendingCommentsPostId={pendingCommentsPostId}
            channelScreenProps={channelScreenProps}
            openChannel={openChannel}
            handleCreateChannel={handleCreateChannel}
            handleToggleChannelPopular={handleToggleChannelPopular}
            handleDeleteChannels={handleDeleteChannels}
            onBack={goBack}
            navigate={navigate}
            setIsSettingsOpen={setIsSettingsOpen}
            setIsPremiumOpen={setIsPremiumOpen}
            setMobileChannelListOpen={setMobileChannelListOpen}
            activeChatId={activeChatId}
            stories={stories}
            localFingerprint={identity?.fingerprint}
            getBotSession={botsEnabled ? getBotSession : undefined}
            now={now}
            onCreateStory={createStory}
            onDeleteStory={deleteStory}
            onViewStory={viewStory}
            onToggleStoryReaction={toggleStoryReaction}
            pendingContactInvite={pendingContactInvite}
            setPendingContactInvite={setPendingContactInvite}
            botsEnabled={botsEnabled}
            getBotSessionFn={getBotSession}
            activeProfileId={activeProfileId}
            account={account}
            pendingBotStart={pendingBotStart}
            setPendingBotStart={setPendingBotStart}
            handleBotCallback={handleBotCallback}
            callSignaling={callSignaling}
            pendingIncomingCall={pendingIncomingCall}
            setPendingIncomingCall={setPendingIncomingCall}
            liveMesh={liveMesh}
            t={t}
          />
        )}
        openAnalytics={openAnalytics}
        openSites={openSites}
        openDocuments={() => navigate('documents')}
      />



      <JoinRequestNotice
        notice={joinNotice}
        onDismiss={() => setJoinNotice(null)}
        onOpen={(groupId) => {
          navigate('chat', { chatId: groupId });
          setJoinNotice(null);
        }}
      />

      <PendingInviteDialog
        pendingInvite={pendingInvite}
        onClose={() => setPendingInvite(null)}
        onAccept={(chatId) => {
          markJoinPending(chatId);
          navigate('chat', { chatId });
        }}
        t={t}
        focusTrapRef={pendingInviteRef}
      />

      <SettingsModalWrapper
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenAnalytics={openAnalytics}
        onOpenSites={openSites}
        getBotSession={botsEnabled ? getBotSession : undefined}
        pendingBotInstall={pendingBotInstall}
        onBotInstallHandled={() => setPendingBotInstall(null)}
        onOpenBotChat={(botId) => {
          setPendingBotStart({ chatId: botId, payload: '' });
          navigate('chat', { chatId: botId });
        }}
        onOpenMeshMap={() => navigate('mesh-map')}
        onOpenDocuments={() => navigate('documents')}
        navigate={navigate}
      />

      <PremiumCheckoutModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
        onSuccess={() => setIsPremiumOpen(false)}
      />
        </div>
        </SanctionGate>
      )}
    </>
        </ErrorBoundary>
    </BotSessionProvider>
  );
}












