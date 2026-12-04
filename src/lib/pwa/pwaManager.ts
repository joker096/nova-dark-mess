/**
 * PWA Manager - Install Prompt & Offline Indicators
 *
 * Handles:
 * - BeforeInstallPromptEvent for custom install button
 * - Online/offline detection with UI indicators
 * - Service worker update notifications
 * - App shortcuts registration
 * - Background sync registration
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

interface PWAState {
  installable: boolean;
  online: boolean;
  swUpdateAvailable: boolean;
  swRegistration: ServiceWorkerRegistration | null;
}

let pwaState: PWAState = {
  installable: false,
  online: navigator.onLine,
  swUpdateAvailable: false,
  swRegistration: null,
};

const stateListeners = new Set<(state: PWAState) => void>();

function notifyListeners(): void {
  for (const listener of stateListeners) {
    listener({ ...pwaState });
  }
}

let deferredPrompt: InstallPromptEvent | null = null;
let swUpdateCheckInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Initialize PWA features
 */
export function initPWA(): () => void {
  // Listen for install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as InstallPromptEvent;
    pwaState.installable = true;
    notifyListeners();
  });

  // Track install outcome
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    pwaState.installable = false;
    notifyListeners();
    console.log('[PWA] App installed');
  });

  // Online/offline detection
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  // Service worker updates
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // New SW took control - reload for updates
      if (pwaState.swRegistration) {
        window.location.reload();
      }
    });

    // Check for updates periodically
    swUpdateCheckInterval = setInterval(checkForSWUpdate, 60 * 60 * 1000); // Hourly
    checkForSWUpdate(); // Initial check
  }

  // Broadcast channel for cross-tab sync
  try {
    const channel = new BroadcastChannel('nova-pwa-state');
    channel.onmessage = (event) => {
      if (event.data?.type === 'pwa-state-sync') {
        pwaState = { ...pwaState, ...event.data.state };
        notifyListeners();
      }
    };
  } catch {
    // BroadcastChannel not supported
  }

  return () => {
    window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    if (swUpdateCheckInterval) clearInterval(swUpdateCheckInterval);
  };
}

function handleInstallPrompt(e: Event): void {
  e.preventDefault();
  deferredPrompt = e as InstallPromptEvent;
  pwaState.installable = true;
  notifyListeners();
}

function handleOnline(): void {
  pwaState.online = true;
  notifyListeners();
  
  // Trigger background sync if supported
  if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
    navigator.serviceWorker.ready.then((reg) => {
      (reg as any).sync?.register('nova-sync-messages').catch(() => {});
    });
  }
}

function handleOffline(): void {
  pwaState.online = false;
  notifyListeners();
}

async function checkForSWUpdate(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  
  try {
    const registration = await navigator.serviceWorker.ready;
    pwaState.swRegistration = registration;
    
    const updateFound = await registration.update();
    if (updateFound) {
      pwaState.swUpdateAvailable = true;
      notifyListeners();
    }
  } catch (err) {
    console.warn('[PWA] SW update check failed:', err);
  }
}

/**
 * Prompt user to install the PWA
 */
export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  
  try {
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    
    if (choice.outcome === 'accepted') {
      console.log('[PWA] User accepted install');
    } else {
      console.log('[PWA] User dismissed install');
    }
    
    deferredPrompt = null;
    pwaState.installable = false;
    notifyListeners();
    
    return choice.outcome === 'accepted';
  } catch (err) {
    console.error('[PWA] Install prompt failed:', err);
    return false;
  }
}

/**
 * Skip waiting for service worker update
 */
export function skipWaiting(): void {
  if (pwaState.swRegistration?.waiting) {
    pwaState.swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
  }
}

/**
 * Subscribe to PWA state changes
 */
export function subscribeToPWAState(listener: (state: PWAState) => void): () => void {
  stateListeners.add(listener);
  listener({ ...pwaState }); // Initial state
  
  return () => {
    stateListeners.delete(listener);
  };
}

/**
 * Get current PWA state
 */
export function getPWAState(): PWAState {
  return { ...pwaState };
}

/**
 * Register app shortcuts
 */
export async function registerAppShortcuts(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  
  try {
    const registration = await navigator.serviceWorker.ready;
    
    // App shortcuts are defined in manifest, but we can also
    // register them dynamically if needed
    if ('shortcuts' in registration) {
      // Dynamic shortcuts not widely supported yet
    }
  } catch {
    // Shortcuts not supported
  }
}

/**
 * Register periodic background sync
 */
export async function registerPeriodicSync(): Promise<void> {
  if (!('serviceWorker' in navigator) || !('periodicSync' in window.ServiceWorkerRegistration.prototype)) {
    return;
  }
  
  try {
    const registration = await navigator.serviceWorker.ready;
    await (registration as any).periodicSync.register('nova-background-sync', {
      minInterval: 15 * 60 * 1000, // 15 minutes
    });
    console.log('[PWA] Periodic background sync registered');
  } catch (err) {
    console.warn('[PWA] Periodic sync registration failed:', err);
  }
}

/**
 * Register background sync for offline messages
 */
export async function registerBackgroundSync(tag = 'nova-sync-messages'): Promise<void> {
  if (!('serviceWorker' in navigator) || !('sync' in window.ServiceWorkerRegistration.prototype)) {
    return;
  }
  
  try {
    const registration = await navigator.serviceWorker.ready;
    await (registration as any).sync.register(tag);
  } catch (err) {
    console.warn('[PWA] Background sync registration failed:', err);
  }
}

/**
 * Check if app is running as PWA
 */
export function isPWA(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches ||
         (window.navigator as any).standalone === true ||
         document.referrer.includes('android-app://');
}

/**
 * Check if app can be installed
 */
export function canInstall(): boolean {
  return pwaState.installable && !isPWA();
}

/**
 * Show offline indicator UI
 */
export function createOfflineIndicator(): HTMLElement {
  const indicator = document.createElement('div');
  indicator.id = 'nova-offline-indicator';
  indicator.setAttribute('role', 'status');
  indicator.setAttribute('aria-live', 'polite');
  indicator.style.cssText = `
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--nova-error, #ff4444);
    color: white;
    padding: 8px 16px;
    text-align: center;
    font-size: 14px;
    z-index: 10000;
    transform: translateY(100%);
    transition: transform 0.3s ease;
    box-shadow: 0 -2px 10px rgba(0,0,0,0.2);
  `;
  indicator.textContent = 'You\'re offline. Messages will sync when reconnected.';
  
  // Show/hide based on online status
  const updateVisibility = () => {
    if (!pwaState.online) {
      indicator.style.transform = 'translateY(0)';
    } else {
      indicator.style.transform = 'translateY(100%)';
    }
  };
  
  const unsubscribe = subscribeToPWAState(updateVisibility);
  updateVisibility();
  
  // Cleanup on remove
  const observer = new MutationObserver(() => {
    if (!document.body.contains(indicator)) {
      unsubscribe();
      observer.disconnect();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  
  return indicator;
}

/**
 * Show install prompt UI
 */
export function createInstallPrompt(): HTMLElement | null {
  if (!canInstall()) return null;
  
  const prompt = document.createElement('div');
  prompt.id = 'nova-install-prompt';
  prompt.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: var(--nova-surface, #1a1a2e);
    border: 1px solid var(--nova-border, #333);
    border-radius: 12px;
    padding: 16px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 9999;
    max-width: 320px;
    animation: slideUp 0.3s ease;
  `;
  
  // Add animation styles
  if (!document.getElementById('nova-install-styles')) {
    const style = document.createElement('style');
    style.id = 'nova-install-styles';
    style.textContent = `
      @keyframes slideUp {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes slideDown {
        from { opacity: 1; transform: translateY(0); }
        to { opacity: 0; transform: translateY(20px); }
      }
    `;
    document.head.appendChild(style);
  }
  
  prompt.innerHTML = `
    <div style="display: flex; align-items: flex-start; gap: 12px;">
      <div style="flex: 1;">
        <strong style="color: var(--nova-text, #fff);">Install Nova Dark Messenger</strong>
        <p style="margin: 8px 0 0; color: var(--nova-text-muted, #888); font-size: 13px;">
          Get faster access, offline support & native notifications
        </p>
      </div>
      <button id="nova-install-btn" style="
        background: var(--nova-accent, #00d4aa);
        color: var(--nova-bg, #090a0e);
        border: none;
        border-radius: 8px;
        padding: 8px 16px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      ">Install</button>
      <button id="nova-dismiss-btn" style="
        background: transparent;
        color: var(--nova-text-muted, #888);
        border: none;
        padding: 8px;
        cursor: pointer;
        font-size: 18px;
        line-height: 1;
      " aria-label="Dismiss">✕</button>
    </div>
  `;
  
  const installBtn = prompt.querySelector('#nova-install-btn') as HTMLButtonElement;
  const dismissBtn = prompt.querySelector('#nova-dismiss-btn') as HTMLButtonElement;
  
  installBtn.addEventListener('click', async () => {
    await promptInstall();
    prompt.style.animation = 'slideDown 0.3s ease';
    setTimeout(() => prompt.remove(), 300);
  });
  
  dismissBtn.addEventListener('click', () => {
    prompt.style.animation = 'slideDown 0.3s ease';
    setTimeout(() => prompt.remove(), 300);
  });
  
  // Auto-dismiss after 30 seconds
  setTimeout(() => {
    if (document.body.contains(prompt)) {
      prompt.style.animation = 'slideDown 0.3s ease';
      setTimeout(() => prompt.remove(), 300);
    }
  }, 30000);
  
  return prompt;
}

/**
 * Show SW update notification
 */
export function createUpdateNotification(): HTMLElement | null {
  if (!pwaState.swUpdateAvailable) return null;
  
  const notification = document.createElement('div');
  notification.id = 'nova-update-notification';
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--nova-surface, #1a1a2e);
    border: 1px solid var(--nova-border, #333);
    border-radius: 12px;
    padding: 16px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 9999;
    max-width: 360px;
    animation: slideDown 0.3s ease;
  `;
  
  notification.innerHTML = `
    <div style="display: flex; align-items: flex-start; gap: 12px;">
      <div style="flex: 1;">
        <strong style="color: var(--nova-text, #fff);">Update Available</strong>
        <p style="margin: 8px 0 0; color: var(--nova-text-muted, #888); font-size: 13px;">
          A new version of Nova Dark Messenger is ready. Refresh to update.
        </p>
      </div>
      <button id="nova-update-btn" style="
        background: var(--nova-accent, #00d4aa);
        color: var(--nova-bg, #090a0e);
        border: none;
        border-radius: 8px;
        padding: 8px 16px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      ">Refresh Now</button>
      <button id="nova-update-later-btn" style="
        background: transparent;
        color: var(--nova-text-muted, #888);
        border: none;
        padding: 8px;
        cursor: pointer;
        font-size: 18px;
        line-height: 1;
      " aria-label="Dismiss">✕</button>
    </div>
  `;
  
  const updateBtn = notification.querySelector('#nova-update-btn') as HTMLButtonElement;
  const laterBtn = notification.querySelector('#nova-update-later-btn') as HTMLButtonElement;
  
  updateBtn.addEventListener('click', () => {
    skipWaiting();
    window.location.reload();
  });
  
  laterBtn.addEventListener('click', () => {
    notification.style.animation = 'slideUp 0.3s ease reverse';
    setTimeout(() => notification.remove(), 300);
  });
  
  return notification;
}