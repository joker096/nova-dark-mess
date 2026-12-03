/**
 * ERID (ЕРИД) / ОРД utilities for Russian advertising compliance.
 *
 * ERID (Единый реестровый идентификатор рекламных данных) - Unified Register ID
 * for advertising data. Required by Russian law for all online advertising.
 *
 * ОРД (Оператор рекламных данных) - Advertising Data Operator.
 * Companies that register advertising data in the unified register.
 */

import type { AdCampaign } from './types';
import type { PromotedChannel } from './adClient';
import { ADS_ENABLED } from '../features';

/**
 * Extracts ERID from an ad campaign or promoted channel.
 * ERID can be in the ad server response or embedded in the destination URL.
 */
export function getErid(ad: AdCampaign | PromotedChannel): string | undefined {
  // For AdCampaign, check if erid is in the campaign data
  if ('erid' in ad && ad.erid) {
    return ad.erid;
  }
  // For PromotedChannel, check destinationUrl for ERID parameter
  if ('destinationUrl' in ad) {
    return extractEridFromUrl(ad.destinationUrl);
  }
  return undefined;
}

/**
 * Extracts ERID from a URL query parameter.
 * Common patterns: ?erid=xxx, ?ERID=xxx, &erid=xxx
 */
export function extractEridFromUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return parsed.searchParams.get('erid') || parsed.searchParams.get('ERID') || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Validates ERID format.
 * ERID format: alphanumeric, typically 20-50 chars, may include hyphens.
 * Example: "2SDnjcErd9a" or "2SDnjcErd9a-123"
 */
export function isValidErid(erid: string): boolean {
  if (!erid || typeof erid !== 'string') return false;
  // Basic validation: alphanumeric with optional hyphens, 10-100 chars
  return /^[A-Za-z0-9-]{10,100}$/.test(erid);
}

/**
 * Formats ERID for display in UI.
 * Shows truncated version with tooltip for full ERID.
 */
export function formatEridForDisplay(erid: string): { short: string; full: string } {
  if (!erid) return { short: '', full: '' };
  const short = erid.length > 16 ? `${erid.slice(0, 12)}…${erid.slice(-4)}` : erid;
  return { short, full: erid };
}

/**
 * ОРД (Advertising Data Operator) identifiers.
 * Known operators in Russia as of 2024.
 */
export const ORD_OPERATORS: Record<string, { name: string; website: string }> = {
  'yandex': { name: 'Яндекс', website: 'https://yandex.ru/ord' },
  'vk': { name: 'ВК Реклама', website: 'https://vk.com/ord' },
  'mt': { name: 'МТС Реклама', website: 'https://marketing.mts.ru/ord' },
  'avito': { name: 'Авито', website: 'https://www.avito.ru/ord' },
  'ok': { name: 'ОК Реклама', website: 'https://ok.ru/ord' },
  'telegram': { name: 'Telegram Ads', website: 'https://tgstat.ru/ord' },
  'google': { name: 'Google Ads', website: 'https://ads.google.com/ord' },
  'myTarget': { name: 'myTarget', website: 'https://target.my.com/ord' },
  'sber': { name: 'СберМаркетинг', website: 'https://sbermarketing.ru/ord' },
  'ozon': { name: 'Озон Реклама', website: 'https://ads.ozon.ru/ord' },
  'wildberries': { name: 'Вайлдберриз Реклама', website: 'https://ads.wildberries.ru/ord' },
};

/**
 * Identifies the ОРД operator from an ERID or destination URL.
 * Returns the operator key if recognized, or 'unknown'.
 */
export function identifyOrdOperator(eridOrUrl: string): string {
  const lower = eridOrUrl.toLowerCase();
  for (const [key, info] of Object.entries(ORD_OPERATORS)) {
    if (lower.includes(key)) return key;
  }
  return 'unknown';
}

/**
 * Generates the "Реклама" (Ad) label with ERID for display.
 * Complies with Russian law: must show "Реклама" + ERID.
 */
export function generateAdLabel(ad: AdCampaign | PromotedChannel): { label: string; erid?: string } {
  const erid = getErid(ad);
  const baseLabel = 'Реклама';
  if (erid && isValidErid(erid)) {
    return { label: `${baseLabel} (ЕРИД: ${erid})`, erid };
  }
  return { label: baseLabel };
}

/**
 * Checks if an ad requires ERID display (Russian traffic).
 * In production, this would check user geo/IP.
 */
export function requiresEridDisplay(): boolean {
  // ERID/ORC compliance only matters when ads are enabled. With ads off
  // (default, survival mode) there is nothing to label.
  if (!ADS_ENABLED) return false;
  // In production, check if user is in Russia/RU traffic
  return true;
}

/**
 * Ad disclosure component props.
 */
export interface AdDisclosureProps {
  ad: AdCampaign | PromotedChannel;
  compact?: boolean;
}

/**
 * Returns the ad disclosure text for a campaign/channel.
 */
export function getAdDisclosure(ad: AdCampaign | PromotedChannel): string {
  const { label, erid } = generateAdLabel(ad);
  if (erid) {
    return `${label} | ЕРИД: ${erid}`;
  }
  return label;
}