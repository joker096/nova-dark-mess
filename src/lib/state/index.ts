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
    fontSize: 'small' | 'medium' | 'large';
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

export type Language = 'en' | 'ru' | 'uk' | 'de' | 'es' | 'tr' | 'id' | 'vi' | 'ar' | 'th' | 'fr' | 'pt' | 'it' | 'pl' | 'nl' | 'sv' | 'zh' | 'ja' | 'ko' | 'hi';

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
} {
  const chatHistory = createChatHistoryStore();
  const contacts = createContactsStore();
  const settings = createSettingsStore();
  const premium = createPremiumStore();
  const identity = createIdentityStore();
  const language = createLanguageStore();
  const security = createSecurityStore();

  registerStore('chatHistory', chatHistory);
  registerStore('contacts', contacts);
  registerStore('settings', settings);
  registerStore('premium', premium);
  registerStore('identity', identity);
  registerStore('language', language);
  registerStore('security', security);

  return { chatHistory, contacts, settings, premium, identity, language, security };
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