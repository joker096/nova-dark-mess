/**
 * Reaction Notifications — local storage for reaction notifications.
 * 
 * When someone reacts to your message, a notification is created.
 * Notifications are stored locally and can be viewed in the UI.
 */

export interface ReactionNotification {
  id: string;
  messageId: string;
  chatId: string;
  reactorFingerprint: string;
  reactorName: string;
  reactorAvatar?: string;
  emoji: string;
  timestamp: number;
  read: boolean;
}

const NOTIFICATIONS_KEY = 'nova_reaction_notifications_v1';
const MAX_NOTIFICATIONS = 500;

function generateId(): string {
  return `rn_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadReactionNotifications(): ReactionNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (n) =>
          typeof n === 'object' &&
          n !== null &&
          typeof n.id === 'string' &&
          typeof n.messageId === 'string' &&
          typeof n.chatId === 'string' &&
          typeof n.reactorFingerprint === 'string' &&
          typeof n.reactorName === 'string' &&
          typeof n.emoji === 'string' &&
          typeof n.timestamp === 'number' &&
          typeof n.read === 'boolean'
      ) as ReactionNotification[];
  } catch {
    return [];
  }
}

export function saveReactionNotifications(notifications: ReactionNotification[]): void {
  try {
    // Keep only the most recent notifications
    const sorted = [...notifications].sort((a, b) => b.timestamp - a.timestamp);
    const trimmed = sorted.slice(0, MAX_NOTIFICATIONS);
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(trimmed));
  } catch {
    /* storage unavailable */
  }
}

export function addReactionNotification(
  notification: Omit<ReactionNotification, 'id' | 'read' | 'timestamp'>
): ReactionNotification {
  const fullNotification: ReactionNotification = {
    ...notification,
    id: generateId(),
    read: false,
    timestamp: Date.now(),
  };
  const notifications = loadReactionNotifications();
  notifications.unshift(fullNotification);
  saveReactionNotifications(notifications);
  return fullNotification;
}

export function markReactionNotificationAsRead(id: string): void {
  const notifications = loadReactionNotifications();
  const notification = notifications.find((n) => n.id === id);
  if (notification) {
    notification.read = true;
    saveReactionNotifications(notifications);
  }
}

export function markAllReactionNotificationsAsRead(): void {
  const notifications = loadReactionNotifications();
  notifications.forEach((n) => { n.read = true; });
  saveReactionNotifications(notifications);
}

export function deleteReactionNotification(id: string): void {
  const notifications = loadReactionNotifications();
  const filtered = notifications.filter((n) => n.id !== id);
  saveReactionNotifications(filtered);
}

export function clearAllReactionNotifications(): void {
  try {
    localStorage.removeItem(NOTIFICATIONS_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function getUnreadReactionNotificationCount(): number {
  const notifications = loadReactionNotifications();
  return notifications.filter((n) => !n.read).length;
}

export function getReactionNotificationsForChat(chatId: string): ReactionNotification[] {
  const notifications = loadReactionNotifications();
  return notifications.filter((n) => n.chatId === chatId);
}

export function formatNotificationTime(timestamp: number, t?: (key: string, options?: { defaultValue?: string }) => string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  const getText = t ?? ((key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key);

  if (diffMins < 1) return getText('reactionNotifications.justNow', { defaultValue: 'Just now' });
  if (diffMins < 60) return getText('reactionNotifications.minutesAgo', { defaultValue: '{{count}}m ago' }).replace('{{count}}', String(diffMins));
  if (diffHours < 24) return getText('reactionNotifications.hoursAgo', { defaultValue: '{{count}}h ago' }).replace('{{count}}', String(diffHours));
  if (diffDays < 7) return getText('reactionNotifications.daysAgo', { defaultValue: '{{count}}d ago' }).replace('{{count}}', String(diffDays));
  return date.toLocaleDateString();
}