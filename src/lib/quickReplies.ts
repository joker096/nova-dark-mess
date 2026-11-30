/**
 * Quick Replies / Message Templates — user-defined saved replies.
 * Stored locally in localStorage, synced via export/import if needed.
 */

const QUICK_REPLIES_KEY = 'nova_quick_replies_v1';

export interface QuickReply {
  id: string;
  name: string;          // Short name for display
  text: string;          // The template text
  category?: string;     // Optional category for grouping
  createdAt: number;
  updatedAt: number;
  useCount: number;      // How many times used
}

export const QUICK_REPLIES_CATEGORIES = [
  'General',
  'Work',
  'Personal',
  'Support',
  'Custom',
];

function readQuickReplies(): QuickReply[] {
  try {
    const raw = localStorage.getItem(QUICK_REPLIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQuickReplies(replies: QuickReply[]): void {
  try {
    localStorage.setItem(QUICK_REPLIES_KEY, JSON.stringify(replies));
  } catch {
    // Ignore quota errors
  }
}

/** Get all quick replies */
export function getQuickReplies(): QuickReply[] {
  return readQuickReplies();
}

/** Get quick replies by category */
export function getQuickRepliesByCategory(category: string): QuickReply[] {
  return readQuickReplies().filter(r => r.category === category);
}

/** Get a quick reply by ID */
export function getQuickReplyById(id: string): QuickReply | undefined {
  return readQuickReplies().find(r => r.id === id);
}

/** Add a new quick reply */
export function addQuickReply(reply: Omit<QuickReply, 'id' | 'createdAt' | 'updatedAt' | 'useCount'>): QuickReply {
  const replies = readQuickReplies();
  const newReply: QuickReply = {
    ...reply,
    id: `qr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    useCount: 0,
  };
  replies.push(newReply);
  writeQuickReplies(replies);
  return newReply;
}

/** Update a quick reply */
export function updateQuickReply(id: string, patch: Partial<QuickReply>): QuickReply | null {
  const replies = readQuickReplies();
  const idx = replies.findIndex(r => r.id === id);
  if (idx < 0) return null;
  replies[idx] = { ...replies[idx], ...patch, updatedAt: Date.now() };
  writeQuickReplies(replies);
  return replies[idx];
}

/** Remove a quick reply */
export function removeQuickReply(id: string): void {
  const replies = readQuickReplies().filter(r => r.id !== id);
  writeQuickReplies(replies);
}

/** Increment use count when a quick reply is used */
export function incrementQuickReplyUse(id: string): void {
  const replies = readQuickReplies();
  const idx = replies.findIndex(r => r.id === id);
  if (idx >= 0) {
    replies[idx].useCount += 1;
    replies[idx].updatedAt = Date.now();
    writeQuickReplies(replies);
  }
}

/** Get all categories */
export function getQuickReplyCategories(): string[] {
  return QUICK_REPLIES_CATEGORIES;
}

/** Search quick replies by name or text */
export function searchQuickReplies(query: string): QuickReply[] {
  const q = query.toLowerCase().trim();
  if (!q) return readQuickReplies();
  return readQuickReplies().filter(r =>
    r.name.toLowerCase().includes(q) ||
    r.text.toLowerCase().includes(q) ||
    (r.category && r.category.toLowerCase().includes(q))
  );
}

/** Export quick replies as JSON */
export function exportQuickReplies(): string {
  const replies = readQuickReplies();
  return JSON.stringify(replies, null, 2);
}

/** Import quick replies from JSON */
export function importQuickReplies(json: string): { success: boolean; added: number; errors: string[] } {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      return { success: false, added: 0, errors: ['Invalid format: expected array'] };
    }
    const existing = readQuickReplies();
    const existingIds = new Set(existing.map(r => r.id));
    let added = 0;
    const errors: string[] = [];

    for (const item of parsed) {
      if (!item.name || !item.text) {
        errors.push(`Skipped: missing name or text`);
        continue;
      }
      if (existingIds.has(item.id)) {
        // Update existing
        const idx = existing.findIndex(r => r.id === item.id);
        if (idx >= 0) {
          existing[idx] = { ...existing[idx], ...item, updatedAt: Date.now() };
        }
      } else {
        const newReply: QuickReply = {
          ...item,
          id: item.id && !existingIds.has(item.id) ? item.id : `qr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          createdAt: item.createdAt || Date.now(),
          updatedAt: Date.now(),
          useCount: item.useCount || 0,
        };
        existing.push(newReply);
        added++;
      }
    }
    writeQuickReplies(existing);
    return { success: true, added, errors };
  } catch (err) {
    return { success: false, added: 0, errors: [err instanceof Error ? err.message : 'Parse error'] };
  }
}