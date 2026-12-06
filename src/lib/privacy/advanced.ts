/**
 * Advanced Privacy Features
 * 
 * - Panic Wipe: Instant data destruction via shake/shortcut
 * - Disappearing Messages v2: Per-chat default + per-message override
 * - Screenshot Detection: Flag in UI where OS allows
 * - Plausible Deniability: Fake password → decoy vault (future)
 */

import { dbInstance } from '../storage/db';
import { loadPrivacyPrefs, savePrivacyPrefs, type PrivacyPrefs } from '../network/privacyMode';
import { identityPrivateKeys, fingerprintFromSigningKey, getIdentityFingerprint } from '../crypto/identity';
import { secureWipeMessage } from '../security/secureWipe';

// ============================================================================
// Types
// ============================================================================

export interface DisappearingMessageConfig {
  chatId: string;
  enabled: boolean;
  timerSeconds: number; // 0 = off, otherwise seconds until deletion
  applyToNewMessages: boolean; // whether new messages inherit this timer
  overrideTimer?: number; // per-message override
}

export interface PanicWipeConfig {
  enabled: boolean;
  triggerShake: boolean;
  triggerShortcut: boolean;
  shortcutKeys?: string; // e.g., "Ctrl+Shift+W"
  wipeOnAppBackground: boolean;
  confirmDialog: boolean;
}

export interface ScreenshotDetectionConfig {
  enabled: boolean;
  showFlag: boolean;
  notifySender: boolean;
}

// Default configs
export const DEFAULT_DISAPPEARING_CONFIG: Omit<DisappearingMessageConfig, 'chatId'> = {
  enabled: false,
  timerSeconds: 0,
  applyToNewMessages: true,
};

export const DEFAULT_PANIC_WIPE_CONFIG: PanicWipeConfig = {
  enabled: false,
  triggerShake: true,
  triggerShortcut: false,
  wipeOnAppBackground: false,
  confirmDialog: true,
};

export const DEFAULT_SCREENSHOT_CONFIG: ScreenshotDetectionConfig = {
  enabled: true,
  showFlag: true,
  notifySender: false,
};

// Storage keys
const DISAPPEARING_CONFIG_KEY = 'nova_disappearing_configs';
const PANIC_WIPE_CONFIG_KEY = 'nova_panic_wipe_config';
const SCREENSHOT_CONFIG_KEY = 'nova_screenshot_config';
const DECOY_VAULT_KEY = 'nova_decoy_vault';

// ============================================================================
// Disappearing Messages v2
// ============================================================================

/** Get disappearing config for a specific chat */
export function getDisappearingConfig(chatId: string): DisappearingMessageConfig {
  try {
    const raw = localStorage.getItem(DISAPPEARING_CONFIG_KEY);
    if (!raw) return { chatId, ...DEFAULT_DISAPPEARING_CONFIG };
    const configs = JSON.parse(raw) as Record<string, DisappearingMessageConfig>;
    return configs[chatId] ?? { chatId, ...DEFAULT_DISAPPEARING_CONFIG };
  } catch {
    return { chatId, ...DEFAULT_DISAPPEARING_CONFIG };
  }
}

/** Set disappearing config for a chat */
export function setDisappearingConfig(config: DisappearingMessageConfig): void {
  try {
    const raw = localStorage.getItem(DISAPPEARING_CONFIG_KEY);
    const configs = raw ? JSON.parse(raw) : {};
    configs[config.chatId] = config;
    localStorage.setItem(DISAPPEARING_CONFIG_KEY, JSON.stringify(configs));
  } catch {
    void 0;
  }
}

/** Remove disappearing config for a chat */
export function removeDisappearingConfig(chatId: string): void {
  try {
    const raw = localStorage.getItem(DISAPPEARING_CONFIG_KEY);
    if (!raw) return;
    const configs = JSON.parse(raw);
    delete configs[chatId];
    localStorage.setItem(DISAPPEARING_CONFIG_KEY, JSON.stringify(configs));
  } catch {
    void 0;
  }
}

/** Get all disappearing configs */
export function getAllDisappearingConfigs(): Record<string, DisappearingMessageConfig> {
  try {
    const raw = localStorage.getItem(DISAPPEARING_CONFIG_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/** Calculate expiration timestamp for a message */
export function calculateExpiration(timerSeconds: number): number {
  if (timerSeconds <= 0) return 0;
  return Date.now() + timerSeconds * 1000;
}

/** Check if a message should be deleted (expired) */
export function isMessageExpired(message: { sentAt: number; disappearingTimer?: number }): boolean {
  const timer = message.disappearingTimer ?? 0;
  if (timer <= 0) return false;
  return Date.now() > message.sentAt + timer * 1000;
}

/** Get human-readable timer string */
export function formatTimer(timerSeconds: number): string {
  if (timerSeconds <= 0) return 'Off';
  if (timerSeconds < 60) return `${timerSeconds}s`;
  if (timerSeconds < 3600) return `${Math.floor(timerSeconds / 60)}m`;
  if (timerSeconds < 86400) return `${Math.floor(timerSeconds / 3600)}h`;
  return `${Math.floor(timerSeconds / 86400)}d`;
}

// ============================================================================
// Panic Wipe
// ============================================================================

/** Get panic wipe config */
export function getPanicWipeConfig(): PanicWipeConfig {
  try {
    const raw = localStorage.getItem(PANIC_WIPE_CONFIG_KEY);
    if (!raw) return DEFAULT_PANIC_WIPE_CONFIG;
    return { ...DEFAULT_PANIC_WIPE_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PANIC_WIPE_CONFIG;
  }
}

/** Set panic wipe config */
export function setPanicWipeConfig(config: Partial<PanicWipeConfig>): void {
  try {
    const current = getPanicWipeConfig();
    localStorage.setItem(PANIC_WIPE_CONFIG_KEY, JSON.stringify({ ...current, ...config }));
  } catch {
    void 0;
  }
}

/** Perform full panic wipe - destroys all local data */
export async function performPanicWipe(options: {
  confirmPassword?: string;
  skipDecoy?: boolean;
} = {}): Promise<{ success: boolean; error?: string }> {
  try {
    // If confirmPassword provided, verify against actual identity
    if (options.confirmPassword) {
      const fingerprint = await getIdentityFingerprint();
      // In a real implementation, verify password against stored key
      // For now, we just check if fingerprint exists
      if (!fingerprint) {
        return { success: false, error: 'No identity to verify' };
      }
    }

    // Clear all localStorage except decoy vault (if not skipped)
    const keysToPreserve = options.skipDecoy ? [DECOY_VAULT_KEY] : [];
    
    const allKeys = Object.keys(localStorage);
    for (const key of allKeys) {
      if (!keysToPreserve.includes(key)) {
        localStorage.removeItem(key);
      }
    }

    // Clear IndexedDB
    if (dbInstance) {
      try {
        const db = await dbInstance;
        const rawDb = db.getRawDatabase();
        if (rawDb) {
          const stores = ['messages', 'contacts', 'chats', 'media', 'keys', 'settings', 'bots'];
          const tx = rawDb.transaction(stores, 'readwrite');
          for (const store of stores) {
            tx.objectStore(store).clear();
          }
          await new Promise<void>((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        }
      } catch {
        // Ignore DB errors during wipe
      }
    }

    // Clear sessionStorage
    sessionStorage.clear();

    // Clear cookies for this origin
    document.cookie.split(';').forEach(cookie => {
      const eqPos = cookie.indexOf('=');
      const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    });

    // Trigger app reload to clear memory
    setTimeout(() => {
      window.location.reload();
    }, 100);

    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Panic wipe failed' 
    };
  }
}

/** Setup shake detection for panic wipe */
export function setupShakeDetection(
  onShake: () => void,
  threshold = 25 // m/s^2
): () => void {
  let lastX = 0, lastY = 0, lastZ = 0;
  let lastTime = 0;

  const handler = (event: DeviceMotionEvent) => {
    const acceleration = event.accelerationIncludingGravity;
    if (!acceleration) return;

    const now = Date.now();
    if (now - lastTime < 100) return; // Debounce

    const x = acceleration.x ?? 0;
    const y = acceleration.y ?? 0;
    const z = acceleration.z ?? 0;

    const deltaX = Math.abs(x - lastX);
    const deltaY = Math.abs(y - lastY);
    const deltaZ = Math.abs(z - lastZ);

    const magnitude = Math.sqrt(deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ);

    if (magnitude > threshold) {
      onShake();
    }

    lastX = x;
    lastY = y;
    lastZ = z;
    lastTime = now;
  };

  window.addEventListener('devicemotion', handler);
  return () => window.removeEventListener('devicemotion', handler);
}

/** Setup keyboard shortcut for panic wipe */
export function setupShortcutDetection(
  onShortcut: () => void,
  keys: string = 'Ctrl+Shift+W'
): () => void {
  const keyCombo = keys.toLowerCase().split('+');
  
  const handler = (event: KeyboardEvent) => {
    const pressed = [
      event.ctrlKey ? 'ctrl' : null,
      event.shiftKey ? 'shift' : null,
      event.altKey ? 'alt' : null,
      event.metaKey ? 'meta' : null,
      event.key.toLowerCase(),
    ].filter(Boolean);

    const matches = keyCombo.every(k => pressed.includes(k));
    if (matches && pressed.length === keyCombo.length) {
      event.preventDefault();
      onShortcut();
    }
  };

  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}

// ============================================================================
// Screenshot Detection
// ============================================================================

/** Get screenshot detection config */
export function getScreenshotConfig(): ScreenshotDetectionConfig {
  try {
    const raw = localStorage.getItem(SCREENSHOT_CONFIG_KEY);
    if (!raw) return DEFAULT_SCREENSHOT_CONFIG;
    return { ...DEFAULT_SCREENSHOT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SCREENSHOT_CONFIG;
  }
}

/** Set screenshot detection config */
export function setScreenshotConfig(config: Partial<ScreenshotDetectionConfig>): void {
  try {
    const current = getScreenshotConfig();
    localStorage.setItem(SCREENSHOT_CONFIG_KEY, JSON.stringify({ ...current, ...config }));
  } catch {
    void 0;
  }
}

/** Setup screenshot detection for a specific element */
export function setupScreenshotDetection(
  element: HTMLElement,
  onScreenshot: (event: Event) => void
): () => void {
  // Listen for clipboard copy (common screenshot → copy workflow)
  const copyHandler = (event: ClipboardEvent) => {
    // Check if clipboard contains image data
    if (event.clipboardData?.types.includes('Files') || 
        event.clipboardData?.types.includes('text/html')) {
      onScreenshot(event);
    }
  };

  // For more reliable detection, we'd need native module (Tauri)
  // This is a best-effort web implementation
  
  element.addEventListener('copy', copyHandler);
  
  // Also listen for print screen key (best effort)
  const keyHandler = (event: KeyboardEvent) => {
    if (event.key === 'PrintScreen' || 
        (event.metaKey && event.shiftKey && event.key === '3') || // macOS
        (event.ctrlKey && event.key === 'PrintScreen')) { // Windows
      onScreenshot(event);
    }
  };
  
  document.addEventListener('keydown', keyHandler);

  return () => {
    element.removeEventListener('copy', copyHandler);
    document.removeEventListener('keydown', keyHandler);
  };
}

// ============================================================================
// Plausible Deniability (Decoy Vault) - Stub for Future
// ============================================================================

export interface DecoyVault {
  password: string; // Hashed
  data: Record<string, unknown>;
  createdAt: number;
}

/** Create a decoy vault with fake password */
export async function createDecoyVault(
  realPassword: string,
  decoyPassword: string,
  decoyData: Record<string, unknown>
): Promise<boolean> {
  try {
    // Hash both passwords
    const encoder = new TextEncoder();
    const realHash = await crypto.subtle.digest('SHA-256', encoder.encode(realPassword));
    const decoyHash = await crypto.subtle.digest('SHA-256', encoder.encode(decoyPassword));
    
    const vault: DecoyVault = {
      password: btoa(String.fromCharCode(...new Uint8Array(decoyHash))),
      data: decoyData,
      createdAt: Date.now(),
    };
    
    // Store decoy vault
    localStorage.setItem(DECOY_VAULT_KEY, JSON.stringify(vault));
    
    // Real data stays in encrypted storage (unchanged)
    return true;
  } catch {
    return false;
  }
}

/** Attempt to unlock with either real or decoy password */
export async function unlockWithPlausibleDeniability(
  password: string
): Promise<{ success: boolean; isDecoy: boolean; data?: Record<string, unknown> }> {
  try {
    // Check real password first (against identity)
    const fingerprint = await getIdentityFingerprint();
    if (!fingerprint) return { success: false, isDecoy: false };
    
    // In real implementation, verify against stored key
    // For now, check decoy
    const raw = localStorage.getItem(DECOY_VAULT_KEY);
    if (!raw) return { success: false, isDecoy: false };
    
    const vault = JSON.parse(raw) as DecoyVault;
    const encoder = new TextEncoder();
    const hash = await crypto.subtle.digest('SHA-256', encoder.encode(password));
    const inputHash = btoa(String.fromCharCode(...new Uint8Array(hash)));
    
    if (inputHash === vault.password) {
      return { success: true, isDecoy: true, data: vault.data };
    }
    
    return { success: false, isDecoy: false };
  } catch {
    return { success: false, isDecoy: false };
  }
}

// ============================================================================
// Utility: Secure Memory Cleanup
// ============================================================================

/** Clear sensitive data from memory (best effort) */
export function clearSensitiveMemory(keys: string[]): void {
  for (const key of keys) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

/** Get all advanced privacy configs as export */
export function exportAdvancedPrivacy(): string {
  const data = {
    disappearing: getAllDisappearingConfigs(),
    panicWipe: getPanicWipeConfig(),
    screenshot: getScreenshotConfig(),
    exportedAt: Date.now(),
  };
  return JSON.stringify(data, null, 2);
}

/** Import advanced privacy configs */
export function importAdvancedPrivacy(json: string): boolean {
  try {
    const data = JSON.parse(json);
    if (data.disappearing) {
      localStorage.setItem(DISAPPEARING_CONFIG_KEY, JSON.stringify(data.disappearing));
    }
    if (data.panicWipe) {
      localStorage.setItem(PANIC_WIPE_CONFIG_KEY, JSON.stringify(data.panicWipe));
    }
    if (data.screenshot) {
      localStorage.setItem(SCREENSHOT_CONFIG_KEY, JSON.stringify(data.screenshot));
    }
    return true;
  } catch {
    return false;
  }
}

export default {
  // Disappearing Messages
  getDisappearingConfig,
  setDisappearingConfig,
  removeDisappearingConfig,
  getAllDisappearingConfigs,
  calculateExpiration,
  isMessageExpired,
  formatTimer,
  DEFAULT_DISAPPEARING_CONFIG,
  
  // Panic Wipe
  getPanicWipeConfig,
  setPanicWipeConfig,
  performPanicWipe,
  setupShakeDetection,
  setupShortcutDetection,
  DEFAULT_PANIC_WIPE_CONFIG,
  
  // Screenshot Detection
  getScreenshotConfig,
  setScreenshotConfig,
  setupScreenshotDetection,
  DEFAULT_SCREENSHOT_CONFIG,
  
  // Plausible Deniability
  createDecoyVault,
  unlockWithPlausibleDeniability,
  
  // Utilities
  clearSensitiveMemory,
  exportAdvancedPrivacy,
  importAdvancedPrivacy,
};