/**
 * Ads in Stories — Phase C (docs/monetization-roadmap.md §5.2).
 *
 * Model (WhatsApp Ads in Status / Instagram Stories Ads):
 * - Fullscreen card between user statuses
 * - Swipe up / tap → CTA (open channel, mini app, external link)
 * - Swipe left/right → next status
 * - Close button always visible
 * - ≤ 1 ad per 8-10 statuses, ≤ 2 per day, never first in session
 * - Frequency capped server-side
 */

import type { AdCampaign } from './types';
import { getErid, requiresEridDisplay } from './erid';

const STORY_AD_DAILY_LIMIT = 2;
const STORY_AD_RATIO = 8; // 1 ad per N statuses
const STORY_AD_SESSION_KEY = 'nova_story_ads_session';

export interface StoryAdConfig {
  campaign: AdCampaign;
  displayIndex: number; // position in the story tray
  isFirstInSession: boolean;
}

/** Discriminated union for story feed items. */
export type StoryFeedItem =
  | { type: 'story'; story: import('../../types/messenger').Story }
  | { type: 'ad'; campaign: AdCampaign; displayIndex: number };

/** Check if a story ad should be shown at the given index. */
export function shouldShowStoryAd(
  storyIndex: number,
  statusesViewedThisSession: number,
  adsViewedToday: number
): boolean {
  if (adsViewedToday >= STORY_AD_DAILY_LIMIT) return false;
  if (statusesViewedThisSession === 0) return false; // never first
  return storyIndex > 0 && storyIndex % STORY_AD_RATIO === 0;
}

/** Get story ad config for display. */
export function getStoryAdConfig(
  campaign: AdCampaign,
  displayIndex: number,
  isFirstInSession: boolean
): StoryAdConfig {
  return { campaign, displayIndex, isFirstInSession };
}

/** Track story ad impression. */
export function recordStoryAdImpression(campaignId: string): void {
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(STORY_AD_SESSION_KEY);
    let data = { date: today, impressions: 0, viewed: 0 };
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.date === today) data = parsed;
    }
    data.impressions += 1;
    localStorage.setItem(STORY_AD_SESSION_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/** Track story ad view (user saw ≥50% for ≥1s). */
export function recordStoryAdView(campaignId: string): void {
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(STORY_AD_SESSION_KEY);
    let data = { date: today, impressions: 0, viewed: 0 };
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.date === today) data = parsed;
    }
    data.viewed += 1;
    localStorage.setItem(STORY_AD_SESSION_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/** Track story ad click. */
export function recordStoryAdClick(campaignId: string): void {
  // Could send to ad server here
}

/** Get remaining story ads for today. */
export function getRemainingStoryAds(): number {
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(STORY_AD_SESSION_KEY);
    if (raw) {
      const data = JSON.parse(raw) as { date: string; impressions: number; viewed: number };
      if (data.date === today) return Math.max(0, STORY_AD_DAILY_LIMIT - data.viewed);
    }
    return STORY_AD_DAILY_LIMIT;
  } catch {
    return STORY_AD_DAILY_LIMIT;
  }
}

/** Render props for StoryAdCard component. */
export interface StoryAdCardProps {
  campaign: AdCampaign;
  onClose: () => void;
  onClick: () => void;
  onView: () => void;
  autoAdvance?: boolean;
}

/** Get ERID for story ad disclosure. */
export function getStoryAdErid(campaign: AdCampaign): string | undefined {
  return getErid(campaign);
}

/** Check if story ad needs ERID display. */
export function storyAdRequiresErid(): boolean {
  return requiresEridDisplay();
}

/** Default story ad CTA text. */
export const DEFAULT_STORY_AD_CTA = 'Подробнее';

/** Story ad display duration (ms) - auto-advance after this time. */
export const STORY_AD_AUTO_ADVANCE_MS = 5000;

/** Story ad swipe threshold for "viewed" (percentage of screen). */
export const STORY_AD_VIEW_THRESHOLD = 0.5;

/**
 * Inject story ads into a story feed.
 * Returns an array of StoryFeedItem with ads inserted at appropriate positions.
 */
export function injectStoryAds(
  stories: import('../../types/messenger').Story[],
  campaigns: AdCampaign[],
  statusesViewedThisSession: number,
  adsViewedToday: number
): StoryFeedItem[] {
  if (campaigns.length === 0) {
    return stories.map((story) => ({ type: 'story' as const, story }));
  }

  const result: StoryFeedItem[] = [];
  let adIndex = 0;

  for (let i = 0; i < stories.length; i++) {
    result.push({ type: 'story', story: stories[i] });

    // Check if we should insert an ad after this story
    if (
      adIndex < campaigns.length &&
      shouldShowStoryAd(i + 1, statusesViewedThisSession, adsViewedToday)
    ) {
      result.push({
        type: 'ad',
        campaign: campaigns[adIndex],
        displayIndex: i + 1,
      });
      adIndex++;
    }
  }

  return result;
}

/**
 * Get available story ad campaigns from the ad server.
 * In production, this would fetch from the ad server API.
 */
export async function getAvailableStoryAdCampaigns(): Promise<AdCampaign[]> {
  try {
    const res = await fetch('/v1/ads?format=story', {
      headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.campaigns || [];
  } catch {
    return [];
  }
}