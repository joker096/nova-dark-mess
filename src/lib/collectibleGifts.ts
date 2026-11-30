import { GiftPlanId } from '../types/messenger';
import { ed25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64, base64ToBuffer } from '../lib/crypto/aes';

export type GiftOccasion = 'birthday' | 'holiday' | 'just-because' | 'anniversary' | 'congrats';

export type GiftRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type { GiftPlanId };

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
  /** Ed25519 public key (base64) of the series creator */
  creatorPublicKey: string;
  /** Ed25519 signature (base64) over the series data */
  signature: string;
  plan: GiftPlanId;
  createdAt: number;
  /** Edition number for this series (e.g., 1 for first edition) */
  edition: number;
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
  /** Edition number (matches series edition) */
  edition: number;
  /** Timestamp when this gift was issued */
  issuedAt: number;
  /** Hash of the owner's device (pseudonym, not fingerprint) */
  ownerDeviceHash?: string;
  /** Ed25519 signature (base64) over the gift data */
  signature: string;
}

/** Signed series payload for verification */
export interface SignedSeriesPayload {
  id: string;
  name: string;
  description: string;
  icon: string;
  occasion: GiftOccasion;
  rarity: GiftRarity;
  totalSupply: number;
  creatorFingerprint: string;
  creatorPublicKey: string;
  plan: GiftPlanId;
  createdAt: number;
  /** Edition number for this series */
  edition: number;
  imageUrl?: string;
  animationUrl?: string;
}

/** Signed gift payload for verification */
export interface SignedGiftPayload {
  id: string;
  seriesId: string;
  serialNumber: number;
  code: string;
  plan: GiftPlanId;
  createdAt: number;
  /** Edition number (matches series edition) */
  edition: number;
  /** Timestamp when this gift was issued */
  issuedAt: number;
}

const SERIES_PREFIX = 'nova_collectible_series_';
const GIFT_PREFIX = 'nova_collectible_gift_';
const SHELF_KEY = 'nova_collectible_shelf';
const CHANGE_EVENT = 'nova:collectible:change';

/** Verify Ed25519 signature of a series */
export async function verifySeriesSignature(series: CollectibleGiftSeries): Promise<boolean> {
  try {
    const payload: SignedSeriesPayload = {
      id: series.id,
      name: series.name,
      description: series.description,
      icon: series.icon,
      occasion: series.occasion,
      rarity: series.rarity,
      totalSupply: series.totalSupply,
      creatorFingerprint: series.creatorFingerprint,
      creatorPublicKey: series.creatorPublicKey,
      plan: series.plan,
      createdAt: series.createdAt,
      edition: series.edition,
      imageUrl: series.imageUrl,
      animationUrl: series.animationUrl,
    };
    const message = new TextEncoder().encode(JSON.stringify(payload));
    const publicKey = base64ToBuffer(series.creatorPublicKey);
    const signature = base64ToBuffer(series.signature);
    return ed25519.verify(signature, message, publicKey);
  } catch {
    return false;
  }
}

/** Verify Ed25519 signature of a gift */
export async function verifyGiftSignature(gift: CollectibleGift, series: CollectibleGiftSeries): Promise<boolean> {
  try {
    const payload: SignedGiftPayload = {
      id: gift.id,
      seriesId: gift.seriesId,
      serialNumber: gift.serialNumber,
      code: gift.code,
      plan: gift.plan,
      createdAt: gift.createdAt,
      edition: gift.edition,
      issuedAt: gift.issuedAt,
    };
    const message = new TextEncoder().encode(JSON.stringify(payload));
    const publicKey = base64ToBuffer(series.creatorPublicKey);
    const signature = base64ToBuffer(gift.signature);
    return ed25519.verify(signature, message, publicKey);
  } catch {
    return false;
  }
}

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

/** Create a collectible gift with Ed25519 signature */
export async function createCollectibleGift(
  seriesId: string,
  serialNumber: number,
  creatorFingerprint: string,
  creatorPrivateKey: string, // base64 Ed25519 private key
  edition: number = 1
): Promise<CollectibleGift> {
  const now = Date.now();
  const code = `NOVA-COLLECTIBLE-${seriesId.slice(0, 8)}-${serialNumber.toString().padStart(4, '0')}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
  const gift: Omit<CollectibleGift, 'signature'> = {
    id: `gift_${now}_${serialNumber}`,
    seriesId,
    serialNumber,
    code,
    plan: 'premium',
    createdAt: now,
    edition,
    issuedAt: now,
  };

  // Sign the gift data
  const payload: SignedGiftPayload = {
    id: gift.id,
    seriesId: gift.seriesId,
    serialNumber: gift.serialNumber,
    code: gift.code,
    plan: gift.plan,
    createdAt: gift.createdAt,
    edition: gift.edition,
    issuedAt: gift.issuedAt,
  };
  const message = new TextEncoder().encode(JSON.stringify(payload));
  const privateKey = base64ToBuffer(creatorPrivateKey);
  const signature = bufferToBase64(ed25519.sign(message, privateKey));

  return { ...gift, signature };
}

export async function generateSeriesGifts(
  series: CollectibleGiftSeries,
  creatorPrivateKey: string
): Promise<CollectibleGift[]> {
  const gifts: CollectibleGift[] = [];
  for (let i = 1; i <= series.totalSupply; i++) {
    gifts.push(await createCollectibleGift(series.id, i, series.creatorFingerprint, creatorPrivateKey, series.edition));
  }
  return gifts;
}

/** Synchronous version for legacy mode without signatures */
export function generateSeriesGiftsSync(
  series: CollectibleGiftSeries,
  creatorFingerprint: string
): CollectibleGift[] {
  const gifts: CollectibleGift[] = [];
  for (let i = 1; i <= series.totalSupply; i++) {
    gifts.push(createCollectibleGiftSync(series.id, i, creatorFingerprint, series.edition));
  }
  return gifts;
}

/** Create a collectible gift without Ed25519 signature (legacy) */
export function createCollectibleGiftSync(
  seriesId: string,
  serialNumber: number,
  creatorFingerprint: string,
  edition: number = 1
): CollectibleGift {
  const now = Date.now();
  const code = `NOVA-COLLECTIBLE-${seriesId.slice(0, 8)}-${serialNumber.toString().padStart(4, '0')}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
  return {
    id: `gift_${now}_${serialNumber}`,
    seriesId,
    serialNumber,
    code,
    plan: 'premium',
    createdAt: now,
    edition,
    issuedAt: now,
    signature: `${creatorFingerprint.slice(0, 16)}:${serialNumber}:${now}`,
  };
}

export function claimGift(seriesId: string, giftCode: string, claimerFingerprint: string, deviceHash?: string): CollectibleGift | null {
  const gifts = getGiftsForSeries(seriesId);
  const giftIndex = gifts.findIndex(g => g.code === giftCode);
  if (giftIndex === -1) return null;
  
  const gift = gifts[giftIndex];
  if (gift.claimedBy) return null;
  
  gifts[giftIndex] = {
    ...gift,
    claimedBy: claimerFingerprint,
    claimedAt: Date.now(),
    ownerDeviceHash: deviceHash,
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
      creatorPublicKey: '',
      signature: '',
      plan: 'premium_365',
      createdAt: now,
      edition: 1,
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
      creatorPublicKey: '',
      signature: '',
      plan: 'premium_90',
      createdAt: now,
      edition: 1,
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
      creatorPublicKey: '',
      signature: '',
      plan: 'premium_30',
      createdAt: now,
      edition: 1,
    },
  ];
}

export async function initializeDefaultSeries(creatorPrivateKey?: string): Promise<void> {
  const series = getAllSeries();
  if (series.length === 0) {
    const defaults = createDefaultSeries();
    // If we have a creator private key, sign the series and generate gifts
    if (creatorPrivateKey) {
      for (const s of defaults) {
        const payload: SignedSeriesPayload = {
          id: s.id,
          name: s.name,
          description: s.description,
          icon: s.icon,
          occasion: s.occasion,
          rarity: s.rarity,
          totalSupply: s.totalSupply,
          creatorFingerprint: s.creatorFingerprint,
          creatorPublicKey: bufferToBase64(ed25519.getPublicKey(base64ToBuffer(creatorPrivateKey))),
          plan: s.plan,
          createdAt: s.createdAt,
          edition: s.edition,
          imageUrl: s.imageUrl,
          animationUrl: s.animationUrl,
        };
        const message = new TextEncoder().encode(JSON.stringify(payload));
        const privateKey = base64ToBuffer(creatorPrivateKey);
        s.creatorPublicKey = bufferToBase64(ed25519.getPublicKey(base64ToBuffer(creatorPrivateKey)));
        s.signature = bufferToBase64(ed25519.sign(message, privateKey));
        saveSeries(s);
        const gifts = await generateSeriesGifts(s, creatorPrivateKey);
        saveGiftsForSeries(s.id, gifts);
      }
    } else {
      // Legacy mode - no signatures
      defaults.forEach(s => saveSeries(s));
      // generateSeriesGifts is now async, use a sync version for legacy
      defaults.forEach(s => {
        const gifts = generateSeriesGiftsSync(s, s.creatorFingerprint);
        saveGiftsForSeries(s.id, gifts);
      });
    }
  }
}

/** Transfer a collectible gift to another user (re-issue on recipient device) */
export async function transferGift(
  seriesId: string,
  giftCode: string,
  fromFingerprint: string,
  toFingerprint: string,
  creatorPrivateKey: string
): Promise<CollectibleGift | null> {
  const gifts = getGiftsForSeries(seriesId);
  const giftIndex = gifts.findIndex(g => g.code === giftCode);
  if (giftIndex === -1) return null;
  
  const gift = gifts[giftIndex];
  if (gift.claimedBy !== fromFingerprint) return null; // Only owner can transfer
  
  // Create new gift for recipient with new signature
  const newGift = await createCollectibleGift(seriesId, gift.serialNumber, toFingerprint, creatorPrivateKey);
  newGift.claimedBy = toFingerprint;
  newGift.claimedAt = Date.now();
  
  // Mark original as transferred (keep for history)
  gifts[giftIndex] = {
    ...gift,
    claimedBy: `${fromFingerprint}→${toFingerprint}`,
  };
  
  // Add new gift to series
  const allGifts = [...gifts, newGift];
  saveGiftsForSeries(seriesId, allGifts);
  
  return newGift;
}