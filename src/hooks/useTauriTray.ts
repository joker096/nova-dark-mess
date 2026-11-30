import { useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { isTauri } from '../lib/utils/platform';

/**
 * Hook for Tauri system tray integration.
 * Provides functions to update unread count badge and send native notifications.
 * @param getTotalUnread Optional function to get total unread count for automatic badge updates
 */
export function useTauriTray(getTotalUnread?: () => number) {
  /**
   * Update the tray icon badge with unread count.
   * Shows a number badge on the tray icon (Windows/macOS/Linux).
   */
  const setUnreadCount = useCallback(async (count: number) => {
    if (!isTauri()) return;
    try {
      await invoke('set_unread_count', { count: Math.max(0, count) });
    } catch (error) {
      console.warn('Failed to update tray badge:', error);
    }
  }, []);

  /**
   * Send a native OS notification.
   * Works even when app is minimized to tray.
   */
  const sendNativeNotification = useCallback(async (title: string, body: string) => {
    if (!isTauri()) return;
    try {
      await invoke('send_native_notification', { title, body });
    } catch (error) {
      console.warn('Failed to send native notification:', error);
    }
  }, []);

  // Auto-update tray badge when getTotalUnread is provided
  useEffect(() => {
    if (!getTotalUnread || !isTauri()) return;
    
    const updateBadge = () => {
      const count = getTotalUnread();
      setUnreadCount(count);
    };

    updateBadge();
    
    // Also set up an interval to periodically update (in case of background changes)
    const interval = setInterval(updateBadge, 5000);
    return () => clearInterval(interval);
  }, [getTotalUnread, setUnreadCount]);

  /**
   * Listen for tray menu events from Rust side.
   * Currently handles: "new-chat", "open-settings"
   */
  useEffect(() => {
    if (!isTauri()) return;
    let unlistenNewChat: (() => void) | null = null;
    let unlistenOpenSettings: (() => void) | null = null;

    const setupListeners = async () => {
      try {
        const unlistenNewChatFn = await listen('new-chat', () => {
          window.dispatchEvent(new CustomEvent('tauri:new-chat'));
        });
        
        const unlistenOpenSettingsFn = await listen('open-settings', () => {
          window.dispatchEvent(new CustomEvent('tauri:open-settings'));
        });

        unlistenNewChat = unlistenNewChatFn;
        unlistenOpenSettings = unlistenOpenSettingsFn;
      } catch (error) {
        console.warn('Failed to set up Tauri tray listeners:', error);
      }
    };

    setupListeners();

    return () => {
      unlistenNewChat?.();
      unlistenOpenSettings?.();
    };
  }, []);

  return {
    setUnreadCount,
    sendNativeNotification,
  };
}

/**
 * Hook to track unread messages and update tray badge automatically.
 * Call this when unread count changes.
 */
export function useUnreadCountTracker(getTotalUnread: () => number) {
  const { setUnreadCount } = useTauriTray();

  // Event-driven update
  useEffect(() => {
    const handler = () => {
      const count = getTotalUnread();
      setUnreadCount(count);
    };

    // Initial update
    handler();

    // Listen for unread count changes
    window.addEventListener('unread-count-changed', handler);

    return () => {
      window.removeEventListener('unread-count-changed', handler);
    };
  }, [getTotalUnread, setUnreadCount]);
}

/**
 * Notify all tray trackers that unread count has changed.
 * Call this when unread messages are added/removed.
 */
export function notifyUnreadCountChanged() {
  window.dispatchEvent(new CustomEvent('unread-count-changed'));
}

/**
 * Hook to send native notifications for new messages.
 * Call this when a new message arrives and app is not focused.
 */
export function useNativeNotifications() {
  const { sendNativeNotification } = useTauriTray();

  const notifyNewMessage = useCallback(async (senderName: string, preview: string, chatName?: string) => {
    const title = chatName ? `${senderName} in ${chatName}` : senderName;
    await sendNativeNotification(title, preview);
  }, [sendNativeNotification]);

  const notifyMention = useCallback(async (senderName: string, chatName: string, preview: string) => {
    await sendNativeNotification(
      `Mention from ${senderName}`,
      `${chatName}: ${preview}`
    );
  }, [sendNativeNotification]);

  return {
    notifyNewMessage,
    notifyMention,
    sendNativeNotification,
  };
}

export default useTauriTray;