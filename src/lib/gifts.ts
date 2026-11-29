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
    return { messageId, code, plan: plan.id, days: plan.days, note };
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
