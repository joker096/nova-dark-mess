/**
 * Screen security utilities for preventing screenshots and screen recording
 * on sensitive content (secret chats, PIN entry, etc.)
 */

let screenSecurityEnabled = false;
let originalVisibilityHandler: (() => void) | null = null;

export function enableScreenSecurity(): void {
  if (screenSecurityEnabled) return;
  screenSecurityEnabled = true;

  // 1. Disable screenshot via CSS (works on some browsers)
  const style = document.createElement('style');
  style.id = 'nova-screen-security-style';
  style.textContent = `
    .nova-screen-secure {
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
    }
    /* Prevent print screen on some browsers */
    @media print {
      .nova-screen-secure {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);

  // 2. Add class to body for CSS-based protection
  document.body.classList.add('nova-screen-secure');

  // 3. Detect print/screenshot attempts (limited browser support)
  const handleBeforePrint = () => {
    document.body.classList.add('nova-printing');
  };
  const handleAfterPrint = () => {
    document.body.classList.remove('nova-printing');
  };
  window.addEventListener('beforeprint', handleBeforePrint);
  window.addEventListener('afterprint', handleAfterPrint);

  // 4. Visibility change handler - lock on hide if configured
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      document.body.classList.add('nova-background');
    } else {
      document.body.classList.remove('nova-background');
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);
  originalVisibilityHandler = handleVisibilityChange;

  // 4. Android FLAG_SECURE equivalent via WebView (if running in Tauri/Android WebView)
  if (isAndroidWebView()) {
    enableAndroidFlagSecure();
  }
}

export function disableScreenSecurity(): void {
  if (!screenSecurityEnabled) return;
  screenSecurityEnabled = false;

  // Remove styles
  const style = document.getElementById('nova-screen-security-style');
  if (style) style.remove();

  document.body.classList.remove('nova-screen-secure');
  document.body.classList.remove('nova-printing');
  document.body.classList.remove('nova-background');

  if (originalVisibilityHandler) {
    document.removeEventListener('visibilitychange', originalVisibilityHandler);
    originalVisibilityHandler = null;
  }

  window.removeEventListener('beforeprint', handleBeforePrint);
  window.removeEventListener('afterprint', handleAfterPrint);
}

function handleBeforePrint() {
  document.body.classList.add('nova-printing');
}

function handleAfterPrint() {
  document.body.classList.remove('nova-printing');
}

function isAndroidWebView(): boolean {
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('android') && (ua.includes('wv') || ua.includes('webview'));
}

async function enableAndroidFlagSecure(): Promise<void> {
  try {
    if (window.__TAURI_INTERNALS__) {
      // In Tauri, we can invoke native Android FLAG_SECURE
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('enable_flag_secure');
    }
  } catch {
    // Not in Tauri or invoke failed
  }
}

/**
 * Hook for React components to enable/disable screen security
 */
export function useScreenSecurity(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  
  if (enabled) {
    enableScreenSecurity();
  } else {
    disableScreenSecurity();
  }
}

/**
 * Keyboard security - disable autocorrect, autocomplete, spellcheck
 * for sensitive inputs (PIN, passwords, recovery phrases)
 */
export function secureInputAttributes(): Record<string, string> {
  return {
    autoComplete: 'off',
    autoCorrect: 'off',
    autoCapitalize: 'off',
    spellCheck: 'false',
    inputMode: 'numeric',
    enterKeyHint: 'done',
  };
}

/**
 * Apply secure input attributes to an input element
 */
export function makeInputSecure(input: HTMLInputElement): void {
  Object.entries(secureInputAttributes()).forEach(([key, value]) => {
    input.setAttribute(key, value);
  });
}