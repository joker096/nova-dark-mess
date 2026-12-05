/**
 * Unified State Management Library
 * 
 * Consolidates Zustand + localStorage + IndexedDB into a single
 * persistence layer with migrations, subscriptions, and type safety.
 * 
 * Usage:
 *   import { useStateStore, createStateStore } from '@/lib/state';
 *   const { state, setState, subscribe } = useStateStore('chat', initialState);
 */

import { create } from 'zustand';
import { persist, createJSONStorage, PersistOptions } from 'zustand/middleware';
import { EncryptedDatabase, dbInstance } from '../storage/db';
import { type UserIdentity } from '../crypto/identity';

// ============================================================================
// Types
// ============================================================================

/** Generic state shape for any domain */
export interface StateSlice<T> {
  data: T;
  version: number;
  updatedAt: number;
}

/** Storage backend options */
export type StorageBackend = 'localStorage' | 'indexedDB' | 'memory';

/** Migration function */
export type Migration<T> = (oldData: T, fromVersion: number) => T;

/** Store configuration */
export interface StateStoreConfig<T> {
  /** Unique store name */
  name: string;
  /** Initial state */
  initialState: T;
  /** Current schema version */
  version: number;
  /** Migration functions */
  migrations?: Migration<T>[];
  /** Storage backend */
  backend?: StorageBackend;
  /** Enable persistence */
  persist?: boolean;
  /** Custom storage key (defaults to name) */
  storageKey?: string;
}

/** Store API */
export interface StateStoreApi<T> {
  /** Get current state */
  getState: () => T;
  /** Set state (merges with current) */
  setState: (partial: Partial<T> | ((state: T) => T), replace?: boolean) => void;
  /** Replace entire state */
  replaceState: (state: T) => void;
  /** Subscribe to changes */
  subscribe: (listener: (state: T, prevState: T) => void) => () => void;
  /** Get state as observable */
  useStore: <U>(selector: (state: T) => U, equalityFn?: (a: U, b: U) => boolean) => U;
  /** Reset to initial state */
  reset: () => void;
  /** Hydrate from persistence */
  hydrate: () => Promise<void>;
  /** Clear all persisted data */
  clear: () => Promise<void>;
}

// ============================================================================
// Storage Adapters
// ============================================================================

/** localStorage adapter */
function createLocalStorageAdapter(key: string) {
  return {
    getItem: (): string | null => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem: (value: string): void => {
      try {
        localStorage.setItem(key, value);
      } catch {
        // Ignore quota/private-mode errors
      }
    },
    removeItem: (): void => {
      try {
        localStorage.removeItem(key);
      } catch {}
    },
  };
}

/** IndexedDB adapter using EncryptedDatabase's STORE_SETTINGS */
function createIndexedDBAdapter(key: string) {
  return {
    async getItem(): Promise<string | null> {
      if (!dbInstance.isReady()) return null;
      try {
        const value = await dbInstance.loadSetting<string>(key);
        return value ?? null;
      } catch {
        return null;
      }
    },
    async setItem(value: string): Promise<void> {
      if (!dbInstance.isReady()) return;
      try {
        await dbInstance.saveSetting(key, value);
      } catch {
        // Ignore errors
      }
    },
    async removeItem(): Promise<void> {
      if (!dbInstance.isReady()) return;
      try {
        await dbInstance.deleteSetting(key);
      } catch {
        // Ignore errors
      }
    },
  };
}

/** Memory adapter (for SSR/testing) */
function createMemoryAdapter(initial: string) {
  let data: string | null = initial;
  return {
    getItem: (): string | null => data,
    setItem: (value: string): void => { data = value; },
    removeItem: (): void => { data = null; },
  };
}

/** Get storage adapter for backend */
function getStorageAdapter(backend: StorageBackend, key: string, initial: unknown) {
  const initialJson = JSON.stringify(initial);
  switch (backend) {
    case 'localStorage':
      return createLocalStorageAdapter(key);
    case 'indexedDB':
      return createIndexedDBAdapter(key);
    case 'memory':
    default:
      return createMemoryAdapter(initialJson);
  }
}

// ============================================================================
// Core Store Factory
// ============================================================================

/** Create a unified state store */
export function createStateStore<T extends Record<string, unknown>>(
  config: StateStoreConfig<T>
): StateStoreApi<T> {
  const {
    name,
    initialState,
    version,
    migrations = [],
    backend = 'localStorage',
    persist: shouldPersist = true,
    storageKey = `nova_state_${name}`,
  } = config;

  const adapter = getStorageAdapter(backend, storageKey, initialState);

  // Apply migrations to loaded state
  function applyMigrations(state: T, fromVersion: number): T {
    let migrated = state;
    for (let v = fromVersion; v < version; v++) {
      const migration = migrations[v];
      if (migration) {
        migrated = migration(migrated, v);
      }
    }
    return migrated;
  }

  // Create Zustand store
  // Let persist middleware handle storage loading (supports async)
  const useStore = create<T>()(
    shouldPersist
      ? persist(
          (set) => initialState,
          {
            name: storageKey,
            storage: createJSONStorage(() => adapter),
            version,
            migrate: (persistedState: unknown, fromVersion: number) => {
              if (persistedState && typeof persistedState === 'object') {
                const slice = persistedState as StateSlice<T>;
                return applyMigrations(slice.data, fromVersion);
              }
              return initialState;
            },
          } as PersistOptions<T>
        )
      : (set) => initialState
  );

  // Hydration promise
  let hydrated = false;
  let hydratePromise: Promise<void> | null = null;

  return {
    getState: () => useStore.getState(),

    setState: (partial, replace = false) => {
      // @ts-expect-error - zustand setState overloads are complex
      useStore.setState(partial, replace);
    },

    replaceState: (state) => {
      // @ts-expect-error - zustand setState overloads are complex
      useStore.setState(state, true);
    },

    subscribe: (listener) => {
      return useStore.subscribe((state, prev) => listener(state, prev));
    },

    useStore: <U>(selector: (state: T) => U, equalityFn?: (a: U, b: U) => boolean) => {
      // @ts-expect-error - zustand useStore overloads are complex
      return useStore(selector, equalityFn);
    },

    reset: () => {
      // @ts-expect-error - zustand setState overloads are complex
      useStore.setState(initialState, true);
    },

    hydrate: async () => {
      if (hydrated) return;
      if (hydratePromise) return hydratePromise;

      hydratePromise = (async () => {
        // In Zustand, hydration is automatic with persist middleware
        // This is a no-op for now but provides a hook for custom hydration
        hydrated = true;
      })();

      return hydratePromise;
    },

    clear: async () => {
      adapter.removeItem();
      // @ts-expect-error - zustand setState overloads are complex
      useStore.setState(initialState, true);
    },
  };
}

// ============================================================================
// React Hook for State Store
// ============================================================================

import { useSyncExternalStore, useMemo } from 'react';

/** Hook to use a state store with optional selector */
export function useStateStore<T, U>(
  store: StateStoreApi<T>,
  selector: (state: T) => U = (s) => s as unknown as U,
  equalityFn: (a: U, b: U) => boolean = Object.is
): U {
  const subscribe = useMemo(
    () => (listener: () => void) => store.subscribe(() => listener()),
    [store]
  );

  const getSnapshot = useMemo(() => () => selector(store.getState()), [store, selector]);

  const getServerSnapshot = useMemo(() => () => selector(store.getState()), [store, selector]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Hook to get the full store API */
export function useStateStoreApi<T>(store: StateStoreApi<T>): StateStoreApi<T> {
  return useMemo(() => store, [store]);
}

/** Hook to get both state and store API */
export function useStateStoreWithApi<T>(
  store: StateStoreApi<T>,
  selector: (state: T) => T = (s) => s
): [T, StateStoreApi<T>] {
  const state = useStateStore(store, selector);
  const api = useStateStoreApi(store);
  return [state, api];
}

// ============================================================================
// Pre-built Domain Stores
// ============================================================================

import type { ChatMessage, VoiceNoteData, VideoNoteData, DocumentAttachment, PollData, StickerData, LocationData, GiftData, ChecklistData, ContactProfile } from '@/types/messenger';

/** Chat history state */
export interface ChatHistoryState extends Record<string, unknown> {
  messages: Map<string, (ChatMessage & { voiceNote?: VoiceNoteData; videoNote?: VideoNoteData; document?: DocumentAttachment; poll?: PollData; sticker?: StickerData; location?: LocationData; gift?: GiftData; checklist?: ChecklistData })[]>;
  drafts: Map<string, string>;
  unreadCounts: Map<string, number>;
  pinnedMessages: Map<string, string[]>;
  lastReadTimestamp: Map<string, number>;
  /** Hidden chats - only visible after biometric authentication */
  hiddenChatIds: Set<string>;
}

/** Contacts state */
export interface ContactsState extends Record<string, unknown> {
  profiles: Map<string, ContactProfile>;
  blocked: Set<string>;
  favorites: Set<string>;
  recent: string[];
}

/** Settings state - matches SettingsContext */
export interface SettingsState extends Record<string, unknown> {
  app: {
    fontSize: 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge';
    highContrast: boolean;
    dynamicType: boolean;
    appTheme: 'light' | 'dark' | 'system';
    chatColorTheme: 'default' | 'sapphire' | 'amethyst' | 'emerald';
    fabSide: 'left' | 'right';
    notificationSound: boolean;
    vibration: boolean;
    previewMessages: boolean;
    pushEnabled: boolean;
    autoDownload: boolean;
    soundId: string;
    wallpaperId: string;
    wallpaperIntensity: number;
    accentColor: string;
  };
  privacy: {
    metadataMinimization: boolean;
    presenceSharing: boolean;
    presenceHashing: boolean;
    presenceTtl: 'short' | 'normal' | 'long';
    webrtcRelayOnly: boolean;
    relayEndpoints: Array<{ url: string; username?: string; credential?: string }>;
    turnServers: Array<{ urls: string | string[]; username?: string; credential?: string }>;
    torEnabled: boolean;
    torSocksPort: number;
    transportMode: 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom';
    customTransportConfig: Record<string, unknown>;
    analyticsConsent: boolean;
    crashReports: boolean;
    defaultDisappearingTimer: number;
  };
  socialPrivacy: {
    lastSeen: 'everyone' | 'contacts' | 'nobody';
    profilePhoto: 'everyone' | 'contacts' | 'nobody';
    calls: 'everyone' | 'contacts' | 'nobody';
    groupsAndChannels: 'everyone' | 'contacts' | 'nobody';
    phoneNumber: 'everyone' | 'contacts' | 'nobody';
    status: 'everyone' | 'contacts' | 'nobody';
    phoneAccess: string[];
    blockedUsers: string[];
    exceptions: Record<string, 'everyone' | 'contacts' | 'nobody'>;
  };
  notifications: {
    enabled: boolean;
    sound: boolean;
    vibration: boolean;
    previewMessages: boolean;
    pushEnabled: boolean;
    privateChats: 'all' | 'mentions' | 'none';
    groups: 'all' | 'mentions' | 'none';
    channels: 'all' | 'mentions' | 'none';
    bots: 'all' | 'mentions' | 'none';
    exceptions: Record<string, 'all' | 'mentions' | 'none'>;
    customSounds: Record<string, string>;
    muteUntil: Record<string, number>;
    priorityContacts: string[];
    folders: Record<string, 'all' | 'mentions' | 'none'>;
    folderMuteUntil: Record<string, number>;
  };
  adPrefs: {
    hiddenAds: string[];
    blockedAdvertisers: string[];
  };
  isLoading: boolean;
  lastSaved: number | null;
}

/** Premium state */
export interface PremiumState extends Record<string, unknown> {
  isPremium: boolean;
  plan: string | null;
  expiresAt: number | null;
  features: Record<string, boolean>;
}

/** Identity state */
export interface IdentityState extends Record<string, unknown> {
  identity: UserIdentity | null;
  isLocked: boolean;
  isInitialized: boolean;
  pinHash: string | null;
}

/** Security state (PIN, biometric, vault, lock settings) */
export interface SecurityState extends Record<string, unknown> {
  pinEnabled: boolean;
  pinHash: string | null;
  pinLockoutUntil: number | null;
  pinLength: 4 | 6;
  lockOnHide: boolean;
  biometricEnabled: boolean;
  biometricSupported: boolean;
  vaultWrapped: boolean;
  secureStorage: boolean;
  dbAvailable: boolean;
  isLocked: boolean;
  is2FAEnabled: boolean;
  totpSecret: string | null;
}

export const createSecurityStore = () => createStateStore<SecurityState>({
  name: 'security',
  initialState: {
    pinEnabled: false,
    pinHash: null,
    pinLockoutUntil: null,
    pinLength: 6,
    lockOnHide: true,
    biometricEnabled: false,
    biometricSupported: false,
    vaultWrapped: false,
    secureStorage: false,
    dbAvailable: false,
    isLocked: true,
    is2FAEnabled: false,
    totpSecret: null,
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Create standard domain stores */
export const createChatHistoryStore = () => createStateStore<ChatHistoryState>({
  name: 'chatHistory',
  initialState: {
    messages: new Map(),
    drafts: new Map(),
    unreadCounts: new Map(),
    pinnedMessages: new Map(),
    lastReadTimestamp: new Map(),
    hiddenChatIds: new Set(),
  },
  version: 1,
  backend: 'indexedDB',
  persist: true,
});

export const createContactsStore = () => createStateStore<ContactsState>({
  name: 'contacts',
  initialState: {
    profiles: new Map(),
    blocked: new Set(),
    favorites: new Set(),
    recent: [],
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

export const createSettingsStore = () => createStateStore<SettingsState>({
  name: 'settings',
  initialState: {
    app: {
      fontSize: 'medium',
      highContrast: false,
      dynamicType: true,
      appTheme: 'system',
      chatColorTheme: 'default',
      fabSide: 'right',
      notificationSound: true,
      vibration: false,
      previewMessages: true,
      pushEnabled: true,
      autoDownload: true,
      soundId: 'nova',
      wallpaperId: 'neon-nebula',
      wallpaperIntensity: 70,
      accentColor: '#ff4e18',
    },
    privacy: {
      metadataMinimization: false,
      presenceSharing: false,
      presenceHashing: true,
      presenceTtl: 'normal',
      webrtcRelayOnly: false,
      relayEndpoints: [],
      turnServers: [],
      torEnabled: false,
      torSocksPort: 9050,
      transportMode: 'direct',
      customTransportConfig: {},
      analyticsConsent: false,
      crashReports: false,
      defaultDisappearingTimer: 0,
    },
    socialPrivacy: {
      lastSeen: 'contacts',
      profilePhoto: 'contacts',
      calls: 'contacts',
      groupsAndChannels: 'contacts',
      phoneNumber: 'nobody',
      status: 'contacts',
      phoneAccess: [],
      blockedUsers: [],
      exceptions: {},
    },
    notifications: {
      enabled: true,
      sound: true,
      vibration: false,
      previewMessages: true,
      pushEnabled: true,
      privateChats: 'all',
      groups: 'all',
      channels: 'mentions',
      bots: 'all',
      exceptions: {},
      customSounds: {},
      muteUntil: {},
      priorityContacts: [],
      folders: {},
      folderMuteUntil: {},
    },
    adPrefs: {
      hiddenAds: [],
      blockedAdvertisers: [],
    },
    isLoading: true,
    lastSaved: null,
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

export const createPremiumStore = () => createStateStore<PremiumState>({
  name: 'premium',
  initialState: {
    isPremium: false,
    plan: null,
    expiresAt: null,
    features: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

export const createIdentityStore = () => createStateStore<IdentityState>({
  name: 'identity',
  initialState: {
    identity: null,
    isLocked: true,
    isInitialized: false,
    pinHash: null,
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

export type Language = 'en' | 'ru' | 'uk' | 'de' | 'es' | 'tr' | 'id' | 'vi' | 'ar' | 'th' | 'fr' | 'pt' | 'it' | 'pl' | 'nl' | 'sv' | 'zh' | 'zh-TW' | 'ja' | 'ko' | 'hi' | 'he' | 'fa' | 'bn' | 'hu' | 'cs' | 'sk' | 'ro' | 'el' | 'bg' | 'sl';

export interface LanguageState extends Record<string, unknown> {
  language: Language;
}

export const createLanguageStore = () => createStateStore<LanguageState>({
  name: 'language',
  initialState: {
    language: 'en' as Language,
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Chat folders state */
export interface ChatFoldersState extends Record<string, unknown> {
  folders: ChatFolder[];
  activeFolderId: string;
}

import type { ChatFolder } from '@/types/messenger';

export const createChatFoldersStore = () => createStateStore<ChatFoldersState>({
  name: 'chatFolders',
  initialState: {
    folders: [
      { id: 'all', name: 'All', filterType: 'all', chatIds: [], isDefault: true },
      { id: 'personal', name: 'Personal', filterType: 'direct', chatIds: ['katie', 'kurt', 'stacy', 'daniel'], icon: 'user', isDefault: true },
      { id: 'work', name: 'Work', filterType: 'custom', chatIds: ['kurt', 'daniel'], icon: 'briefcase', isDefault: true },
      { id: 'favorites', name: 'Favorites', filterType: 'custom', chatIds: ['katie', 'thailand'], icon: 'star', isDefault: true },
      { id: 'archive', name: 'Archive', filterType: 'custom', chatIds: [], icon: 'archive', isDefault: true },
    ],
    activeFolderId: 'all',
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Read chats state */
export interface ReadChatsState extends Record<string, unknown> {
  readChatIds: Set<string>;
}

export const createReadChatsStore = () => createStateStore<ReadChatsState>({
  name: 'readChats',
  initialState: {
    readChatIds: new Set<string>(),
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Group roles state (per chat) */
export interface GroupRolesState extends Record<string, unknown> {
  roles: Record<string, Record<string, 'admin' | 'member'>>;
  permissions: Record<string, { admin: string[]; member: string[] }>;
}

export const createGroupRolesStore = () => createStateStore<GroupRolesState>({
  name: 'groupRoles',
  initialState: {
    roles: {},
    permissions: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Group join requests and membership state (per chat) */
export interface GroupJoinState extends Record<string, unknown> {
  requests: Record<string, Array<{ fingerprint: string; name?: string; timestamp: number }>>;
  membership: Record<string, string>;
  outbox: string[];
}

export const createGroupJoinStore = () => createStateStore<GroupJoinState>({
  name: 'groupJoin',
  initialState: {
    requests: {},
    membership: {},
    outbox: [],
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Group admin action log state (per chat) */
export interface GroupAdminLogState extends Record<string, unknown> {
  logs: Record<string, GroupAdminLogEntry[]>;
}

export interface GroupAdminLogEntry {
  id: string;
  chatId: string;
  action: 'promote' | 'demote' | 'ban' | 'unban' | 'mute' | 'unmute' | 'kick' | 'invite_create' | 'invite_regenerate' | 'invite_revoke' | 'permissions_change' | 'slow_mode_change' | 'group_delete' | 'group_create' | 'member_join' | 'member_leave' | 'key_rotate' | 'topic_create' | 'topic_update' | 'topic_delete' | 'topic_pin' | 'topic_unpin' | 'topic_close' | 'topic_open';
  actor: string;
  actorName?: string;
  target?: string;
  targetName?: string;
  metadata?: Record<string, unknown>;
  timestamp: number;
}

export const createGroupAdminLogStore = () => createStateStore<GroupAdminLogState>({
  name: 'groupAdminLog',
  initialState: {
    logs: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Communities state */
export interface CommunitiesState extends Record<string, unknown> {
  communities: Array<{
    id: string;
    name: string;
    channelId: string;
    discussionGroupId: string;
    adminFingerprints: string[];
    createdAt: number;
  }>;
}

export const createCommunitiesStore = () => createStateStore<CommunitiesState>({
  name: 'communities',
  initialState: {
    communities: [],
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Gift log state */
export interface GiftLogState extends Record<string, unknown> {
  gifts: Array<{
    id: string;
    from: string;
    to: string;
    giftId: string;
    occasion?: string;
    message?: string;
    timestamp: number;
    status: 'pending' | 'accepted' | 'declined' | 'expired';
  }>;
  shelf: Array<{
    giftId: string;
    occasion?: string;
    receivedAt: number;
  }>;
}

export const createGiftLogStore = () => createStateStore<GiftLogState>({
  name: 'giftLog',
  initialState: {
    gifts: [],
    shelf: [],
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Group topics state (per chat) */
export interface GroupTopicsState extends Record<string, unknown> {
  topics: Record<string, Array<{
    id: string;
    title: string;
    icon: string;
    color: string;
    isPinned: boolean;
    isClosed: boolean;
    createdAt: number;
    createdBy: string;
  }>>;
  expanded: Record<string, boolean>;
  forumEnabled: Record<string, boolean>;
}

export const createGroupTopicsStore = () => createStateStore<GroupTopicsState>({
  name: 'groupTopics',
  initialState: {
    topics: {},
    expanded: {},
    forumEnabled: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Group invites state (per chat) */
export interface GroupInvitesState extends Record<string, unknown> {
  tokens: Record<string, string>;
  meta: Record<string, {
    expiresAt: number;
    maxUses: number;
    uses: number;
    createdAt: number;
    createdBy: string;
  }>;
}

export const createGroupInvitesStore = () => createStateStore<GroupInvitesState>({
  name: 'groupInvites',
  initialState: {
    tokens: {},
    meta: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Channel subscriptions state */
export interface ChannelSubscriptionsState extends Record<string, unknown> {
  subscriptions: Record<string, {
    channelId: string;
    subscribedAt: number;
    notificationSettings: 'all' | 'mentions' | 'none';
  }>;
  notifications: Record<string, {
    channelId: string;
    enabled: boolean;
    sound: boolean;
    vibration: boolean;
  }>;
}

export const createChannelSubscriptionsStore = () => createStateStore<ChannelSubscriptionsState>({
  name: 'channelSubscriptions',
  initialState: {
    subscriptions: {},
    notifications: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Channel join requests state (per channel) */
export interface ChannelJoinRequestsState extends Record<string, unknown> {
  requests: Record<string, Array<{
    id: string;
    channelId: string;
    requesterFingerprint: string;
    requesterName?: string;
    status: 'pending' | 'approved' | 'denied';
    requestedAt: number;
    decidedAt?: number;
    decidedBy?: string;
  }>>;
}

export const createChannelJoinRequestsStore = () => createStateStore<ChannelJoinRequestsState>({
  name: 'channelJoinRequests',
  initialState: {
    requests: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Notification preferences state */
export interface NotificationPrefsState extends Record<string, unknown> {
  enabled: boolean;
  sound: boolean;
  vibration: boolean;
  previewMessages: boolean;
  pushEnabled: boolean;
  privateChats: 'all' | 'mentions' | 'none';
  groups: 'all' | 'mentions' | 'none';
  channels: 'all' | 'mentions' | 'none';
  bots: 'all' | 'mentions' | 'none';
  exceptions: Record<string, 'all' | 'mentions' | 'none'>;
  customSounds: Record<string, string>;
  muteUntil: Record<string, number>;
  priorityContacts: string[];
  folders: Record<string, 'all' | 'mentions' | 'none'>;
  folderMuteUntil: Record<string, number>;
}

export const createNotificationPrefsStore = () => createStateStore<NotificationPrefsState>({
  name: 'notificationPrefs',
  initialState: {
    enabled: true,
    sound: true,
    vibration: false,
    previewMessages: true,
    pushEnabled: true,
    privateChats: 'all',
    groups: 'all',
    channels: 'mentions',
    bots: 'all',
    exceptions: {},
    customSounds: {},
    muteUntil: {},
    priorityContacts: [],
    folders: {},
    folderMuteUntil: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Ad preferences state */
export interface AdPrefsState extends Record<string, unknown> {
  hiddenAds: string[];
  blockedAdvertisers: string[];
  events: Array<{
    adId: string;
    timestamp: number;
    action: 'impression' | 'click' | 'dismiss' | 'block';
    advertiser?: string;
  }>;
}

export const createAdPrefsStore = () => createStateStore<AdPrefsState>({
  name: 'adPrefs',
  initialState: {
    hiddenAds: [],
    blockedAdvertisers: [],
    events: [],
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Cloud sync state */
export interface CloudSyncState extends Record<string, unknown> {
  files: Record<string, {
    localId: string;
    cloudId?: string;
    path: string;
    size: number;
    mimeType: string;
    uploadedAt: number;
    updatedAt: number;
    sha256: string;
  }>;
  pendingUploads: string[];
  pendingDeletes: string[];
}

export const createCloudSyncStore = () => createStateStore<CloudSyncState>({
  name: 'cloudSync',
  initialState: {
    files: {},
    pendingUploads: [],
    pendingDeletes: [],
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Premium cloud state */
export interface PremiumCloudState extends Record<string, unknown> {
  isPremium: boolean;
  plan: string | null;
  expiresAt: number | null;
  features: Record<string, boolean>;
  autoBackup: boolean;
  backupFrequency: 'daily' | 'weekly' | 'monthly';
  lastBackupAt: number | null;
}

export const createPremiumCloudStore = () => createStateStore<PremiumCloudState>({
  name: 'premiumCloud',
  initialState: {
    isPremium: false,
    plan: null,
    expiresAt: null,
    features: {},
    autoBackup: true,
    backupFrequency: 'daily',
    lastBackupAt: null,
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Site preferences state (Mini Web Apps) */
export interface SitePrefsState extends Record<string, unknown> {
  sitePairs: Record<string, string>; // siteId -> base64u key pair
}

export const createSitePrefsStore = () => createStateStore<SitePrefsState>({
  name: 'sitePrefs',
  initialState: {
    sitePairs: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Channel access state (paid channels) */
export interface ChannelAccessState extends Record<string, unknown> {
  entitlements: Record<string, {
    channelId: string;
    status: 'pending_grant' | 'active' | 'expired' | 'revoked';
    expiresAt: number;
    epoch: number | null;
    token: string;
    plan?: string;
    updatedAt: number;
  }>;
  feedCache: Record<string, {
    posts: Array<{
      id: string;
      channelId: string;
      content: string;
      timestamp: number;
      encrypted: boolean;
    }>;
    fetchedAt: number;
  }>;
}

export const createChannelAccessStore = () => createStateStore<ChannelAccessState>({
  name: 'channelAccess',
  initialState: {
    entitlements: {},
    feedCache: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

/** Channel UI state (per channel) */
export interface ChannelUIState extends Record<string, unknown> {
  headerCollapsed: Record<string, boolean>;
  lastViewedMessageId: Record<string, string>;
  scrollPosition: Record<string, number>;
}

export const createChannelUIStore = () => createStateStore<ChannelUIState>({
  name: 'channelUI',
  initialState: {
    headerCollapsed: {},
    lastViewedMessageId: {},
    scrollPosition: {},
  },
  version: 1,
  backend: 'localStorage',
  persist: true,
});

// ============================================================================
// Store Registry
// ============================================================================

type AnyStoreApi = {
  getState: () => unknown;
  setState: (partial: unknown, replace?: boolean) => void;
  replaceState: (state: unknown) => void;
  subscribe: (listener: (state: unknown, prevState: unknown) => void) => () => void;
  useStore: <U>(selector: (state: unknown) => U, equalityFn?: (a: U, b: U) => boolean) => U;
  reset: () => void;
  hydrate: () => Promise<void>;
  clear: () => Promise<void>;
};

type StoreMap = Map<string, AnyStoreApi>;

const storeRegistry: StoreMap = new Map();

/** Register a store for global access */
export function registerStore<T>(name: string, store: StateStoreApi<T>): void {
  storeRegistry.set(name, store as AnyStoreApi);
}

/** Get a registered store */
export function getStore<T>(name: string): StateStoreApi<T> | undefined {
  return storeRegistry.get(name) as StateStoreApi<T> | undefined;
}

/** Initialize all standard stores */
export function initializeStandardStores(): {
  chatHistory: StateStoreApi<any>;
  contacts: StateStoreApi<any>;
  settings: StateStoreApi<any>;
  premium: StateStoreApi<any>;
  identity: StateStoreApi<any>;
  language: StateStoreApi<any>;
  security: StateStoreApi<any>;
  chatFolders: StateStoreApi<any>;
  readChats: StateStoreApi<any>;
  groupRoles: StateStoreApi<any>;
  groupJoin: StateStoreApi<any>;
  groupAdminLog: StateStoreApi<any>;
  communities: StateStoreApi<any>;
  giftLog: StateStoreApi<any>;
  groupTopics: StateStoreApi<any>;
  groupInvites: StateStoreApi<any>;
  channelSubscriptions: StateStoreApi<any>;
  channelJoinRequests: StateStoreApi<any>;
  notificationPrefs: StateStoreApi<any>;
  adPrefs: StateStoreApi<any>;
  cloudSync: StateStoreApi<any>;
  premiumCloud: StateStoreApi<any>;
  sitePrefs: StateStoreApi<any>;
  channelAccess: StateStoreApi<any>;
  channelUI: StateStoreApi<any>;
} {
  const chatHistory = createChatHistoryStore();
  const contacts = createContactsStore();
  const settings = createSettingsStore();
  const premium = createPremiumStore();
  const identity = createIdentityStore();
  const language = createLanguageStore();
  const security = createSecurityStore();
  const chatFolders = createChatFoldersStore();
  const readChats = createReadChatsStore();
  const groupRoles = createGroupRolesStore();
  const groupJoin = createGroupJoinStore();
  const groupAdminLog = createGroupAdminLogStore();
  const communities = createCommunitiesStore();
  const giftLog = createGiftLogStore();
  const groupTopics = createGroupTopicsStore();
  const groupInvites = createGroupInvitesStore();
  const channelSubscriptions = createChannelSubscriptionsStore();
  const channelJoinRequests = createChannelJoinRequestsStore();
  const notificationPrefs = createNotificationPrefsStore();
  const adPrefs = createAdPrefsStore();
  const cloudSync = createCloudSyncStore();
  const premiumCloud = createPremiumCloudStore();
  const sitePrefs = createSitePrefsStore();
  const channelAccess = createChannelAccessStore();
  const channelUI = createChannelUIStore();

  registerStore('chatHistory', chatHistory);
  registerStore('contacts', contacts);
  registerStore('settings', settings);
  registerStore('premium', premium);
  registerStore('identity', identity);
  registerStore('language', language);
  registerStore('security', security);
  registerStore('chatFolders', chatFolders);
  registerStore('readChats', readChats);
  registerStore('groupRoles', groupRoles);
  registerStore('groupJoin', groupJoin);
  registerStore('groupAdminLog', groupAdminLog);
  registerStore('communities', communities);
  registerStore('giftLog', giftLog);
  registerStore('groupTopics', groupTopics);
  registerStore('groupInvites', groupInvites);
  registerStore('channelSubscriptions', channelSubscriptions);
  registerStore('channelJoinRequests', channelJoinRequests);
  registerStore('notificationPrefs', notificationPrefs);
  registerStore('adPrefs', adPrefs);
  registerStore('cloudSync', cloudSync);
  registerStore('premiumCloud', premiumCloud);
  registerStore('sitePrefs', sitePrefs);
  registerStore('channelAccess', channelAccess);
  registerStore('channelUI', channelUI);

  return { chatHistory, contacts, settings, premium, identity, language, security, chatFolders, readChats, groupRoles, groupJoin, groupAdminLog, communities, giftLog, groupTopics, groupInvites, channelSubscriptions, channelJoinRequests, notificationPrefs, adPrefs, cloudSync, premiumCloud, sitePrefs, channelAccess, channelUI };
}

/** Hydrate all registered stores */
export async function hydrateAllStores(): Promise<void> {
  await Promise.all(
    Array.from(storeRegistry.values()).map((store) => store.hydrate())
  );
}

/** Clear all stores (e.g., on logout) */
export async function clearAllStores(): Promise<void> {
  await Promise.all(
    Array.from(storeRegistry.values()).map((store) => store.clear())
  );
}

export default {
  createStateStore,
  useStateStore,
  useStateStoreApi,
  useStateStoreWithApi,
  registerStore,
  getStore,
  initializeStandardStores,
  hydrateAllStores,
  clearAllStores,
  createChatHistoryStore,
  createContactsStore,
  createSettingsStore,
  createPremiumStore,
  createIdentityStore,
};