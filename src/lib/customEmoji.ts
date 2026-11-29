import { StickerData, StickerPack } from '../types/messenger';

const CUSTOM_EMOJI_PREFIX = 'nova_custom_emoji_';
const CUSTOM_EMOJI_PACKS_KEY = 'nova_custom_emoji_packs';
const CUSTOM_EMOJI_CHANGE_EVENT = 'nova:custom-emoji:change';

export interface CustomEmojiPack extends StickerPack {
  isCustom: true;
  ownerFingerprint: string;
  createdAt: number;
  updatedAt: number;
}

export interface CustomEmojiItem {
  id: string;
  packId: string;
  name: string;
  emoji: string;
  imageUrl: string;
  thumbUrl?: string;
  animationUrl?: string;
  animated: boolean;
  sortOrder: number;
  createdAt: number;
}

export function getCustomEmojiPacks(): CustomEmojiPack[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(CUSTOM_EMOJI_PACKS_KEY);
    if (!data) return [];
    const packs = JSON.parse(data) as CustomEmojiPack[];
    return packs.filter(p => p.isCustom);
  } catch {
    return [];
  }
}

export function getCustomEmojiPack(packId: string): CustomEmojiPack | undefined {
  return getCustomEmojiPacks().find(p => p.id === packId);
}

export function saveCustomEmojiPack(pack: CustomEmojiPack): void {
  if (typeof window === 'undefined') return;
  try {
    const packs = getCustomEmojiPacks();
    const existingIndex = packs.findIndex(p => p.id === pack.id);
    if (existingIndex >= 0) {
      packs[existingIndex] = { ...pack, updatedAt: Date.now() };
    } else {
      packs.push(pack);
    }
    localStorage.setItem(CUSTOM_EMOJI_PACKS_KEY, JSON.stringify(packs));
    window.dispatchEvent(new CustomEvent(CUSTOM_EMOJI_CHANGE_EVENT, { detail: { packId: pack.id } }));
  } catch { }
}

export function deleteCustomEmojiPack(packId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const packs = getCustomEmojiPacks().filter(p => p.id !== packId);
    localStorage.setItem(CUSTOM_EMOJI_PACKS_KEY, JSON.stringify(packs));
    window.dispatchEvent(new CustomEvent(CUSTOM_EMOJI_CHANGE_EVENT, { detail: { packId, deleted: true } }));
  } catch { }
}

export function getCustomEmojiItems(packId: string): CustomEmojiItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const key = `${CUSTOM_EMOJI_PREFIX}${packId}`;
    const data = localStorage.getItem(key);
    if (!data) return [];
    return JSON.parse(data) as CustomEmojiItem[];
  } catch {
    return [];
  }
}

export function addCustomEmojiItem(packId: string, item: Omit<CustomEmojiItem, 'createdAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const items = getCustomEmojiItems(packId);
    items.push({ ...item, createdAt: Date.now() });
    const key = `${CUSTOM_EMOJI_PREFIX}${packId}`;
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CUSTOM_EMOJI_CHANGE_EVENT, { detail: { packId, itemId: item.id } }));
  } catch { }
}

export function removeCustomEmojiItem(packId: string, itemId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const items = getCustomEmojiItems(packId).filter(i => i.id !== itemId);
    const key = `${CUSTOM_EMOJI_PREFIX}${packId}`;
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CUSTOM_EMOJI_CHANGE_EVENT, { detail: { packId, itemId, deleted: true } }));
  } catch { }
}

export function updateCustomEmojiItem(packId: string, itemId: string, updates: Partial<CustomEmojiItem>): void {
  if (typeof window === 'undefined') return;
  try {
    const items = getCustomEmojiItems(packId).map(i => i.id === itemId ? { ...i, ...updates } : i);
    const key = `${CUSTOM_EMOJI_PREFIX}${packId}`;
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CUSTOM_EMOJI_CHANGE_EVENT, { detail: { packId, itemId } }));
  } catch { }
}

export function reorderCustomEmojiItems(packId: string, itemIds: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const items = getCustomEmojiItems(packId);
    const itemMap = new Map(items.map(i => [i.id, i]));
    const reordered = itemIds.map((id, index) => {
      const item = itemMap.get(id);
      return item ? { ...item, sortOrder: index } : null;
    }).filter(Boolean) as CustomEmojiItem[];
    const key = `${CUSTOM_EMOJI_PREFIX}${packId}`;
    localStorage.setItem(key, JSON.stringify(reordered));
    window.dispatchEvent(new CustomEvent(CUSTOM_EMOJI_CHANGE_EVENT, { detail: { packId, reordered: true } }));
  } catch { }
}

export function subscribeCustomEmojiChanges(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => callback();
  window.addEventListener(CUSTOM_EMOJI_CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CUSTOM_EMOJI_CHANGE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function createCustomEmojiPack(
  name: string,
  icon: string,
  description: string,
  ownerFingerprint: string,
  category: string = 'custom'
): CustomEmojiPack {
  const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  return {
    id,
    name,
    icon,
    description,
    category,
    access: 'free',
    isCustom: true,
    ownerFingerprint,
    createdAt: now,
    updatedAt: now,
    stickers: [],
    sortOrder: 999,
    tags: ['custom'],
    license: 'CC0',
    stickers: [],
  };
}

export function getAllStickerPacksWithCustom(): StickerPack[] {
  const builtPacks = getBuiltStickerPacks();
  const customPacks = getCustomEmojiPacks();
  return [...builtPacks, ...customPacks];
}

function getBuiltStickerPacks(): StickerPack[] {
  try {
    const { BUILT_STICKER_PACKS } = require('../data/stickerPacks');
    return BUILT_STICKER_PACKS || [];
  } catch {
    return [];
  }
}