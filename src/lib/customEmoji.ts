/**
 * Custom Emoji — user-uploaded emoji that can be used inline in messages.
 * Stored locally in localStorage, synced via export/import if needed.
 */

import { StickerData } from '../types/messenger';

const CUSTOM_EMOJI_KEY = 'nova_custom_emoji_v1';

export interface CustomEmoji {
  id: string;
  name: string;          // Short name for :name: syntax
  imageUrl: string;      // Base64 data URL or blob URL
  tags: string[];
  createdAt: number;
  /** Optional pack ID for grouping */
  packId?: string;
}

export interface CustomEmojiPack {
  id: string;
  name: string;
  emojiIds: string[];
  createdAt: number;
}

function readCustomEmoji(): CustomEmoji[] {
  try {
    const raw = localStorage.getItem(CUSTOM_EMOJI_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomEmoji(emoji: CustomEmoji[]): void {
  try {
    localStorage.setItem(CUSTOM_EMOJI_KEY, JSON.stringify(emoji));
  } catch {
    // Ignore quota errors
  }
}

/** Get all custom emoji */
export function getCustomEmoji(): CustomEmoji[] {
  return readCustomEmoji();
}

/** Get a custom emoji by ID */
export function getCustomEmojiById(id: string): CustomEmoji | undefined {
  return readCustomEmoji().find(e => e.id === id);
}

/** Get a custom emoji by name (for :name: syntax) */
export function getCustomEmojiByName(name: string): CustomEmoji | undefined {
  return readCustomEmoji().find(e => e.name.toLowerCase() === name.toLowerCase());
}

/** Add a new custom emoji */
export function addCustomEmoji(emoji: Omit<CustomEmoji, 'id' | 'createdAt'>): CustomEmoji {
  const emojis = readCustomEmoji();
  const newEmoji: CustomEmoji = {
    ...emoji,
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    createdAt: Date.now(),
  };
  emojis.push(newEmoji);
  writeCustomEmoji(emojis);
  return newEmoji;
}

/** Remove a custom emoji by ID */
export function removeCustomEmoji(id: string): void {
  const emojis = readCustomEmoji().filter(e => e.id !== id);
  writeCustomEmoji(emojis);
}

/** Update a custom emoji */
export function updateCustomEmoji(id: string, patch: Partial<CustomEmoji>): CustomEmoji | null {
  const emojis = readCustomEmoji();
  const idx = emojis.findIndex(e => e.id === id);
  if (idx < 0) return null;
  emojis[idx] = { ...emojis[idx], ...patch };
  writeCustomEmoji(emojis);
  return emojis[idx];
}

/** Get all custom emoji as StickerData-compatible entries for the picker */
export function getCustomEmojiAsStickers(): StickerData[] {
  return readCustomEmoji().map(e => ({
    id: e.id,
    packId: e.packId || 'custom',
    packName: 'Custom Emoji',
    name: e.name,
    emoji: e.name,
    imageUrl: e.imageUrl,
    thumbUrl: e.imageUrl,
    access: 'free',
    tags: e.tags,
    animated: false,
  }));
}

/** Search custom emoji by name/tags */
export function searchCustomEmoji(query: string): CustomEmoji[] {
  const q = query.toLowerCase().trim();
  if (!q) return readCustomEmoji();
  return readCustomEmoji().filter(e =>
    e.name.toLowerCase().includes(q) ||
    e.tags.some(tag => tag.toLowerCase().includes(q))
  );
}

/** Export custom emoji as JSON */
export function exportCustomEmoji(): string {
  const emojis = readCustomEmoji();
  return JSON.stringify(emojis, null, 2);
}

/** Import custom emoji from JSON */
export function importCustomEmoji(json: string): { success: boolean; added: number; errors: string[] } {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      return { success: false, added: 0, errors: ['Invalid format: expected array'] };
    }
    const existing = readCustomEmoji();
    const existingNames = new Set(existing.map(e => e.name.toLowerCase()));
    const existingIds = new Set(existing.map(e => e.id));
    let added = 0;
    const errors: string[] = [];

    for (const item of parsed) {
      if (!item.name || !item.imageUrl) {
        errors.push(`Skipped: missing name or imageUrl`);
        continue;
      }
      if (existingNames.has(item.name.toLowerCase())) {
        errors.push(`Skipped duplicate name: ${item.name}`);
        continue;
      }
      const newEmoji: CustomEmoji = {
        id: item.id && !existingIds.has(item.id) ? item.id : `custom_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        name: item.name,
        imageUrl: item.imageUrl,
        tags: Array.isArray(item.tags) ? item.tags : [],
        createdAt: item.createdAt || Date.now(),
        packId: item.packId,
      };
      existing.push(newEmoji);
      added++;
    }
    writeCustomEmoji(existing);
    return { success: true, added, errors };
  } catch (err) {
    return { success: false, added: 0, errors: [err instanceof Error ? err.message : 'Parse error'] };
  }
}