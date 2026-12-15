/**
 * Unified Push Notification Service
 *
 * Supports both:
 * - Web Push (Service Worker + VAPID) for browsers
 * - Native FCM/APNs is not configured in this repository; native registration returns null.
 *
 * The frontend calls registerForPush() which uses Web Push in browsers. Native
 * push remains unavailable until a real FCM/APNs provider is integrated.
 */

import { isTauri } from '../utils/platform';
import { isChatHidden } from '../chats/hiddenChatsStore';

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushMessage {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, unknown>;
  requireInteraction?: boolean;
  actions?: Array<{ action: string; title: string; icon?: string }>;
}

type PushCallback = (message: PushMessage) => void;

let pushListener: ((message: PushMessage) => void) | null = null;

/**
 * Check if we're running in Tauri (native app)
 */
function isNativeApp(): boolean {
  return isTauri();
}

/**
 * Register for push notifications
 * Returns the push token/endpoint for sending notifications from server
 */
export async function registerForPush(): Promise<string | null> {
  if (isNativeApp()) {
    return registerNativePush();
  } else {
    return registerWebPush();
  }
}

/**
 * Native push registration is intentionally disabled until FCM/APNs is integrated.
 */
async function registerNativePush(): Promise<string | null> {
  console.warn('[Push] Native FCM/APNs is not configured; no native push token is available.');
  return null;
}

/**
 * Web Push registration (Service Worker + VAPID)
 */
async function registerWebPush(): Promise<string | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.warn('[Push] Web Push not supported');
    return null;
  }

  const vapidKey = (import.meta.env.VITE_VAPID_PUBLIC_KEY || '').trim();
  if (!vapidKey) {
    console.warn('[Push] Web Push disabled: VITE_VAPID_PUBLIC_KEY is not configured');
    return null;
  }

  try {
    const applicationServerKey = urlBase64ToUint8Array(vapidKey);
    // A VAPID public key is an uncompressed P-256 point: 65 bytes, 0x04 first.
    if (applicationServerKey.length !== 65 || applicationServerKey[0] !== 0x04) {
      console.warn('[Push] Web Push disabled: VITE_VAPID_PUBLIC_KEY is not a valid P-256 key');
      return null;
    }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey as unknown as BufferSource,
    });

    // A PushSubscription contains endpoint and auth material. Never write it to logs.
    const token = JSON.stringify(subscription.toJSON());

    // Set up message listener
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && pushListener) {
        pushListener(event.data);
      }
    });

    return token;
  } catch (error) {
    console.error('[Push] Web Push registration failed:', error);
    return null;
  }
}

/**
 * Unregister from push notifications
 */
export async function unregisterFromPush(): Promise<void> {
  if (isNativeApp()) {
    // No native push provider is configured; local notification permission is separate.
    return;
  } else {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
      }
    } catch (error) {
      console.error('[Push] Web Push unregister failed:', error);
    }
  }
}

/**
 * Get current push token
 */
export async function getPushToken(): Promise<string | null> {
  if (isNativeApp()) {
    return null;
  } else {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        return JSON.stringify(subscription.toJSON());
      }
    } catch {
      // ignore
    }
    return null;
  }
}

/**
 * Set callback for incoming push messages
 */
export function setPushListener(callback: PushCallback): void {
  pushListener = callback;
}

/**
 * Show local notification (works both native and web)
 */
export async function showLocalNotification(message: PushMessage): Promise<void> {
  // Messages from chats hidden behind the PIN must not surface on the lock screen.
  const chatId = message.data?.chatId;
  if (typeof chatId === 'string' && isChatHidden(chatId)) return;
  if (typeof Notification === 'undefined' || Notification.permission === 'denied') return;
  let permission: NotificationPermission = Notification.permission;
  if (permission !== 'granted') permission = await Notification.requestPermission();
  if (permission !== 'granted') return;

  // `actions` is part of the Notifications spec but not of the TS lib yet.
  const options: NotificationOptions & {
    actions?: Array<{ action: string; title: string; icon?: string }>;
  } = {
    body: message.body,
    icon: message.icon,
    badge: message.badge,
    tag: message.tag,
    data: message.data,
    requireInteraction: message.requireInteraction,
    actions: message.actions,
  };
  new Notification(message.title, options);
}

/**
 * Request notification permission
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof Notification === 'undefined') return 'denied';
  return Notification.requestPermission();
}

/**
 * Check if notifications are supported
 */
export function isPushSupported(): boolean {
  if (isNativeApp()) return false;
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

/**
 * Convert VAPID public key to Uint8Array
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Type for optional return
 */
type Option<T> = T | null;
