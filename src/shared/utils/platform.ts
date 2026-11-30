/**
 * Platform detection utilities
 * 
 * Platform-agnostic implementation that works in both browser and Node.js
 * (with appropriate polyfills for Node.js).
 */

// Re-export Node.js process for cross-platform compatibility
const isNode = typeof process !== 'undefined' && process.versions?.node !== undefined;

/**
 * Check if running in Tauri (native app)
 */
export function isTauri(): boolean {
  if (isNode) return false;
  return '__TAURI_INTERNALS__' in (globalThis as any);
}

/**
 * Check if running on mobile (iOS/Android)
 */
export function isMobile(): boolean {
  if (isNode) return false;
  if (isTauri()) {
    return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  }
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
}

/**
 * Check if running on iOS
 */
export function isIOS(): boolean {
  if (isNode) return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * Check if running on Android
 */
export function isAndroid(): boolean {
  if (isNode) return false;
  return /Android/i.test(navigator.userAgent);
}

/**
 * Check if running in a browser (not Tauri)
 */
export function isBrowser(): boolean {
  return !isTauri() && !isNode;
}

/**
 * Get platform name
 */
export function getPlatform(): 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'web' {
  if (isNode) return 'linux'; // Assume Linux for Node.js
  
  if (isTauri()) {
    if (isIOS()) return 'ios';
    if (isAndroid()) return 'android';
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'windows';
    if (ua.includes('Mac')) return 'macos';
    if (ua.includes('Linux')) return 'linux';
  }
  return 'web';
}

/**
 * Check if background fetch is supported
 */
export function isBackgroundFetchSupported(): boolean {
  if (isNode) return false;
  if (isTauri()) return true; // Native background fetch
  return 'BackgroundFetchManager' in window;
}

/**
 * Check if push notifications are supported
 */
export function isPushSupported(): boolean {
  if (isNode) return false;
  if (isTauri()) return true;
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

/**
 * Check if running in a secure context (HTTPS or localhost)
 */
export function isSecureContext(): boolean {
  if (isNode) return true;
  if (isTauri()) return true;
  return window.isSecureContext;
}

/**
 * Get user agent string (platform-agnostic)
 */
export function getUserAgent(): string {
  if (isNode) return `Node.js/${process.version}`;
  return navigator.userAgent;
}