/**
 * Persistence for per-chat list state (pinned / archived) so it survives reloads.
 * Stored as plain id lists; storage failures fall back silently to defaults.
 */

const PINNED_KEY = 'nova_chats_pinned';
const ARCHIVED_KEY = 'nova_chats_archived';

function readIds(key: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return null;
  }
}

function writeIds(key: string, ids: ReadonlySet<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // Storage may be full or unavailable; keep the in-memory state.
  }
}

/** Saved pinned ids, or `fallback` when nothing valid has been saved yet. */
export function loadPinnedChatIds(fallback: Iterable<string> = []): Set<string> {
  return readIds(PINNED_KEY) ?? new Set(fallback);
}

export function savePinnedChatIds(ids: ReadonlySet<string>): void {
  writeIds(PINNED_KEY, ids);
}

export function loadArchivedChatIds(): Set<string> {
  return readIds(ARCHIVED_KEY) ?? new Set();
}

export function saveArchivedChatIds(ids: ReadonlySet<string>): void {
  writeIds(ARCHIVED_KEY, ids);
}
