import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useAccount } from '@/hooks/useAccount';
import { useSecurity, SecurityContextType } from '@/hooks/useSecurity';
import { useSettings } from '@/context/SettingsContext';
import { useSocialData } from '@/hooks/useSocialData';
import { useChannelGrantDaemon } from '@/hooks/useChannelGrantDaemon';
import { KYIV_CHANNEL_ID } from '@/lib/social/store';
import {
  ACCENT_COLORS,
  applyAccentColor,
  applyAppTheme,
  applyFontSize,
  readAppTheme,
  readFontSize,
} from '@/lib/ui/appearance';
import { parseDeepLinkFromHash, parseDeepLink, type DeepLinkTarget } from '@/lib/network/deepLinks';
import { subscribeTauriDeepLinks } from '@/lib/network/tauriDeepLinks';
import { playSound } from '@/lib/notifications/sounds';
import { buildLiveMeshSnapshot, clearLastGpsFix } from '@/lib/p2p/meshMapNodes';
import { heartbeatPresence, fetchPresence, resolvePresenceIds } from '@/lib/p2p/presence';
import { loadPrivacyPrefs } from '@/lib/network/privacyMode';
import { flushOfflineQueueViaRelay } from '@/lib/network/offlineRelay';
import { markJoinPending } from '@/lib/social/groupJoinRequests';
import { applyContactOverrides } from '@/lib/contacts/contactOverrides';
import { isGroupAdmin, loadGroupRoles } from '@/lib/social/groupRoles';
import {
  JOIN_RETRY_MAX_MS,
  JoinRequestRelay,
  nextJoinOutboxDelay,
} from '@/lib/social/joinRequestRelay';
import { MOCK_CHATS } from '@/data/mockMessengerData';
import { isOnboardingComplete } from '@/lib/onboarding';
import { useFocusTrap } from '@/lib/ui/useFocusTrap';
import { screenForBottomTab, type BottomTab, type ScreenId } from '@/types/navigation';
import { P2PManager } from '@/lib/p2p/p2pManager';
import { P2PSignalingClient } from '@/lib/p2p/signaling';
import { resolveSignalingUrl } from '@/lib/p2p/signalingConfig';
import { identityPrivateKeys } from '@/lib/crypto/identity';
import { bufferToBase64 } from '@/lib/crypto/aes';
import { observePeerKey } from '@/lib/security/peerKeyJournal';
import { MeshRelay } from '@/lib/p2p/relay';
import { TransportManager } from '@/lib/network/TransportManager';
import type { TransportBackend } from '@/lib/network/TransportManager';
import { isPremium } from '@/lib/premium';
import { NOVA_BOTS } from '@/lib/bots/runtime';
import { dbInstance } from '@/lib/storage/db';
import { botSession } from '@/lib/bots/session';
import { EncryptedBotStorage } from '@/lib/bots/runtime';
import { ACTIVE_ACCOUNT_CHANGED_EVENT } from '@/lib/account/multiAccount';
import { useFocusVisible } from '@/lib/accessibility';
import { initPrefetching } from '@/lib/network';

export interface UseAppStateReturn {
  currentScreen: ScreenId;
  setCurrentScreen: (screen: ScreenId) => void;
  activeChatId: string;
  setActiveChatId: (chatId: string) => void;
  activeProfileId: string;
  setActiveProfileId: (profileId: string) => void;
  activeChannelId: string;
  setActiveChannelId: (channelId: string) => void;
  mobileChannelListOpen: boolean;
  setMobileChannelListOpen: (open: boolean) => void;
  activeBottomTab: BottomTab;
  setActiveBottomTab: (tab: BottomTab) => void;
  pendingInvite: { chatId: string; groupName: string } | null;
  setPendingInvite: (invite: { chatId: string; groupName: string } | null) => void;
  pendingContactInvite: string | null;
  setPendingContactInvite: (invite: string | null) => void;
  pendingBotStart: { chatId: string; payload: string } | null;
  setPendingBotStart: (botStart: { chatId: string; payload: string } | null) => void;
  activeThreadRootId: string | null;
  setActiveThreadRootId: (threadRootId: string | null) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isPremiumOpen: boolean;
  setIsPremiumOpen: (open: boolean) => void;
  onboardingDone: boolean;
  setOnboardingDone: (done: boolean) => void;
  navigate: (screen: ScreenId, params?: Record<string, unknown>) => void;
  goBack: () => void;
  openProfile: (profileId: string) => void;
  openAnalytics: () => void;
  openSites: () => void;
  openChannel: (channelId?: string) => void;
  handleDeleteChannel: (channelId: string) => void;
  handleDeleteChannels: (channelIds: string[]) => void;
  handleCreateChannel: (draft: Parameters<ReturnType<typeof useSocialData>['createChannel']>[0]) => ReturnType<ReturnType<typeof useSocialData>['createChannel']>;
  handleToggleChannelPopular: (channelId: string) => void;
  channelScreenProps: Record<string, unknown>;
  desktopScreenSlot: ScreenId;
  mobileScreenSlot: string;
  renderDesktopScreen: (screen: ScreenId) => React.ReactNode;
  renderMobileScreen: (slot: string) => React.ReactNode;
  totalUnreadChats: number;
  totalUnreadChannels: number;
  totalUnreadContacts: number;
  totalUnread: number;
  wallpaperId: string;
  wallpaperIntensity: number;
  premium: boolean;
  identity: SecurityContextType['identity'];
  isLocked: boolean;
  pinHash: string | null;
  unlock: SecurityContextType['unlock'];
  isInitialized: boolean;
  stories: ReturnType<typeof useSocialData>['stories'];
  channels: ReturnType<typeof useSocialData>['channels'];
  posts: ReturnType<typeof useSocialData>['posts'];
  now: number;
  createStory: ReturnType<typeof useSocialData>['createStory'];
  deleteStory: ReturnType<typeof useSocialData>['deleteStory'];
  viewStory: ReturnType<typeof useSocialData>['viewStory'];
  toggleStoryReaction: ReturnType<typeof useSocialData>['toggleStoryReaction'];
  createChannel: ReturnType<typeof useSocialData>['createChannel'];
  deleteChannel: ReturnType<typeof useSocialData>['deleteChannel'];
  setChannelSound: ReturnType<typeof useSocialData>['setChannelSound'];
  createChannelPost: ReturnType<typeof useSocialData>['createChannelPost'];
  voteChannelPoll: ReturnType<typeof useSocialData>['voteChannelPoll'];
  deleteChannelPost: ReturnType<typeof useSocialData>['deleteChannelPost'];
  editChannelPost: ReturnType<typeof useSocialData>['editChannelPost'];
  addChannelComment: ReturnType<typeof useSocialData>['addChannelComment'];
  togglePostReaction: ReturnType<typeof useSocialData>['togglePostReaction'];
  pinChannelPost: ReturnType<typeof useSocialData>['pinChannelPost'];
  unpinChannelPost: ReturnType<typeof useSocialData>['unpinChannelPost'];
  addChannelAdmin: ReturnType<typeof useSocialData>['addChannelAdmin'];
  removeChannelAdmin: ReturnType<typeof useSocialData>['removeChannelAdmin'];
  toggleChannelAdmin: ReturnType<typeof useSocialData>['toggleChannelAdmin'];
  setChannelDiscussionGroup: ReturnType<typeof useSocialData>['setChannelDiscussionGroup'];
  toggleChannelPopular: ReturnType<typeof useSocialData>['toggleChannelPopular'];
  toggleChannelSubscriberPrivacy: ReturnType<typeof useSocialData>['toggleChannelSubscriberPrivacy'];
  pendingCommentsPostId: string | null;
  setPendingCommentsPostId: (id: string | null) => void;
  chatUnreadCounts: Record<string, number>;
  updateChatUnreadCount: (chatId: string, count: number) => void;
}

export function useAppState(): UseAppStateReturn {
  const { t, language } = useLanguage();
  const { account } = useAccount();
  const { isLocked, pinHash, unlock, identity, isInitialized, setP2PManager, peerFingerprintsByChat } = useSecurity();
  const { state: settingsState } = useSettings();
  const wallpaperId = (settingsState?.app?.wallpaperId as string) ?? 'neon-nebula';
  const wallpaperIntensity = settingsState?.app?.wallpaperIntensity ?? 70;
  const premium = isPremium();

  const botsEnabled = NOVA_BOTS;
  useFocusVisible();

  const botSessionRef = useRef<typeof botSession | null>(null);
  const getBotSession = useCallback(() => {
    if (!botSessionRef.current) botSessionRef.current = botSession;
    return botSessionRef.current;
  }, []);

  const peerFingerprintsRef = useRef(peerFingerprintsByChat);
  const relayRef = useRef<MeshRelay | null>(null);

  useEffect(() => {
    peerFingerprintsRef.current = peerFingerprintsByChat;
  }, [peerFingerprintsByChat]);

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

  useEffect(() => {
    if (!botsEnabled) return;
    void getBotSession().ensureReady();
  }, [botsEnabled, getBotSession]);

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
    Boolean(false),
    () => {},
  );

  const foldersRef = useRef<{ openFolderModal: () => void } | null>(null);
  const handledDeepLinkRef = useRef<string | null>(null);

  const [joinNotice, setJoinNotice] = useState<{ groupId: string; groupName: string; who: string } | null>(null);

  const viewRef = useRef({ screen: 'chats' as ScreenId, chatId: 'katie' });

  useEffect(() => {
    if (!joinNotice) return;
    const timer = window.setTimeout(() => setJoinNotice(null), 8_000);
    return () => window.clearTimeout(timer);
  }, [joinNotice]);

  useEffect(() => {
    if (viewRef.current.screen !== 'mesh-map') clearLastGpsFix();
  }, [viewRef.current.screen]);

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
    if (viewRef.current.screen !== 'mesh-map' || !presencePrefs.presenceSharing) {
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
  }, [viewRef.current.screen, presencePrefs.presenceSharing, presencePrefs.presenceHashing, knownFingerprints]);

  const liveMesh = useMemo(
    () =>
      viewRef.current.screen === 'mesh-map'
        ? buildLiveMeshSnapshot({
            localFingerprint: identity?.fingerprint,
            onlinePeers: presencePeers,
          })
        : { nodes: [], links: [] },
    [viewRef.current.screen, identity?.fingerprint, presencePeers],
  );

  useEffect(() => {
    const fingerprint = identity?.fingerprint;
    if (!fingerprint) return;
    const relay = new JoinRequestRelay({
      localFingerprint: fingerprint,
      isAdminOf: (groupId) => isGroupAdmin(loadGroupRoles(groupId), fingerprint),
      onApplied: (applied) => {
        if (applied.kind !== 'request') return;
        const view = viewRef.current;
        if (view.screen === 'chat' && view.chatId === applied.groupId) return;
        playSound('notification');
        setJoinNotice({
          groupId: applied.groupId,
          groupName: MOCK_CHATS.find((chat) => chat.id === applied.groupId)?.name ?? applied.groupId,
          who: applied.name || applied.fingerprint,
        });
      },
    });
    relay.start();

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
    applyAppTheme(readAppTheme());
    applyFontSize(readFontSize());
    const saved = settingsState?.app?.accentColor || ACCENT_COLORS.default;
    applyAccentColor(saved);
    applyContactOverrides();
  }, [settingsState]);

  useEffect(() => {
    initPrefetching(window.location.pathname);
  }, []);

  useEffect(() => {
    const onAccountChanged = () => {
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
      setMobileChannelListOpen(true);
    }
    setPendingCommentsPostId(null);
    navigate('channel');
  };

  const [currentScreen, setCurrentScreen] = useState<ScreenId>('chats');
  const [, setNavHistory] = useState<
    Array<{ screen: ScreenId; chatId: string; profileId: string; channelId: string }>
  >([]);
  const [activeChatId, setActiveChatId] = useState<string>('katie');
  const [activeProfileId, setActiveProfileId] = useState<string>('katie');
  const [activeChannelId, setActiveChannelId] = useState<string>(KYIV_CHANNEL_ID);
  const [mobileChannelListOpen, setMobileChannelListOpen] = useState(true);
  const [pendingCommentsPostId, setPendingCommentsPostId] = useState<string | null>(null);
  const [activeBottomTab, setActiveBottomTab] = useState<BottomTab>('chats');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(() => isOnboardingComplete());
  const [pendingInvite, setPendingInvite] = useState<{ chatId: string; groupName: string } | null>(null);
  const [pendingContactInvite, setPendingContactInvite] = useState<string | null>(null);
  const [pendingBotStart, setPendingBotStart] = useState<{ chatId: string; payload: string } | null>(null);
  const [activeThreadRootId, setActiveThreadRootId] = useState<string | null>(null);
  const [chatUnreadCounts, setChatUnreadCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    MOCK_CHATS.forEach((chat) => {
      if (chat.unreadCount && chat.unreadCount > 0) {
        initial[chat.id] = chat.unreadCount;
      }
    });
    return initial;
  });

  const updateChatUnreadCount = useCallback((chatId: string, count: number) => {
    setChatUnreadCounts((prev) => {
      if (count <= 0) {
        const { [chatId]: _, ...rest } = prev;
        return rest;
      }
      if (prev[chatId] === count) return prev;
      return { ...prev, [chatId]: count };
    });
  }, []);

  const navigate = useCallback(
    (screen: ScreenId, params?: Record<string, unknown>) => {
      setNavHistory((h) => [
        ...h,
        { screen: currentScreen, chatId: activeChatId, profileId: activeProfileId, channelId: activeChannelId },
      ]);
      if (params?.chatId) setActiveChatId(params.chatId as string);
      if (params?.profileId) setActiveProfileId(params.profileId as string);
      if (params?.channelId) setActiveChannelId(params.channelId as string);
      setCurrentScreen(screen);

      if (screen === 'chats' || screen === 'chat') setActiveBottomTab('chats');
      else if (screen === 'channel') setActiveBottomTab('channels');
      else if (screen === 'anonymous' || screen === 'contacts') setActiveBottomTab('contacts');
      else if (screen === 'profile') setActiveBottomTab('profile');
      else if (screen === 'saved') setActiveBottomTab('saved');
      else if (screen === 'documents') setActiveBottomTab('saved');
      else if (screen === 'sites' || screen === 'analytics' || screen === 'mesh-map') {
      }
    },
    [currentScreen, activeChatId, activeProfileId, activeChannelId],
  );

  const goBack = useCallback(() => {
    setNavHistory((h) => {
      if (h.length === 0) {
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
      if (prev.screen === 'chats' || prev.screen === 'chat') setActiveBottomTab('chats');
      else if (prev.screen === 'channel') setActiveBottomTab('channels');
      else if (prev.screen === 'anonymous' || prev.screen === 'contacts') setActiveBottomTab('contacts');
      else if (prev.screen === 'profile') setActiveBottomTab('profile');
      else if (prev.screen === 'saved' || prev.screen === 'documents') setActiveBottomTab('saved');
      return h.slice(0, -1);
    });
  }, []);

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
        signingPrivateKey: identity.privateKeyRaw
          ? bufferToBase64(identityPrivateKeys(identity).ed25519Secret)
          : undefined,
        signingPublicKey: identity.signingPublicKey,
      });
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
        onPeerBundle: (fingerprint, bundle) => {
          const chatId = Object.entries(peerFingerprintsRef.current)
            .find(([, fp]) => fp === fingerprint)?.[0] ?? fingerprint;
          void observePeerKey(chatId, {
            fingerprint: bundle.fingerprint,
            signingKey: bundle.signingKey,
            identityKey: bundle.identityKey,
          }).catch(() => undefined);
        },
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
      relay?.close();
    };
  }, [identity, setP2PManager, getBotSession, botsEnabled, navigate, t]);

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

  const ownedPaidChannelIds = useMemo(
    () => channels.filter((channel) => channel.isOwned && channel.access === 'paid').map((channel) => channel.id),
    [channels],
  );
  useChannelGrantDaemon(ownedPaidChannelIds);

  const handleTarget = useCallback(
    (target: DeepLinkTarget, link: string) => {
      if (!target || target.type === 'device-link') return;

      if (target.type === 'referral') {
        try {
          localStorage.setItem('nova_referrer_code', target.code);
          const consent = localStorage.getItem('nova_analytics_consent');
          if (consent === 'true') {
            console.debug('[Analytics] Referral received:', target.code);
          }
        } catch { /* ignore */ }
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
        const session = getBotSession();
        const bot = session.listBots().find((b) => b.manifest.id === target.id);

        if (bot) {
          setPendingBotStart(target.startPayload ? { chatId: target.id, payload: target.startPayload } : null);
          navigate('chat', { chatId: target.id });
        } else {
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

  useEffect(() => {
    const applyDeepLink = () => {
      const hash = window.location.hash;
      const locationKey = window.location.pathname + hash;
      const pathMatch = /^\/c\/([A-Za-z0-9_-]{16,256})/.exec(window.location.pathname);
      const target =
        parseDeepLinkFromHash(hash) ??
        (pathMatch
          ? parseDeepLink(`nova://site-handoff/${pathMatch[1]}#${hash.replace(/^#/, '')}`)
          : null);
      if (!target) return;
      if (locationKey === handledDeepLinkRef.current) return;
      handleTarget(target, locationKey);
      handledDeepLinkRef.current = locationKey;
    };

    applyDeepLink();
    window.addEventListener('hashchange', applyDeepLink);
    return () => window.removeEventListener('hashchange', applyDeepLink);
  }, [handleTarget]);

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

  const [callSignaling, setCallSignaling] = useState<P2PSignalingClient | null>(null);
  const [pendingIncomingCall, setPendingIncomingCall] = useState<{
    chatId: string;
    callId: string;
    mode: 'voice' | 'video';
    from: string;
  } | null>(null);

  const [pendingBotInstall, setPendingBotInstall] = useState<{ id: string; startPayload?: string } | null>(null);

  const desktopScreenSlot: ScreenId = currentScreen === 'chats' ? 'chat' : currentScreen;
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

  const totalUnreadChats = MOCK_CHATS.reduce((acc, chat) => acc + (chat.unreadCount || 0), 0);
  const totalUnreadChannels = channels.reduce((acc, channel) => acc + (channel.unreadCount || 0), 0);
  const totalUnreadContacts = 0;
  const totalUnread = totalUnreadChats + totalUnreadChannels + totalUnreadContacts;

  return {
    currentScreen,
    setCurrentScreen,
    activeChatId,
    setActiveChatId,
    activeProfileId,
    setActiveProfileId,
    activeChannelId,
    setActiveChannelId,
    mobileChannelListOpen,
    setMobileChannelListOpen,
    activeBottomTab,
    setActiveBottomTab,
    pendingInvite,
    setPendingInvite,
    pendingContactInvite,
    setPendingContactInvite,
    pendingBotStart,
    setPendingBotStart,
    activeThreadRootId,
    setActiveThreadRootId,
    isSettingsOpen,
    setIsSettingsOpen,
    isPremiumOpen,
    setIsPremiumOpen,
    onboardingDone,
    setOnboardingDone,
    navigate,
    goBack,
    openProfile,
    openAnalytics,
    openSites,
    openChannel,
    handleDeleteChannel,
    handleDeleteChannels,
    handleCreateChannel,
    handleToggleChannelPopular,
    channelScreenProps: {},
    desktopScreenSlot,
    mobileScreenSlot,
    renderDesktopScreen: () => null,
    renderMobileScreen: () => null,
    totalUnreadChats,
    totalUnreadChannels,
    totalUnreadContacts,
    totalUnread,
    wallpaperId,
    wallpaperIntensity,
    premium,
    identity,
    isLocked,
    pinHash,
    unlock,
    isInitialized,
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
    pendingCommentsPostId,
    setPendingCommentsPostId,
    chatUnreadCounts,
    updateChatUnreadCount,
  };
}