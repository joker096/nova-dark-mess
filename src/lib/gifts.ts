import type { GiftPlanId } from '../types/messenger';

/**
 * Gift wire format. A gift travels as an ordinary E2EE chat message, so the
 * relay and the transport never see the code. The prefix keeps it separate
 * from normal text; anything without it is rendered as a regular message.
 */
export const GIFT_MESSAGE_PREFIX = 'nova-gift:v1:';
export const GIFT_CLAIMED_PREFIX = 'nova-gift-claimed:v1:';

/** Must match `PREMIUM_PLANS` in server.js. */
export const GIFT_PLANS: readonly { id: GiftPlanId; days: number; priceUsd: number }[] = [
  { id: 'premium', days: 30, priceUsd: 3.9 },
  { id: 'premium_90', days: 90, priceUsd: 9.9 },
  { id: 'premium_365', days: 365, priceUsd: 29.9 },
];

export const GIFT_CODE_PATTERN = /^NOVA-GIFT-[A-Za-z0-9_-]{32}$/;

export interface GiftMessagePayload {
  messageId: string;
  code: string;
  plan: GiftPlanId;
  days: number;
  occasion?: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because';
  note?: string;
}

export function getGiftPlan(plan: string): { id: GiftPlanId; days: number; priceUsd: number } | null {
  return GIFT_PLANS.find((entry) => entry.id === plan) ?? null;
}

export function encodeGiftMessage(payload: GiftMessagePayload): string {
  return GIFT_MESSAGE_PREFIX + JSON.stringify({
    v: 1,
    id: payload.messageId,
    code: payload.code,
    plan: payload.plan,
    days: payload.days,
    occasion: payload.occasion,
    note: payload.note,
  });
}

export function decodeGiftMessage(text: string): GiftMessagePayload | null {
  if (!text.startsWith(GIFT_MESSAGE_PREFIX)) return null;
  try {
    const parsed = JSON.parse(text.slice(GIFT_MESSAGE_PREFIX.length)) as Record<string, unknown>;
    if (!parsed || parsed.v !== 1) return null;
    const messageId = typeof parsed.id === 'string' ? parsed.id : '';
    const code = typeof parsed.code === 'string' ? parsed.code : '';
    const plan = getGiftPlan(typeof parsed.plan === 'string' ? parsed.plan : '');
    if (!messageId || messageId.length > 128) return null;
    if (!GIFT_CODE_PATTERN.test(code) || !plan) return null;
    const note = typeof parsed.note === 'string' ? parsed.note.slice(0, 200) : undefined;
    const occasionRaw = typeof parsed.occasion === 'string' ? parsed.occasion : undefined;
    const validOccasions = ['birthday', 'holiday', 'anniversary', 'congrats', 'just-because'] as const;
    const occasion = occasionRaw && validOccasions.includes(occasionRaw as any) ? occasionRaw as GiftMessagePayload['occasion'] : undefined;
    return { messageId, code, plan: plan.id, days: plan.days, occasion, note };
  } catch {
    return null;
  }
}

/** A gift code is never shown in full: only the buyer ever needs the raw value. */
export function maskGiftCode(code: string | undefined): string {
  if (!code) return '•••• •••• ••••';
  return `•••• •••• ${code.slice(-4)}`;
}

export function markGiftMessage(messageId: string): string {
  return GIFT_CLAIMED_PREFIX + messageId;
}

export function decodeGiftClaimed(text: string): string | null {
  if (!text.startsWith(GIFT_CLAIMED_PREFIX)) return null;
  const messageId = text.slice(GIFT_CLAIMED_PREFIX.length).trim();
  return messageId && messageId.length <= 128 ? messageId : null;
}

/**
 * Collectible Gift wire format (G3). A collectible gift travels as an ordinary
 * E2EE chat message, so the relay and the transport never see the code.
 */
export const COLLECTIBLE_GIFT_MESSAGE_PREFIX = 'nova-collectible-gift:v1:';

export interface CollectibleGiftMessagePayload {
  messageId: string;
  code: string;
  seriesId: string;
  seriesName: string;
  serialNumber: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  occasion: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because';
  plan: GiftPlanId;
  note?: string;
}

/** Valid collectible gift code pattern: NOVA-COLLECTIBLE-<series8>-<serial4>-<random> */
export const COLLECTIBLE_GIFT_CODE_PATTERN = /^NOVA-COLLECTIBLE-[A-Za-z0-9_-]{8}-[0-9]{4}-[A-Za-z0-9]+$/;

export function encodeCollectibleGiftMessage(payload: CollectibleGiftMessagePayload): string {
  return COLLECTIBLE_GIFT_MESSAGE_PREFIX + JSON.stringify({
    v: 1,
    id: payload.messageId,
    code: payload.code,
    seriesId: payload.seriesId,
    seriesName: payload.seriesName,
    serialNumber: payload.serialNumber,
    rarity: payload.rarity,
    occasion: payload.occasion,
    plan: payload.plan,
    note: payload.note,
  });
}

export function decodeCollectibleGiftMessage(text: string): CollectibleGiftMessagePayload | null {
  if (!text.startsWith(COLLECTIBLE_GIFT_MESSAGE_PREFIX)) return null;
  try {
    const parsed = JSON.parse(text.slice(COLLECTIBLE_GIFT_MESSAGE_PREFIX.length)) as Record<string, unknown>;
    if (!parsed || parsed.v !== 1) return null;
    const messageId = typeof parsed.id === 'string' ? parsed.id : '';
    const code = typeof parsed.code === 'string' ? parsed.code : '';
    const seriesId = typeof parsed.seriesId === 'string' ? parsed.seriesId : '';
    const seriesName = typeof parsed.seriesName === 'string' ? parsed.seriesName : '';
    const serialNumber = typeof parsed.serialNumber === 'number' ? parsed.serialNumber : 0;
    const rarity = typeof parsed.rarity === 'string' ? parsed.rarity : 'common';
    const occasion = typeof parsed.occasion === 'string' ? parsed.occasion : 'just-because';
    const plan = typeof parsed.plan === 'string' ? parsed.plan : 'premium';
    if (!messageId || messageId.length > 128) return null;
    if (!COLLECTIBLE_GIFT_CODE_PATTERN.test(code)) return null;
    if (!seriesId || !seriesName || serialNumber <= 0) return null;
    const validRarities = ['common', 'rare', 'epic', 'legendary'] as const;
    const validOccasions = ['birthday', 'holiday', 'anniversary', 'congrats', 'just-because'] as const;
    if (!validRarities.includes(rarity as any)) return null;
    if (!validOccasions.includes(occasion as any)) return null;
    const note = typeof parsed.note === 'string' ? parsed.note.slice(0, 200) : undefined;
    return { 
      messageId, 
      code, 
      seriesId, 
      seriesName, 
      serialNumber, 
      rarity: rarity as 'common' | 'rare' | 'epic' | 'legendary', 
      occasion: occasion as 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because', 
      plan: plan as GiftPlanId, 
      note 
    };
  } catch {
    return null;
  }
}
