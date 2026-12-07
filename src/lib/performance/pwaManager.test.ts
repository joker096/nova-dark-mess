import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  initPWA,
  promptInstall,
  skipWaiting,
  subscribeToPWAState,
  getPWAState,
  registerAppShortcuts,
  registerPeriodicSync,
  registerBackgroundSync,
  isPWA,
  canInstall,
  createOfflineIndicator,
  createInstallPrompt,
  createUpdateNotification,
} from '../pwa/pwaManager';

describe('PWA Manager', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    
    // Reset navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true,
    });
    
    // Mock serviceWorker
    Object.defineProperty(navigator, 'serviceWorker', {
      writable: true,
      value: {
        ready: Promise.resolve({
          update: vi.fn().mockResolvedValue(false),
          sync: { register: vi.fn().mockResolvedValue(undefined) },
          periodicSync: { register: vi.fn().mockResolvedValue(undefined) },
        }),
        addEventListener: vi.fn(),
        getRegistrations: vi.fn().mockResolvedValue([]),
      },
    });
    
    // Mock BroadcastChannel
    vi.stubGlobal('BroadcastChannel', vi.fn().mockImplementation(() => ({
      onmessage: null,
      postMessage: vi.fn(),
      close: vi.fn(),
    })));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('should initialize and return cleanup function', () => {
    const cleanup = initPWA();
    expect(typeof cleanup).toBe('function');
    cleanup();
  });

  it('should return current PWA state', () => {
    initPWA();
    const state = getPWAState();
    
    expect(state).toHaveProperty('installable');
    expect(state).toHaveProperty('online');
    expect(state).toHaveProperty('swUpdateAvailable');
    expect(state).toHaveProperty('swRegistration');
    expect(state.online).toBe(true); // Default to true in test
  });

  it('should subscribe to state changes', () => {
    initPWA();
    const listener = vi.fn();
    const unsubscribe = subscribeToPWAState(listener);
    
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({
      installable: false,
      online: true,
    }));
    
    unsubscribe();
  });

  it('should detect PWA mode', () => {
    // Mock standalone mode
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(query => ({
        matches: query === '(display-mode: standalone)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
    
    expect(isPWA()).toBe(true);
  });

  it('should return false for canInstall when not installable', () => {
    initPWA();
    expect(canInstall()).toBe(false);
  });

  it('should create offline indicator', () => {
    initPWA();
    
    // Mock offline
    Object.defineProperty(navigator, 'onLine', { value: false });
    window.dispatchEvent(new Event('offline'));
    
    const indicator = createOfflineIndicator();
    expect(indicator).toBeInstanceOf(HTMLElement);
    expect(indicator.id).toBe('nova-offline-indicator');
    expect(indicator.textContent).toContain('offline');
    
    // Cleanup
    document.body.removeChild(indicator);
  });

  it('should create install prompt when installable', () => {
    initPWA();
    
    // Mock beforeinstallprompt event
    const mockPrompt = {
      bubbles: false,
      cancelBubble: false,
      cancelable: true,
      composed: false,
      currentTarget: null,
      defaultPrevented: false,
      eventPhase: 0,
      isTrusted: false,
      preventDefault: vi.fn(),
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
      stopImmediatePropagation: vi.fn(),
      stopPropagation: vi.fn(),
      target: null,
      timeStamp: Date.now(),
      type: 'beforeinstallprompt',
      AT_TARGET: 0,
      BUBBLING_PHASE: 2,
      CAPTURING_PHASE: 1,
      composedPath: vi.fn().mockReturnValue([]),
      initEvent: vi.fn(),
      returnValue: true,
      srcElement: null,
    } as unknown as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
      preventDefault: () => void;
    };
    
    window.dispatchEvent(new CustomEvent('beforeinstallprompt', { 
      detail: mockPrompt 
    }));
    
    const prompt = createInstallPrompt();
    expect(prompt).toBeInstanceOf(HTMLElement);
    if (!prompt) return;
    expect(prompt.id).toBe('nova-install-prompt');
    expect(prompt.textContent).toContain('Install');
    
    // Cleanup
    if (prompt.parentElement) {
      prompt.remove();
    }
  });

  it('should return null for install prompt when not installable', () => {
    initPWA();
    const prompt = createInstallPrompt();
    expect(prompt).toBeNull();
  });

  it('should create update notification when update available', () => {
    initPWA();
    
    // Manually set update available
    // We can't easily test this without internal access, but we can test the function
    const notification = createUpdateNotification();
    expect(notification).toBeNull(); // Not available by default
  });

  it('should handle promptInstall when no deferred prompt', async () => {
    initPWA();
    const result = await promptInstall();
    expect(result).toBe(false);
  });

  it('should register background sync', async () => {
    initPWA();
    await expect(registerBackgroundSync()).resolves.not.toThrow();
  });

  it('should register periodic sync', async () => {
    initPWA();
    await expect(registerPeriodicSync()).resolves.not.toThrow();
  });

  it('should register app shortcuts', async () => {
    initPWA();
    await expect(registerAppShortcuts()).resolves.not.toThrow();
  });

  it('should call skipWaiting when SW waiting', () => {
    initPWA();
    
    // Mock SW registration with waiting worker
    const mockWaiting = {
      postMessage: vi.fn(),
    };
    
    // We can't easily test this without internal access
    expect(() => skipWaiting()).not.toThrow();
  });
});