/**
 * Central feature flags for Nova Dark Messenger.
 *
 * Design principle (resilience): the core messenger (P2P chat, calls, files)
 * must work with NO third-party services and NO central servers. Everything
 * else — advertising, paid premium, monetization — is an OPTIONAL layer that
 * can be compiled out or disabled at runtime without breaking the core.
 *
 * Defaults are chosen so that a build with no configuration runs fully offline
 * and shows no ads / no payment prompts.
 */

function envFlag(name: string, fallback = false): boolean {
  const raw = (import.meta.env as Record<string, string | undefined>)[name];
  if (raw === undefined || raw === null || raw === '') return fallback;
  return String(raw).toLowerCase() === 'true' || raw === '1';
}

/** Advertising (ad server, sponsored posts, ERID/ORС compliance). Off by default. */
export const ADS_ENABLED = envFlag('VITE_ADS_ENABLED', false);

/** Paid premium via a payment provider (PaymentO today). Off by default. */
export const PAYMENTS_ENABLED = envFlag('VITE_PAYMENTS_ENABLED', false);

/**
 * Survival mode: when true (always), the app keeps working with cached state
 * even if all backend servers are unreachable. Never disable.
 */
export const SURVIVAL_MODE = true;

/** True if any monetization surface is active in this build. */
export const MONETIZATION_ENABLED = ADS_ENABLED || PAYMENTS_ENABLED;