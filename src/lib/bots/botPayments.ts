/**
 * Bot payments (8.5) — pay for bot features through the existing Premium
 * billing flow, without building a separate payments system.
 *
 * A bot can request a one-time payment (e.g. unlock a paid command, remove
 * ads, buy a digital good). The client opens the regular Premium checkout
 * flow (`checkoutPremium` / `startPremiumCheckout`) and, on success, notifies
 * the bot through its `MessageSink` so the bot can grant the entitlement.
 *
 * All money flows go through the server's `/api/premium/*` endpoints; the bot
 * never sees card data and never receives money directly.
 */

import type { BotPermission } from './types';
import { checkoutPremium, isPremium } from '../premium';

/** A payment request a bot can make to the user. */
export interface BotPaymentRequest {
  /** Bot id requesting the payment. */
  botId: string;
  /** Human-readable description of what is being purchased. */
  description: string;
  /** Optional opaque payload the bot will verify after payment succeeds. */
  payload?: string;
}

/** Result of a bot payment flow. */
export interface BotPaymentResult {
  ok: boolean;
  /** Opaque payload echoed back to the bot for entitlement grant. */
  payload?: string;
  error?: string;
}

/** Check whether the user has an active Premium subscription (required to pay). */
export function canPayWithPremium(): boolean {
  return isPremium();
}

/**
 * Pay for a bot feature through the existing Premium billing flow.
 *
 * Returns `{ ok: true, payload }` on successful payment so the caller can
 * grant the bot entitlement. Returns `{ ok: false, error }` otherwise.
 */
export async function payForBotFeature(
  request: BotPaymentRequest,
): Promise<BotPaymentResult> {
  if (!canPayWithPremium()) {
    return {
      ok: false,
      payload: request.payload,
      error: 'Premium subscription required',
    };
  }

  const result = await checkoutPremium();
  if (!result.ok) {
    return {
      ok: false,
      payload: request.payload,
      error: result.error ?? 'checkout failed',
    };
  }

  return { ok: true, payload: request.payload };
}

/** Permissions a bot must have to request payments. */
export const BOT_PAYMENT_PERMISSIONS: readonly BotPermission[] = [
  'read_messages',
  'send_messages',
];
