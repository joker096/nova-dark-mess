/**
 * Rewarded Ads for Mini Apps — Phase C.
 *
 * Flow:
 * 1. Mini App calls `requestRewardedAd()` via postMessage
 * 2. Host shows a fullscreen rewarded ad (video/interactive)
 * 3. On completion, host awards Stars to user and notifies Mini App
 * 4. Mini App grants reward (coins, premium day, exclusive item, etc.)
 *
 * All opt-in: user chooses to watch, can skip anytime (no reward).
 * Frequency capped server-side; client enforces daily limits.
 */

import type { FromMiniAppMessage, ToMiniAppMessage } from '../bots/miniApp';
import { earnStars, starsToUsd } from '../rewards/stars';
import { ADS_ENABLED } from '../features';

const REWARDED_AD_DAILY_LIMIT = 5;
const REWARDED_AD_COOLDOWN_MS = 60_000; // 1 min between ads
const DEFAULT_REWARD_STARS = 20; // ~$0.20 per view

const REWARDED_DAILY_KEY = 'nova_rewarded_daily_count';
const REWARDED_LAST_SHOWN_KEY = 'nova_rewarded_last_shown';

export type RewardedAdType = 'video' | 'playable' | 'survey' | 'offerwall';

export interface RewardedAdConfig {
  type: RewardedAdType;
  rewardStars: number;
  durationSec: number;
  creativeUrl: string; // VAST/VMAP URL for video, HTML for playable
  trackingPixels?: string[];
  frequencyCap?: {
    daily: number;
    cooldownMs: number;
  };
}

export interface RewardedAdResult {
  completed: boolean;
  rewardStars: number;
  error?: string;
}

/** Check if user can view another rewarded ad today. */
export function canShowRewardedAd(): boolean {
  if (!ADS_ENABLED) return false;
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(REWARDED_DAILY_KEY);
    if (raw) {
      const data = JSON.parse(raw) as { date: string; count: number };
      if (data.date === today && data.count >= REWARDED_AD_DAILY_LIMIT) return false;
    }
    const lastShown = parseInt(localStorage.getItem(REWARDED_LAST_SHOWN_KEY) || '0', 10);
    if (Date.now() - lastShown < REWARDED_AD_COOLDOWN_MS) return false;
    return true;
  } catch {
    return true;
  }
}

/** Record a rewarded ad view. */
export function recordRewardedAdView(): void {
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(REWARDED_DAILY_KEY);
    let data = { date: today, count: 0 };
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.date === today) data = parsed;
    }
    data.count += 1;
    localStorage.setItem(REWARDED_DAILY_KEY, JSON.stringify(data));
    localStorage.setItem(REWARDED_LAST_SHOWN_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

/** Get remaining rewarded ad views for today. */
export function getRemainingRewardedAds(): number {
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem(REWARDED_DAILY_KEY);
    if (raw) {
      const data = JSON.parse(raw) as { date: string; count: number };
      if (data.date === today) return Math.max(0, REWARDED_AD_DAILY_LIMIT - data.count);
    }
    return REWARDED_AD_DAILY_LIMIT;
  } catch {
    return REWARDED_AD_DAILY_LIMIT;
  }
}

/** Handle rewarded ad request from Mini App. */
export async function handleRewardedAdRequest(
  postMessage: (msg: ToMiniAppMessage) => boolean,
  config?: Partial<RewardedAdConfig>
): Promise<RewardedAdResult> {
  if (!ADS_ENABLED) {
    return { completed: false, rewardStars: 0, error: 'ads disabled' };
  }
  if (!canShowRewardedAd()) {
    return { completed: false, rewardStars: 0, error: 'Daily limit reached or cooldown active' };
  }

  const rewardStars = config?.rewardStars ?? DEFAULT_REWARD_STARS;
  const durationSec = config?.durationSec ?? 30;

  // Show the rewarded ad UI (modal with video/playable)
  const completed = await showRewardedAdModal({
    type: config?.type ?? 'video',
    rewardStars,
    durationSec,
    creativeUrl: config?.creativeUrl ?? '',
  });

  if (completed) {
    recordRewardedAdView();
    earnStars('earn_rewarded_ad', rewardStars, `Rewarded ad: ${config?.type ?? 'video'}`, {
      adType: config?.type,
      rewardStars,
    });

    // Notify Mini App of completion with reward
    postMessage({
      type: 'mini_app.rewarded_ad_completed',
      rewardStars,
      rewardUsd: starsToUsd(rewardStars),
    });

    return { completed: true, rewardStars };
  } else {
    // User closed/skipped - notify Mini App
    postMessage({
      type: 'mini_app.rewarded_ad_completed',
      rewardStars: 0,
      rewardUsd: 0,
    });
    return { completed: false, rewardStars: 0 };
  }
}

/** Show the rewarded ad modal. Returns true if user completed the ad. */
function showRewardedAdModal(config: {
  type: RewardedAdType;
  rewardStars: number;
  durationSec: number;
  creativeUrl: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    // Create modal container
    const container = document.createElement('div');
    container.className = 'fixed inset-0 z-[99] flex items-center justify-center bg-black/90 backdrop-blur';
    container.innerHTML = `
      <div class="relative w-full max-w-2xl mx-4 bg-[#0b0c10] rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
        <!-- Header -->
        <div class="flex items-center justify-between p-4 border-b border-white/10">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-full bg-[#ff4e18]/20 flex items-center justify-center">
              <svg class="w-5 h-5 text-[#ff4e18]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9zm-9 0a1 1 0 011-1h.01a1 1 0 110 2H13a1 1 0 01-1-1z"></path></svg>
            </div>
            <span class="text-white font-semibold">Рекламное видео</span>
          </div>
          <span class="text-white/60 text-sm" id="rewarded-timer">${config.durationSec}s</span>
        </div>

        <!-- Video/Content Area -->
        <div class="relative aspect-video bg-black overflow-hidden" id="rewarded-content">
          ${config.creativeUrl ? `
            <video
              id="rewarded-video"
              class="w-full h-full object-cover"
              playsinline
              muted
              preload="auto"
            >
              <source src="${config.creativeUrl}" type="video/mp4" />
            </video>
          ` : `
            <div class="absolute inset-0 flex items-center justify-center text-white/40">
              <div class="text-center">
                <svg class="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9zm-9 0a1 1 0 011-1h.01a1 1 0 110 2H13a1 1 0 01-1-1z"></path></svg>
                <p class="text-sm">Demo rewarded ad</p>
                <p class="text-xs text-white/30 mt-1">Duration: ${config.durationSec}s</p>
              </div>
            </div>
          `}
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div class="bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 text-white text-sm font-medium" id="rewarded-badge">
              Смотрите ${config.durationSec}s для <span class="text-[#ff4e18]">${config.rewardStars} ⭐</span>
            </div>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="h-1 bg-white/10 overflow-hidden" id="rewarded-progress-container">
          <div class="h-full bg-[#ff4e18] transition-all duration-100" id="rewarded-progress" style="width: 0%"></div>
        </div>

        <!-- Bottom Actions -->
        <div class="p-4 flex items-center justify-between border-t border-white/10">
          <div class="flex items-center gap-2 text-white/70 text-sm">
            <svg class="w-4 h-4 text-[#ff4e18]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 1119.5 12H12V8zm0 0l3 3m-3-3l-3 3"></path></svg>
            <span>Получите ${config.rewardStars} ⭐ (≈$${(config.rewardStars / 100).toFixed(2)})</span>
          </div>
          <button
            id="rewarded-skip"
            type="button"
            class="px-4 py-2 rounded-lg border border-white/20 text-white/70 text-sm font-medium hover:bg-white/10 transition disabled:opacity-40"
            disabled
          >
            Пропустить
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(container);

    const video = container.querySelector('#rewarded-video') as HTMLVideoElement | null;
    const progress = container.querySelector('#rewarded-progress') as HTMLElement;
    const timer = container.querySelector('#rewarded-timer') as HTMLElement;
    const skipBtn = container.querySelector('#rewarded-skip') as HTMLButtonElement;
    const badge = container.querySelector('#rewarded-badge') as HTMLElement;

    let completed = false;
    let skipped = false;
    let startTime = Date.now();
    const durationMs = config.durationSec * 1000;

    const cleanup = () => {
      document.body.removeChild(container);
    };

    const finish = (success: boolean) => {
      completed = true;
      cleanup();
      resolve(success);
    };

    // Timer & progress
    const tick = () => {
      if (completed) return;
      const elapsed = Date.now() - startTime;
      const progressPct = Math.min(100, (elapsed / durationMs) * 100);
      const remaining = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));

      progress.style.width = `${progressPct}%`;
      timer.textContent = `${remaining}s`;

      if (elapsed >= durationMs) {
        badge.innerHTML = `Готово! <span class="text-[#22c55e]">+${config.rewardStars} ⭐</span>`;
        skipBtn.disabled = false;
        skipBtn.textContent = 'Забрать награду';
        skipBtn.classList.remove('border-white/20', 'hover:bg-white/10');
        skipBtn.classList.add('bg-[#22c55e]', 'border-[#22c55e]', 'text-white', 'hover:bg-[#16a34a]');
        return;
      }

      if (!completed) requestAnimationFrame(tick);
    };

    // Video events
    if (video) {
      video.addEventListener('play', () => { startTime = Date.now(); tick(); });
      video.addEventListener('pause', () => { /* pause timer */ });
      video.addEventListener('ended', () => { /* video ended */ });
      video.play().catch(() => { /* autoplay blocked */ tick(); });
    } else {
      // Demo mode - just run timer
      tick();
    }

    // Skip button
    skipBtn.addEventListener('click', () => {
      if (completed) {
        finish(true);
      } else {
        skipped = true;
        finish(false);
      }
    });

    // Close on backdrop click
    container.addEventListener('click', (e) => {
      if (e.target === container) {
        if (!completed) {
          skipped = true;
          finish(false);
        }
      }
    });
  });
}

/** Extended message types for rewarded ads. */
export type ToMiniAppMessageExtended = ToMiniAppMessage
  | { type: 'mini_app.rewarded_ad_completed'; rewardStars: number; rewardUsd: number }
  | { type: 'mini_app.request_rewarded_ad'; config?: Partial<RewardedAdConfig> };

export type FromMiniAppMessageExtended = FromMiniAppMessage
  | { type: 'mini_app.request_rewarded_ad'; config?: Partial<RewardedAdConfig> }
  | { type: 'mini_app.rewarded_ad_completed'; rewardStars: number; rewardUsd: number };