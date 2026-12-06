import { useCallback, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

/**
 * Platform-specific native integrations hook
 * Provides access to Android/iOS/desktop native features
 */

// Android Bubbles API
export interface AndroidBubbleData {
  id: string;
  chatId: string;
  name: string;
  message: string;
  timestamp: number;
  avatar?: string;
}

export async function createAndroidBubble(data: AndroidBubbleData): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('android:create_bubble', { data });
  }
}

export async function removeAndroidBubble(chatId: string): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('android:remove_bubble', { chatId });
  }
}

// iOS Live Activities
export interface LiveActivityData {
  id: string;
  chatId: string;
  name: string;
  message: string;
  timestamp: number;
  isTyping?: boolean;
}

export async function startLiveActivity(data: LiveActivityData): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('ios:start_live_activity', { data });
  }
}

export async function updateLiveActivity(data: LiveActivityData): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('ios:update_live_activity', { data });
  }
}

export async function endLiveActivity(chatId: string): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('ios:end_live_activity', { chatId });
  }
}

// Desktop tray badge
export async function setTrayBadge(count: number): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('set_unread_count', { count });
  }
}

// Native notifications
export async function sendNativeNotification(title: string, body: string): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('send_native_notification', { title, body });
  }
}

// Deep link handling
export interface DeepLinkData {
  type: 'chat' | 'channel' | 'bot' | 'invite';
  id: string;
  payload?: Record<string, unknown>;
}

export function useDeepLinkHandler(
  handler: (data: DeepLinkData) => void
): void {
  useEffect(() => {
    if (typeof window === 'undefined' || !window.__TAURI_INTERNALS__) return;

    let unlisten: (() => void) | null = null;

    const setupListener = async () => {
      const { listen } = await import('@tauri-apps/api/event');
      unlisten = await listen('tauri://deep-link', (event) => {
        const url = event.payload as string;
        const parsed = parseDeepLink(url);
        if (parsed) handler(parsed);
      });
    };

    setupListener();

    // Also check for initial deep link on app start
    const checkInitialLink = async () => {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const url = window.location.href;
      const parsed = parseDeepLink(url);
      if (parsed) handler(parsed);
    };

    checkInitialLink();

    return () => {
      if (unlisten) unlisten();
    };
  }, [handler]);
}

function parseDeepLink(url: string): DeepLinkData | null {
  try {
    const u = new URL(url);
    if (u.protocol !== 'nova:') return null;
    
    const path = u.pathname.slice(1); // remove leading /
    const parts = path.split('/');
    
    if (parts[0] === 'chat' && parts[1]) {
      return {
        type: 'chat',
        id: parts[1],
        payload: Object.fromEntries(u.searchParams),
      };
    }
    if (parts[0] === 'channel' && parts[1]) {
      return {
        type: 'channel',
        id: parts[1],
        payload: Object.fromEntries(u.searchParams),
      };
    }
    if (parts[0] === 'bot' && parts[1]) {
      return {
        type: 'bot',
        id: parts[1],
        payload: Object.fromEntries(u.searchParams),
      };
    }
    if (parts[0] === 'invite' && parts[1]) {
      return {
        type: 'invite',
        id: parts[1],
        payload: Object.fromEntries(u.searchParams),
      };
    }
    if (parts[0] === 'contact' && parts[1]) {
      return {
        type: 'invite',
        id: parts[1],
        payload: Object.fromEntries(u.searchParams),
      };
    }
    return null;
  } catch {
    return null;
  }
}

// Android Quick Settings tile
export async function updateQuickSettingsTile(
  label: string,
  icon: string,
  state: 'active' | 'inactive' | 'unavailable'
): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('android:update_quick_settings_tile', { label, icon, state });
  }
}

// iOS Shortcuts
export interface ShortcutData {
  name: string;
  phrase: string;
  action: string;
  parameters: Record<string, unknown>;
}

export async function donateShortcut(data: ShortcutData): Promise<void> {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
    await invoke('ios:donate_shortcut', { data });
  }
}

/**
 * Hook for managing chat bubbles/Live Activities
 */
export function useChatBubbles() {
  const updateBubble = useCallback(async (chatId: string, data: Partial<AndroidBubbleData>) => {
    try {
      await createAndroidBubble({ id: chatId, ...data } as AndroidBubbleData);
    } catch {
      // Not on Android or bubbles not supported
    }
  }, []);

  const removeBubble = useCallback(async (chatId: string) => {
    try {
      await removeAndroidBubble(chatId);
    } catch {
      // Not on Android or bubbles not supported
    }
  }, []);

  return { updateBubble, removeBubble };
}

/**
 * Hook for managing Live Activities
 */
export function useLiveActivities() {
  const start = useCallback(async (data: LiveActivityData) => {
    try {
      await startLiveActivity(data);
    } catch {
      // Not on iOS or Live Activities not supported
    }
  }, []);

  const update = useCallback(async (data: LiveActivityData) => {
    try {
      await updateLiveActivity(data);
    } catch {
      // Not on iOS or Live Activities not supported
    }
  }, []);

  const end = useCallback(async (chatId: string) => {
    try {
      await endLiveActivity(chatId);
    } catch {
      // Not on iOS or Live Activities not supported
    }
  }, []);

  return { start, update, end };
}