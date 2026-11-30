/**
 * Group admin action log — local audit trail of admin actions.
 *
 * Each group gets its own log stored in localStorage. Entries are append-only
 * and include action type, actor, target, timestamp, and optional metadata.
 * The log is not synced across devices — it's local bookkeeping.
 */

export type AdminActionType =
  | 'promote'
  | 'demote'
  | 'ban'
  | 'unban'
  | 'mute'
  | 'unmute'
  | 'kick'
  | 'invite_create'
  | 'invite_regenerate'
  | 'invite_revoke'
  | 'permissions_change'
  | 'slow_mode_change'
  | 'group_delete'
  | 'group_create'
  | 'member_join'
  | 'member_leave'
  | 'key_rotate'
  | 'topic_create'
  | 'topic_update'
  | 'topic_delete'
  | 'topic_pin'
  | 'topic_unpin'
  | 'topic_close'
  | 'topic_open';

export interface GroupAdminLogEntry {
  id: string;
  chatId: string;
  action: AdminActionType;
  actor: string; // fingerprint of admin who performed action
  actorName?: string; // display name if known
  target?: string; // fingerprint of affected member (if applicable)
  targetName?: string; // display name if known
  metadata?: Record<string, unknown>; // additional context (e.g., { slowModeSeconds: 30 })
  timestamp: number;
}

const LOG_KEY_PREFIX = 'nova_group_admin_log_';
const MAX_LOG_ENTRIES = 500; // cap per group

function storageKey(chatId: string): string {
  return `${LOG_KEY_PREFIX}${chatId}`;
}

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadGroupAdminLog(chatId: string): GroupAdminLogEntry[] {
  try {
    const raw = localStorage.getItem(storageKey(chatId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Validate entries have required fields
    return parsed.filter(
      (e) =>
        typeof e === 'object' &&
        e !== null &&
        typeof e.id === 'string' &&
        typeof e.chatId === 'string' &&
        typeof e.action === 'string' &&
        typeof e.actor === 'string' &&
        typeof e.timestamp === 'number'
    ) as GroupAdminLogEntry[];
  } catch {
    return [];
  }
}

export function saveGroupAdminLog(chatId: string, entries: GroupAdminLogEntry[]): void {
  try {
    // Keep only the most recent entries
    const trimmed = entries.slice(-MAX_LOG_ENTRIES);
    localStorage.setItem(storageKey(chatId), JSON.stringify(trimmed));
  } catch {
    /* storage unavailable */
  }
}

export function addGroupAdminLogEntry(
  chatId: string,
  entry: Omit<GroupAdminLogEntry, 'id' | 'chatId' | 'timestamp'>
): GroupAdminLogEntry {
  const fullEntry: GroupAdminLogEntry = {
    ...entry,
    id: generateId(),
    chatId,
    timestamp: Date.now(),
  };
  const log = loadGroupAdminLog(chatId);
  log.push(fullEntry);
  saveGroupAdminLog(chatId, log);
  return fullEntry;
}

export function clearGroupAdminLog(chatId: string): void {
  try {
    localStorage.removeItem(storageKey(chatId));
  } catch {
    /* storage unavailable */
  }
}

export function getGroupAdminLogStats(chatId: string): { total: number; byAction: Record<string, number> } {
  const log = loadGroupAdminLog(chatId);
  const byAction: Record<string, number> = {};
  for (const entry of log) {
    byAction[entry.action] = (byAction[entry.action] || 0) + 1;
  }
  return { total: log.length, byAction };
}

/** Helper to format action for display. */
export function formatAdminAction(action: AdminActionType, t: (key: string, opts?: { defaultValue: string }) => string): string {
  const key = `group.adminLog.action.${action}`;
  return t(key, { defaultValue: action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) });
}

/** Helper to format timestamp for display. */
export function formatAdminLogTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}