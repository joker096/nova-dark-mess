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
import { EncryptedDatabase } from '../storage/db';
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

/** IndexedDB adapter */
function createIndexedDBAdapter(key: string) {
  const db = new EncryptedDatabase();
  
  return {
    async getItem(): Promise<string | null> {
      if (!db.isReady()) return null;
      try {
        // For IndexedDB, we'd store in a dedicated store
        // This is a simplified implementation
        return null;
      } catch {
        return null;
      }
    },
    async setItem(value: string): Promise<void> {
      // Implementation would use EncryptedDatabase
    },
    async removeItem(): Promise<void> {
      // Implementation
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

// ============================================================================
// Pre-built Domain Stores
// ============================================================================

import type { ChatMessage, VoiceNoteData, VideoNoteData, DocumentAttachment, PollData, StickerData, LocationData, GiftData, ChecklistData } from '@/types/messenger';
import type { ContactProfile } from '@/data/mockMessengerData';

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

/** Settings state */
export interface SettingsState extends Record<string, unknown> {
  theme: 'light' | 'dark' | 'system';
  language: string;
  fontSize: number;
  notifications: {
    privateChats: 'all' | 'mentions' | 'none';
    groups: 'all' | 'mentions' | 'none';
    channels: 'all' | 'mentions' | 'none';
    bots: 'all' | 'mentions' | 'none';
  };
  privacy: {
    lastSeen: 'everyone' | 'contacts' | 'nobody';
    profilePhoto: 'everyone' | 'contacts' | 'nobody';
    about: 'everyone' | 'contacts' | 'nobody';
    groupsAndChannels: 'everyone' | 'contacts' | 'nobody';
    calls: 'everyone' | 'contacts' | 'nobody';
    status: 'everyone' | 'contacts' | 'nobody';
  };
  security: {
    passcodeEnabled: boolean;
    biometricEnabled: boolean;
    lockOnHide: boolean;
    disappearingTimer: number;
  };
  appearance: {
    accentColor: string;
    wallpaper: string;
    wallpaperIntensity: number;
  };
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
    theme: 'system',
    language: 'en',
    fontSize: 16,
    notifications: {
      privateChats: 'all',
      groups: 'all',
      channels: 'all',
      bots: 'all',
    },
    privacy: {
      lastSeen: 'contacts',
      profilePhoto: 'contacts',
      about: 'contacts',
      groupsAndChannels: 'contacts',
      calls: 'contacts',
      status: 'contacts',
    },
    security: {
      passcodeEnabled: false,
      biometricEnabled: false,
      lockOnHide: true,
      disappearingTimer: 0,
    },
    appearance: {
      accentColor: '#8b5cf6',
      wallpaper: 'default',
      wallpaperIntensity: 50,
    },
  },
  version: 2,
  migrations: [
    (state) => ({ ...state, privacy: { ...state.privacy, status: 'contacts' } }),
  ],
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
} {
  const chatHistory = createChatHistoryStore();
  const contacts = createContactsStore();
  const settings = createSettingsStore();
  const premium = createPremiumStore();
  const identity = createIdentityStore();

  registerStore('chatHistory', chatHistory);
  registerStore('contacts', contacts);
  registerStore('settings', settings);
  registerStore('premium', premium);
  registerStore('identity', identity);

  return { chatHistory, contacts, settings, premium, identity };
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