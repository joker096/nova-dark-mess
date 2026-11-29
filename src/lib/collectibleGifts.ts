import { GiftPlanId } from '../types/messenger';

export type GiftOccasion = 'birthday' | 'holiday' | 'just-because' | 'anniversary' | 'congrats';

export type GiftRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CollectibleGiftSeries {
  id: string;
  name: string;
  description: string;
  icon: string;
  occasion: GiftOccasion;
  rarity: GiftRarity;
  totalSupply: number;
  claimedCount: number;
  creatorFingerprint: string;
  signature: string;
  plan: GiftPlanId;
  createdAt: number;
  imageUrl?: string;
  animationUrl?: string;
}

export interface CollectibleGift {
  id: string;
  seriesId: string;
  serialNumber: number;
  code: string;
  plan: GiftPlanId;
  claimedBy?: string;
  claimedAt?: number;
  createdAt: number;
  signature: string;
}

const SERIES_PREFIX = 'nova_collectible_series_';
const GIFT_PREFIX = 'nova_collectible_gift_';
const SHELF_KEY = 'nova_collectible_shelf';
const CHANGE_EVENT = 'nova:collectible:change';

export function getAllSeries(): CollectibleGiftSeries[] {
  if (typeof window === 'undefined') return [];
  const out: CollectibleGiftSeries[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(SERIES_PREFIX)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || '');
        if (parsed && typeof parsed.id === 'string') out.push(parsed as CollectibleGiftSeries);
      } catch { }
    }
  } catch { }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export function getSeriesById(seriesId: string): CollectibleGiftSeries | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return JSON.parse(localStorage.getItem(`${SERIES_PREFIX}${seriesId}`) || '');
  } catch {
    return undefined;
  }
}

export function saveSeries(series: CollectibleGiftSeries): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${SERIES_PREFIX}${series.id}`, JSON.stringify(series));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { seriesId: series.id } }));
  } catch { }
}

export function deleteSeries(seriesId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${SERIES_PREFIX}${seriesId}`);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { seriesId, deleted: true } }));
  } catch { }
}

export function getGiftsForSeries(seriesId: string): CollectibleGift[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(`${GIFT_PREFIX}${seriesId}`);
    if (!data) return [];
    return JSON.parse(data) as CollectibleGift[];
  } catch {
    return [];
  }
}

export function saveGiftsForSeries(seriesId: string, gifts: CollectibleGift[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${GIFT_PREFIX}${seriesId}`, JSON.stringify(gifts));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { seriesId } }));
  } catch { }
}

export function createCollectibleGift(
  seriesId: string,
  serialNumber: number,
  creatorFingerprint: string
): CollectibleGift {
  const code = `NOVA-COLLECTIBLE-${seriesId.slice(0, 8)}-${serialNumber.toString().padStart(4, '0')}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
  return {
    id: `gift_${Date.now()}_${serialNumber}`,
    seriesId,
    serialNumber,
    code,
    plan: 'premium',
    createdAt: Date.now(),
    signature: `${creatorFingerprint.slice(0, 16)}:${serialNumber}:${Date.now()}`,
  };
}

export function generateSeriesGifts(series: CollectibleGiftSeries, creatorFingerprint: string): CollectibleGift[] {
  const gifts: CollectibleGift[] = [];
  for (let i = 1; i <= series.totalSupply; i++) {
    gifts.push(createCollectibleGift(series.id, i, creatorFingerprint));
  }
  return gifts;
}

export function claimGift(seriesId: string, giftCode: string, claimerFingerprint: string): CollectibleGift | null {
  const gifts = getGiftsForSeries(seriesId);
  const giftIndex = gifts.findIndex(g => g.code === giftCode);
  if (giftIndex === -1) return null;
  
  const gift = gifts[giftIndex];
  if (gift.claimedBy) return null;
  
  gifts[giftIndex] = {
    ...gift,
    claimedBy: claimerFingerprint,
    claimedAt: Date.now(),
  };
  saveGiftsForSeries(seriesId, gifts);
  return gifts[giftIndex];
}

export function getUserGiftShelf(fingerprint: string): CollectibleGift[] {
  const allGifts: CollectibleGift[] = [];
  const series = getAllSeries();
  
  for (const s of series) {
    const gifts = getGiftsForSeries(s.id);
    const userGifts = gifts.filter(g => g.claimedBy === fingerprint);
    allGifts.push(...userGifts);
  }
  
  return allGifts.sort((a, b) => b.claimedAt! - a.claimedAt!);
}

export function getSeriesFromShelf(seriesId: string): CollectibleGift[] {
  return getGiftsForSeries(seriesId).filter(g => g.claimedBy);
}

export function subscribeCollectibleChanges(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => callback();
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function getRarityColor(rarity: GiftRarity): string {
  switch (rarity) {
    case 'legendary': return 'from-amber-400 to-yellow-300';
    case 'epic': return 'from-purple-500 to-pink-400';
    case 'rare': return 'from-blue-500 to-cyan-400';
    case 'common':
    default: return 'from-gray-400 to-gray-600';
  }
}

export function getRarityLabel(rarity: GiftRarity): string {
  switch (rarity) {
    case 'legendary': return 'Legendary';
    case 'epic': return 'Epic';
    case 'rare': return 'Rare';
    case 'common':
    default: return 'Common';
  }
}

export function getOccasionLabel(occasion: GiftOccasion): string {
  switch (occasion) {
    case 'birthday': return 'Birthday';
    case 'holiday': return 'Holiday';
    case 'anniversary': return 'Anniversary';
    case 'congrats': return 'Congratulations';
    case 'just-because':
    default: return 'Just Because';
  }
}

export function createDefaultSeries(): CollectibleGiftSeries[] {
  const now = Date.now();
  return [
    {
      id: 'genesis-series',
      name: 'Genesis Collection',
      description: 'The inaugural collectible series celebrating Nova\'s launch',
      icon: '🌟',
      occasion: 'just-because',
      rarity: 'legendary',
      totalSupply: 100,
      claimedCount: 0,
      creatorFingerprint: 'system',
      signature: 'genesis:0:1',
      plan: 'premium_365',
      createdAt: now,
    },
    {
      id: 'birthday-series-2026',
      name: 'Birthday Bash 2026',
      description: 'Limited birthday edition gifts for the Nova community',
      icon: '🎂',
      occasion: 'birthday',
      rarity: 'epic',
      totalSupply: 500,
      claimedCount: 0,
      creatorFingerprint: 'system',
      signature: 'birthday:2026:1',
      plan: 'premium_90',
      createdAt: now,
    },
    {
      id: 'holiday-series-2026',
      name: 'Winter Holiday 2026',
      description: 'Festive collectible gifts for the holiday season',
      icon: '🎄',
      occasion: 'holiday',
      rarity: 'rare',
      totalSupply: 1000,
      claimedCount: 0,
      creatorFingerprint: 'system',
      signature: 'holiday:2026:1',
      plan: 'premium_30',
      createdAt: now,
    },
  ];
}

export function initializeDefaultSeries(): void {
  const series = getAllSeries();
  if (series.length === 0) {
    const defaults = createDefaultSeries();
    defaults.forEach(s => saveSeries(s));
    // Generate gifts for each series
    defaults.forEach(s => {
      const gifts = generateSeriesGifts(s, s.creatorFingerprint);
      saveGiftsForSeries(s.id, gifts);
    });
  }
}