/**
 * ML Ranking & Programmatic Auction Optimization
 *
 * Advanced auction mechanics:
 * - Predictive CTR (pCTR) modeling
 * - Quality score with historical performance
 * - Frequency capping per user/device
 * - Budget pacing (daily/spend)
 * - Contextual relevance (country, device, channel topic)
 * - Second-price auction with quality-adjusted bids
 * - Reserve price floor
 */

import { randomBytes } from 'crypto';

// In-memory feature store (MVP - replace with Redis/DB in production)
const featureStore = new Map();
const pacingStore = new Map();
const frequencyStore = new Map();
const performanceStore = new Map();

/**
 * Feature extraction for ML model
 */
export function extractFeatures(campaign, creative, context = {}) {
  const {
    country = 'RU',
    device_type = 'mobile',
    channel_id,
    hour = new Date().getHours(),
    dayOfWeek = new Date().getDay(),
    channel_subscribers = 0,
    channel_category = 'general',
  } = context;

  // Campaign features
  const cpmCents = campaign.cpm_cents || 100;
  const budgetCents = campaign.budget_cents || 0;
  const dailyCap = campaign.daily_cap || 0;
  const campaignAgeHours = (Date.now() - new Date(campaign.created_at).getTime()) / (1000 * 60 * 60);

  // Creative features
  const hasImage = !!creative.image_url;
  const titleLength = creative.title?.length || 0;
  const bodyLength = creative.body?.length || 0;
  const hasCTA = creative.cta_label ? 1 : 0;
  const hasERID = creative.erid ? 1 : 0;

  // Context features
  const isMobile = device_type === 'mobile' ? 1 : 0;
  const isDesktop = device_type === 'desktop' ? 1 : 0;
  const isPrimeTime = (hour >= 18 && hour <= 23) ? 1 : 0;
  const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6) ? 1 : 0;

  // Historical performance (from performance store)
  const perfKey = `${campaign.id}:${creative.id}`;
  const perf = performanceStore.get(perfKey) || {
    impressions: 0,
    clicks: 0,
    ctr: 0.01, // default 1% CTR
    winRate: 0.5,
    avgCPM: cpmCents,
  };

  return {
    // Campaign
    cpm_cents: cpmCents,
    budget_cents: budgetCents,
    daily_cap: dailyCap,
    campaign_age_hours: Math.min(campaignAgeHours, 720), // cap at 30 days
    // Creative
    has_image: hasImage,
    title_length: Math.min(titleLength, 100),
    body_length: Math.min(bodyLength, 500),
    has_cta: hasCTA,
    has_erid: hasERID,
    // Context
    country_code: hashCategorical(country, 50),
    device_mobile: isMobile,
    device_desktop: isDesktop,
    hour_of_day: hour,
    day_of_week: dayOfWeek,
    is_prime_time: isPrimeTime,
    is_weekend: isWeekend,
    channel_subscribers: Math.min(channel_subscribers, 1000000),
    channel_category: hashCategorical(channel_category, 20),
    // Historical
    hist_impressions: Math.min(perf.impressions, 100000),
    hist_ctr: perf.ctr,
    hist_win_rate: perf.winRate,
    hist_avg_cpm: perf.avgCPM,
  };
}

/**
 * Simple hash for categorical features
 */
function hashCategorical(value, buckets) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash) + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % buckets;
}

/**
 * Predictive CTR model (logistic regression approximation)
 * In production: replace with TensorFlow.js, ONNX, or external ML service
 */
export function predictCTR(features) {
  // Weights trained offline (simulated here)
  // Features: [bias, cpm_norm, has_image, title_len, body_len, has_cta, has_erid,
  //            is_mobile, hour, is_prime, is_weekend, channel_subs_norm, hist_ctr, hist_win_rate]
  const weights = [
    -3.5,    // bias (log-odds of ~3% base CTR)
    0.8,     // cpm_norm (higher bid = better creative quality)
    0.4,     // has_image
    0.01,    // title_length
    0.002,   // body_length
    0.3,     // has_cta
    0.15,    // has_erid (trust signal)
    0.2,     // is_mobile
    0.02,    // hour_of_day
    0.15,    // is_prime_time
    -0.1,    // is_weekend
    0.3,     // channel_subscribers (log scale)
    2.5,     // hist_ctr (strongest predictor)
    1.0,     // hist_win_rate
  ];

  const cpmNorm = Math.min(features.cpm_cents / 5000, 1); // normalize to $50 CPM max
  const subsNorm = Math.log10(features.channel_subscribers + 1) / 6; // log10(1M) ≈ 6

  const featureVector = [
    1,                    // bias
    cpmNorm,
    features.has_image,
    features.title_length / 100,
    features.body_length / 500,
    features.has_cta,
    features.has_erid,
    features.device_mobile,
    features.hour_of_day / 24,
    features.is_prime_time,
    features.is_weekend,
    subsNorm,
    features.hist_ctr,
    features.hist_win_rate,
  ];

  // Dot product
  let logit = 0;
  for (let i = 0; i < weights.length; i++) {
    logit += weights[i] * featureVector[i];
  }

  // Sigmoid
  const pctr = 1 / (1 + Math.exp(-logit));

  // Clamp to reasonable range
  return Math.max(0.001, Math.min(0.15, pctr)); // 0.1% - 15%
}

/**
 * Quality Score calculation (1.0 - 3.0 range)
 * Combines pCTR, historical performance, and creative quality
 */
export function calculateQualityScore(campaign, creative, context, pctr) {
  const perfKey = `${campaign.id}:${creative.id}`;
  const perf = performanceStore.get(perfKey) || { ctr: 0.01, winRate: 0.5, impressions: 0 };

  // Base quality from pCTR (normalized to 0.05 expected CTR = 1.0 quality)
  const ctrQuality = Math.min(pctr / 0.05, 2.0);

  // Historical performance bonus
  const histQuality = perf.impressions > 100
    ? 1 + Math.min(perf.ctr / 0.05, 1.0) * 0.5 // up to 1.5x for good history
    : 1.0;

  // Creative quality signals
  let creativeQuality = 1.0;
  if (creative.image_url) creativeQuality += 0.1;
  if (creative.cta_label) creativeQuality += 0.05;
  if (creative.erid) creativeQuality += 0.1; // verified ad
  if (creative.title && creative.title.length > 10) creativeQuality += 0.05;
  if (creative.body && creative.body.length > 20) creativeQuality += 0.05;

  // Context relevance (simplified)
  let contextQuality = 1.0;
  if (context.channel_category && context.channel_category !== 'general') {
    // Could add category matching logic here
    contextQuality = 1.05;
  }

  const qualityScore = ctrQuality * histQuality * creativeQuality * contextQuality;

  // Clamp to [0.5, 3.0]
  return Math.max(0.5, Math.min(3.0, qualityScore));
}

/**
 * Budget pacing - returns 0-1 multiplier for bid shading
 */
export function getPacingMultiplier(campaign) {
  const now = Date.now();
  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  const dayProgress = (now - dayStart) / (dayEnd - dayStart); // 0-1

  const key = `${campaign.id}:${dayStart}`;
  const pacing = pacingStore.get(key) || { spent: 0, budget: campaign.daily_cap || campaign.budget_cents || 0 };

  if (pacing.budget <= 0) return 1.0; // no daily cap

  const spendRate = pacing.spent / pacing.budget;
  const targetSpendRate = dayProgress;

  // If overspending, shade bid; if underspending, boost slightly
  if (spendRate > targetSpendRate * 1.2) {
    return Math.max(0.3, 1 - (spendRate - targetSpendRate) * 2); // aggressive shade
  }
  if (spendRate < targetSpendRate * 0.8) {
    return Math.min(1.2, 1 + (targetSpendRate - spendRate) * 0.5); // gentle boost
  }
  return 1.0;
}

/**
 * Record spend for pacing
 */
export function recordSpend(campaignId, amountCents) {
  const now = Date.now();
  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  const key = `${campaignId}:${dayStart}`;
  const pacing = pacingStore.get(key) || { spent: 0, budget: 0 };
  pacing.spent += amountCents;
  pacingStore.set(key, pacing);

  // Cleanup old days
  for (const [k, v] of pacingStore.entries()) {
    const day = parseInt(k.split(':').pop(), 10);
    if (day < dayStart - 2 * 24 * 60 * 60 * 1000) {
      pacingStore.delete(k);
    }
  }
}

/**
 * Frequency capping - returns true if should show ad
 * MVP: simple IP-based (replace with privacy-preserving approach)
 */
export function checkFrequencyCap(channelId, creativeId, context) {
  const ip = context.ip || 'unknown';
  const key = `${channelId}:${creativeId}:${ip}`;
  const now = Date.now();
  const hourKey = Math.floor(now / (60 * 60 * 1000));

  const freq = frequencyStore.get(key) || { counts: new Map() };
  const hourCount = freq.counts.get(hourKey) || 0;

  // Cap: max 3 impressions per hour per creative per channel per user
  if (hourCount >= 3) {
    return false;
  }

  freq.counts.set(hourKey, hourCount + 1);
  frequencyStore.set(key, freq);

  // Cleanup old hours
  for (const [k, v] of frequencyStore.entries()) {
    for (const [hk] of v.counts.entries()) {
      if (hk < hourKey - 24) v.counts.delete(hk);
    }
    if (v.counts.size === 0) frequencyStore.delete(k);
  }

  return true;
}

/**
 * Main auction function - enhanced second-price with quality
 */
export function runAuction(campaigns, creativesMap, context = {}) {
  const bids = [];

  for (const campaign of campaigns) {
    const campaignCreatives = creativesMap.get(campaign.id) || [];
    if (campaignCreatives.length === 0) continue;

    // Budget pacing check
    const pacingMult = getPacingMultiplier(campaign);
    if (pacingMult <= 0.1) continue; // effectively paused

    // Frequency cap check (per creative)
    const eligibleCreatives = campaignCreatives.filter(c =>
      checkFrequencyCap(campaign.channel_id, c.id, context)
    );
    if (eligibleCreatives.length === 0) continue;

    // Score each creative, pick best
    let bestCreative = null;
    let bestScore = -1;

    for (const creative of eligibleCreatives) {
      const features = extractFeatures(campaign, creative, context);
      const pctr = predictCTR(features);
      const qualityScore = calculateQualityScore(campaign, creative, context, pctr);

      // Effective bid = base CPM * quality score * pacing multiplier
      const baseCpm = campaign.cpm_cents || 100;
      const effectiveBid = Math.round(baseCpm * qualityScore * pacingMult);

      // Expected value = pCTR * effective bid (for ranking)
      const expectedValue = pctr * effectiveBid;

      if (expectedValue > bestScore) {
        bestScore = expectedValue;
        bestCreative = creative;
        bestCreative._auctionData = {
          pctr,
          qualityScore,
          effectiveBid,
          pacingMult,
          baseCpm,
          features,
        };
      }
    }

    if (bestCreative) {
      bids.push({
        campaign,
        creative: bestCreative,
        baseCpm: bestCreative._auctionData.baseCpm,
        effectiveBid: bestCreative._auctionData.effectiveBid,
        qualityScore: bestCreative._auctionData.qualityScore,
        pctr: bestCreative._auctionData.pctr,
        expectedValue: bestScore,
      });
    }
  }

  if (bids.length === 0) return null;

  // Sort by expected value (pCTR * effective bid) - this is the "ad rank"
  bids.sort((a, b) => b.expectedValue - a.expectedValue);

  const winner = bids[0];
  const secondPrice = bids.length > 1
    ? Math.max(bids[1].effectiveBid, winner.baseCpm)
    : winner.baseCpm;

  // Final CPM = max(winner base, second price) - standard second-price
  const finalCpm = Math.max(winner.baseCpm, secondPrice);

  // Reserve price floor (minimum CPM to show ad)
  const RESERVE_CPM = 50; // $0.50 minimum
  if (finalCpm < RESERVE_CPM) return null;

  // Record spend for pacing
  recordSpend(winner.campaign.id, finalCpm);

  return {
    campaign: winner.campaign,
    creative: winner.creative,
    finalCpm,
    qualityScore: winner.qualityScore,
    pctr: winner.pctr,
    bidders: bids.length,
    auctionType: 'second_price_quality_adjusted',
    reservePrice: RESERVE_CPM,
    allBids: bids.map(b => ({
      campaign_id: b.campaign.id,
      creative_id: b.creative.id,
      baseCpm: b.baseCpm,
      effectiveBid: b.effectiveBid,
      qualityScore: b.qualityScore,
      pctr: b.pctr,
    })),
  };
}

/**
 * Update performance after impression/click
 */
export function recordPerformance(campaignId, creativeId, eventType) {
  const key = `${campaignId}:${creativeId}`;
  const perf = performanceStore.get(key) || {
    impressions: 0,
    clicks: 0,
    ctr: 0.01,
    winRate: 0.5,
    avgCPM: 100,
  };

  if (eventType === 'impression') {
    perf.impressions += 1;
  } else if (eventType === 'click') {
    perf.clicks += 1;
  }

  // Update CTR (exponential moving average)
  if (perf.impressions > 0) {
    perf.ctr = 0.9 * perf.ctr + 0.1 * (perf.clicks / perf.impressions);
  }

  performanceStore.set(key, perf);
}

/**
 * Get auction insights for debugging/admin
 */
export function getAuctionInsights(campaignId, creativeId) {
  const key = `${campaignId}:${creativeId}`;
  const perf = performanceStore.get(key);
  const pacingKey = Object.keys(pacingStore).find(k => k.startsWith(`${campaignId}:`));
  const pacing = pacingKey ? pacingStore.get(pacingKey) : null;

  return {
    performance: perf || null,
    pacing: pacing || null,
    frequencyKeys: Array.from(frequencyStore.keys()).filter(k => k.startsWith(`${campaignId}:`)).length,
  };
}

// Export stores for testing/debugging
export const _stores = {
  featureStore,
  pacingStore,
  frequencyStore,
  performanceStore,
};