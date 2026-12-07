/**
 * Background Fetch Service
 *
 * Handles best-effort data synchronization for:
 * - New messages when the app resumes
 * - Contact updates
 * - Channel posts
 * - Mesh network presence
 *
 * Uses:
 * - Foreground/resume sync on native (Tauri 2 has no supported background-fetch plugin)
 * - Web Background Fetch API on browsers (limited support)
 * - Periodic sync as fallback
 */

import { isTauri } from '../utils/platform';

// Type extensions for experimental web APIs
interface BackgroundFetchManager {
  fetch(id: string, requests: Request[], options: BackgroundFetchOptions): Promise<BackgroundFetchRegistration>;
}

interface BackgroundFetchRegistration {
  id: string;
  uploadTotal: number;
  uploaded: number;
  downloadTotal: number;
  downloaded: number;
  result: string;
  failureReason: string;
  recordsAvailable: boolean;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

interface BackgroundFetchOptions {
  title?: string;
  icons?: Array<{ src: string; sizes: string; type: string }>;
  downloadTotal?: number;
  headers?: Record<string, string>;
}

interface ServiceWorkerRegistrationWithBackgroundFetch extends ServiceWorkerRegistration {
  backgroundFetch?: BackgroundFetchManager;
  periodicSync?: PeriodicSyncManager;
}

interface PeriodicSyncManager {
  register(tag: string, options: { minInterval: number }): Promise<void>;
  getTags(): Promise<string[]>;
  unregister(tag: string): Promise<void>;
}

type SyncCallback = () => Promise<void>;
let syncCallbacks: SyncCallback[] = [];
let backgroundFetchRegistered = false;

/**
 * Register background fetch
 */
export async function registerBackgroundFetch(): Promise<boolean> {
  if (backgroundFetchRegistered) return true;

  if (isTauri()) {
    return registerNativeBackgroundFetch();
  } else {
    return registerWebBackgroundFetch();
  }
}

/**
 * Native resume sync.
 *
 * There is no supported Tauri 2 background-fetch plugin in crates.io. Do not
 * register a phantom plugin or claim OS-scheduled work: run pending sync
 * callbacks when the WebView becomes active again instead.
 */
async function registerNativeBackgroundFetch(): Promise<boolean> {
  try {
    const syncOnResume = () => {
      if (document.visibilityState === 'visible') {
        void runSyncCallbacks();
      }
    };
    window.addEventListener('focus', syncOnResume);
    document.addEventListener('visibilitychange', syncOnResume);
    backgroundFetchRegistered = true;
    return true;
  } catch (error) {
    console.error('[BackgroundFetch] Native resume sync registration failed:', error);
    return false;
  }
}

/**
 * Web Background Fetch API (limited browser support)
 */
async function registerWebBackgroundFetch(): Promise<boolean> {
  if (!('BackgroundFetchManager' in window)) {
    console.warn('[BackgroundFetch] Web Background Fetch not supported');
    // Fallback to periodic sync
    return registerPeriodicSync();
  }

  try {
    const ready = await navigator.serviceWorker.ready;
    // Background Fetch is not in the TS DOM lib yet; the feature check above
    // guarantees the property exists by the time we get here.
    const registration = ready as ServiceWorkerRegistrationWithBackgroundFetch;
    const bgFetch = registration.backgroundFetch;

    if (!bgFetch) {
      console.warn('[BackgroundFetch] backgroundFetch not available on registration');
      return registerPeriodicSync();
    }

    // Background Fetch rejects an empty request list. A tiny same-origin
    // request is enough to wake the worker; the sync itself does not depend on
    // the response body.
    await bgFetch.fetch(
      'nova-sync',
      [new Request(new URL('/favicon.ico', window.location.href), { cache: 'no-store' })],
      {
        title: 'Nova Messenger Sync',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
        downloadTotal: 0,
      },
    );

    // Listen for background fetch events
    // `self` may not exist outside a (dedicated) worker context.
    if (typeof self !== 'undefined' && 'addEventListener' in self) {
      self.addEventListener('backgroundfetchsuccess', async () => {
        await runSyncCallbacks();
      });
    }

    backgroundFetchRegistered = true;
    return true;
  } catch (error) {
    console.error('[BackgroundFetch] Web registration failed:', error);
    return registerPeriodicSync();
  }
}

/**
 * Periodic Background Sync (fallback)
 */
async function registerPeriodicSync(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    console.warn('[BackgroundFetch] Periodic sync not supported');
    return false;
  }

  try {
    const ready = await navigator.serviceWorker.ready;
    const registration = ready as ServiceWorkerRegistrationWithBackgroundFetch;
    const periodicSync = registration.periodicSync;

    if (!periodicSync) {
      console.warn('[BackgroundFetch] periodicSync not available on registration');
      return false;
    }

    await periodicSync.register('nova-sync', {
      minInterval: 24 * 60 * 60 * 1000, // 24 hours
    });

    backgroundFetchRegistered = true;
    return true;
  } catch (error) {
    console.error('[BackgroundFetch] Periodic sync registration failed:', error);
    return false;
  }
}

/**
 * Register a sync callback
 */
export function onBackgroundSync(callback: SyncCallback): () => void {
  syncCallbacks.push(callback);
  return () => {
    syncCallbacks = syncCallbacks.filter((cb) => cb !== callback);
  };
}

/**
 * Run all sync callbacks
 */
async function runSyncCallbacks(): Promise<void> {
  console.log('[BackgroundFetch] Running sync callbacks...');
  const results = await Promise.allSettled(
    syncCallbacks.map((cb) => cb())
  );

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(`[BackgroundFetch] Sync callback ${index} failed:`, result.reason);
    }
  });
}

/**
 * Trigger immediate background sync (for testing or manual refresh)
 */
export async function triggerBackgroundSync(): Promise<void> {
  // Trigger the same safe foreground sync path on both native and web.
  await runSyncCallbacks();
}

/**
 * Check if background fetch is active
 */
export function isBackgroundFetchActive(): boolean {
  return backgroundFetchRegistered;
}

/**
 * Configure optional background sync.
 *
 * Native Tauri currently has no OS-scheduled background-fetch provider, so
 * options are intentionally not forwarded to a nonexistent native command.
 */
export async function configureBackgroundFetch(options: {
  minimumInterval?: number;
  enableOnMobile?: boolean;
  enableOnDesktop?: boolean;
}): Promise<void> {
  if (isTauri()) {
    void options;
    console.info('[BackgroundFetch] Native sync runs when the app resumes; OS scheduling is unavailable.');
  }
}