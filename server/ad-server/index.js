/**
 * Ad Server — MVP for native channel ads (Etapa 7).
 *
 * Privacy-first: no user IDs, no fingerprints, no device identifiers.
 * Ads only in public channel feeds — never in private chats, groups, calls,
 * or push notifications.
 *
 * Endpoints:
 *   GET    /v1/ads?channel_id=ID  — pick an ad creative for a channel
 *   POST   /v1/ads/impression     — record an impression (anonymous)
 *   GET    /v1/ads/stats?channel_id=ID&from=...&to=...  — aggregate stats (admin)
 *   POST   /v1/ads/campaigns      — advertiser creates a campaign
 *   POST   /v1/ads/creatives      — advertiser creates a creative
 */

import express from 'express';
import { timingSafeEqual, randomBytes } from 'crypto';
import { fileURLToPath } from 'url';
import { resolve } from 'path';
import {
  createCampaign, getCampaign, listCampaignsByChannel,
  createCreative, getCreative, listCreativesByCampaign,
  recordImpression, getImpressionStats, purgeExpiredImpressions,
  createPromotedChannel, getPromotedChannel, listPromotedChannels,
  createPayoutAccount, getPayoutAccount, getPayoutAccountByChannel,
  createPayout, listPayoutsByChannel, updatePayoutStatus,
  creatives,
  calculateAdTax, calculateNetRevenue,
  checkBloggerRegistry, updateBloggerRegistryStatus, getBloggerRegistryStatus,
} from './store.js';
import {
  runAuction,
  recordPerformance,
  extractFeatures,
  predictCTR,
  calculateQualityScore,
  getAuctionInsights,
} from './ranking.js';
// Dynamic import for ES modules
let OrdClient = null;
let MockOrdClient = null;
async function loadOrdClient() {
  if (!OrdClient) {
    const ord = await import('./ord.ts');
    OrdClient = ord.OrdClient;
    MockOrdClient = ord.MockOrdClient;
  }
}

const __filename = fileURLToPath(import.meta.url);

const app = express();
app.use(express.json({ limit: '64kb' }));

const PORT = parseInt(process.env.PORT || '8082', 10);
const IMPRESSION_RETENTION_MS = parseInt(process.env.IMPRESSION_RETENTION_DAYS || '30', 10) * 24 * 60 * 60 * 1000;

// Payout hold period (days) - revenue is held for this period before eligible for payout
const PAYOUT_HOLD_DAYS = parseInt(process.env.PAYOUT_HOLD_DAYS || '7', 10);
// Minimum payout amount in cents
const PAYOUT_MIN_CENTS = parseInt(process.env.PAYOUT_MIN_CENTS || '1000', 10); // $10

// Advertiser/admin token. Campaigns and creatives are created only by staff, so
// these endpoints would otherwise let anyone inject ads into every channel.
const ADMIN_TOKEN = process.env.AD_ADMIN_TOKEN || '';

// Periodic cleanup of old impressions
setInterval(() => purgeExpiredImpressions(IMPRESSION_RETENTION_MS), 60 * 60 * 1000).unref?.();

// Cron job: Automated payouts after hold period
// Runs daily at 3 AM UTC (configurable via CRON_PAYOUT_SCHEDULE or PAYOUT_CRON_HOUR)
const PAYOUT_CRON_HOUR = parseInt(process.env.PAYOUT_CRON_HOUR || '3', 10);
function schedulePayoutCron() {
  const now = new Date();
  const target = new Date(now);
  target.setUTCHours(PAYOUT_CRON_HOUR, 0, 0, 0);
  if (target <= now) target.setUTCDate(target.getUTCDate() + 1);
  const delay = target - now;
  setTimeout(() => {
    runPayoutCron();
    // Reschedule for next day
    setInterval(runPayoutCron, 24 * 60 * 60 * 1000).unref?.();
  }, delay);
}

async function runPayoutCron() {
  console.log('[Cron] Starting automated payout run...');
  try {
    const now = Date.now();
    const holdMs = PAYOUT_HOLD_DAYS * 24 * 60 * 60 * 1000;
    const cutoff = now - holdMs;

    // Get all channels with verified payout accounts
    const accounts = require('./store.js').payoutAccounts.list().filter(a => a.status === 'verified');

    for (const account of accounts) {
      const channelId = account.channel_id;

      // Find last payout for this channel to determine period_from
      const payouts = require('./store.js').listPayoutsByChannel(channelId);
      const lastPayout = payouts.length > 0 ? payouts.reduce((latest, p) => p.period_to > latest.period_to ? p : latest) : null;

      const periodFrom = lastPayout ? lastPayout.period_to : 0;
      const periodTo = cutoff;

      if (periodFrom >= periodTo) continue; // Already paid up to cutoff

      // Calculate revenue in this period
      const stats = require('./store.js').getImpressionStats(channelId, periodFrom, periodTo);
      const campaigns = require('./store.js').listCampaignsByChannel(channelId);
      const cpmByCampaign = new Map(campaigns.map(c => [c.id, c.winning_cpm_cents || c.cpm_cents || 0]));

      let revenueCents = 0;
      for (const [campaignId, count] of Object.entries(stats.by_campaign)) {
        revenueCents += (count * (cpmByCampaign.get(campaignId) || 0)) / 1000;
      }
      revenueCents = Math.round(revenueCents);

      const payoutCents = Math.floor(revenueCents * 0.5); // 50% rev share

      if (payoutCents >= PAYOUT_MIN_CENTS) {
        try {
          const payout = require('./store.js').createPayout({
            channel_id: channelId,
            account_id: account.id,
            period_from: periodFrom,
            period_to: periodTo,
            revenue_cents: revenueCents,
            payout_cents: payoutCents,
            status: 'pending',
          });
          console.log(`[Cron] Created payout ${payout.id} for channel ${channelId}: ${payoutCents} cents`);
        } catch (err) {
          console.error(`[Cron] Failed to create payout for channel ${channelId}:`, err.message);
        }
      }
    }
    console.log('[Cron] Automated payout run completed');
  } catch (err) {
    console.error('[Cron] Automated payout run failed:', err.message);
  }
}

// Start the cron job
schedulePayoutCron();

// ──────────────────────────────────────────────────────────────────────
// Helpers: auth, rate limiting, input validation
// ──────────────────────────────────────────────────────────────────────
function tokensEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function requireAdmin(req, res, next) {
  if (!ADMIN_TOKEN) {
    return res.status(503).json({ error: 'ad server admin token not configured' });
  }
  const header = req.get('authorization') || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const token = bearer || (req.get('x-api-key') || '').trim();
  if (!token || !tokensEqual(token, ADMIN_TOKEN)) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  return next();
}

/** In-memory per-IP fixed-window limiter. */
const buckets = new Map();
function rateLimit(scope, limit, windowMs) {
  return (req, res, next) => {
    const key = `${scope}:${req.ip}`;
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.reset <= now) {
      bucket = { count: 0, reset: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      res.set('Retry-After', String(Math.ceil((bucket.reset - now) / 1000)));
      return res.status(429).json({ error: 'too many requests' });
    }
    return next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.reset <= now) buckets.delete(key);
}, 60 * 1000).unref?.();

/** Accepts only absolute http(s) URLs so a creative cannot smuggle javascript: etc. */
function isHttpUrl(value, maxLength = 2048) {
  if (typeof value !== 'string' || value.length === 0 || value.length > maxLength) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function shortString(value, maxLength) {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength;
}

// ──────────────────────────────────────────────────────────────────────
// GET /v1/ads — pick an ad for a channel (ML ranking + quality-adjusted second-price auction)
// ──────────────────────────────────────────────────────────────────────
app.get('/v1/ads', rateLimit('ads', 120, 60 * 1000), (req, res) => {
  const { channel_id, country, device_type, channel_subscribers, channel_category } = req.query;
  if (!shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'channel_id required' });
  }

  const campaigns = listCampaignsByChannel(channel_id);
  if (campaigns.length === 0) {
    return res.status(204).end(); // no ad available
  }

  // Build creatives map for auction
  const creativesMap = new Map();
  for (const campaign of campaigns) {
    const campaignCreatives = listCreativesByCampaign(campaign.id);
    if (campaignCreatives.length > 0) {
      creativesMap.set(campaign.id, campaignCreatives);
    }
  }

  if (creativesMap.size === 0) {
    return res.status(204).end();
  }

  // Context for ML ranking
  const context = {
    country: country || 'RU',
    device_type: device_type || 'mobile',
    channel_id,
    channel_subscribers: parseInt(channel_subscribers || '0', 10),
    channel_category: channel_category || 'general',
    ip: req.ip,
  };

  // Run enhanced auction
  const auctionResult = runAuction(campaigns, creativesMap, context);

  if (!auctionResult) {
    return res.status(204).end(); // no eligible bids or below reserve
  }

  const { campaign, creative, finalCpm, qualityScore, pctr, bidders, allBids } = auctionResult;

  // Record winning CPM for revenue calculation
  campaign.winning_cpm_cents = finalCpm;

  return res.json({
    ad: {
      creative_id: creative.id,
      campaign_id: campaign.id,
      title: creative.title,
      body: creative.body,
      image_url: creative.image_url,
      click_url: creative.click_url,
      erid: creative.erid || null,
      marked_as_ad: true,
      // Auction metadata (for transparency/debugging)
      _auction: {
        cpm_cents: finalCpm,
        quality_score: Math.round(qualityScore * 100) / 100,
        pctr: Math.round(pctr * 10000) / 10000,
        bidders,
        auction_type: 'second_price_quality_adjusted',
        all_bids: allBids,
      },
    },
  });
});

// ──────────────────────────────────────────────────────────────────────
// POST /v1/ads/impression — record an anonymous impression
// ──────────────────────────────────────────────────────────────────────
app.post('/v1/ads/impression', rateLimit('impression', 120, 60 * 1000), (req, res) => {
  const { campaign_id, creative_id, channel_id, country, device_type } = req.body || {};
  if (!shortString(campaign_id, 128) || !shortString(creative_id, 128) || !shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'campaign_id, creative_id, channel_id required' });
  }
  if ((country != null && !shortString(country, 8)) || (device_type != null && !shortString(device_type, 32))) {
    return res.status(400).json({ error: 'invalid country or device_type' });
  }

  // Only real creatives can be counted, otherwise anyone can inflate revenue
  // (or fill the data directory) with made-up ids.
  const campaign = getCampaign(campaign_id);
  const creative = getCreative(creative_id);
  if (!campaign || !creative || creative.campaign_id !== campaign.id) {
    return res.status(404).json({ error: 'unknown campaign or creative' });
  }
  if (campaign.channel_id !== channel_id) {
    return res.status(400).json({ error: 'channel does not match campaign' });
  }

  recordImpression(campaign_id, creative_id, channel_id, { country, device_type });

  // Record performance for ML ranking
  recordPerformance(campaign_id, creative_id, 'impression');

  return res.status(201).json({ ok: true });
});

// ──────────────────────────────────────────────────────────────────────
// POST /v1/ads/click — record an anonymous click (for CTR tracking)
// ──────────────────────────────────────────────────────────────────────
app.post('/v1/ads/click', rateLimit('click', 120, 60 * 1000), (req, res) => {
  const { campaign_id, creative_id, channel_id } = req.body || {};
  if (!shortString(campaign_id, 128) || !shortString(creative_id, 128) || !shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'campaign_id, creative_id, channel_id required' });
  }

  const campaign = getCampaign(campaign_id);
  const creative = getCreative(creative_id);
  if (!campaign || !creative || creative.campaign_id !== campaign.id) {
    return res.status(404).json({ error: 'unknown campaign or creative' });
  }
  if (campaign.channel_id !== channel_id) {
    return res.status(400).json({ error: 'channel does not match campaign' });
  }

  // Record click for ML ranking
  recordPerformance(campaign_id, creative_id, 'click');

  return res.status(201).json({ ok: true });
});

// ──────────────────────────────────────────────────────────────────────
// GET /v1/auction/insights — auction debugging (admin only)
// ──────────────────────────────────────────────────────────────────────
app.get('/v1/auction/insights', requireAdmin, rateLimit('insights', 30, 60 * 1000), (req, res) => {
  const { campaign_id, creative_id } = req.query;
  if (!shortString(campaign_id, 128) || !shortString(creative_id, 128)) {
    return res.status(400).json({ error: 'campaign_id and creative_id required' });
  }

  const insights = getAuctionInsights(campaign_id, creative_id);
  return res.json({ insights });
});

// ──────────────────────────────────────────────────────────────────────
// GET /v1/ads/stats — aggregate impression stats (no user data)
//
// The numbers (especially revenue and the derived payout) are per-channel
// business data, so they are staff-only: without a configured admin token the
// endpoint answers 503 instead of exposing every channel's revenue to anyone
// who guesses a channel id.
// ──────────────────────────────────────────────────────────────────────
app.get('/v1/ads/stats', requireAdmin, rateLimit('stats', 60, 60 * 1000), (req, res) => {
  const { channel_id, from, to } = req.query;
  if (!shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'channel_id required' });
  }

  const fromMs = from ? parseInt(from, 10) : 0;
  const toMs = to ? parseInt(to, 10) : Date.now();

  const stats = getImpressionStats(channel_id, fromMs, toMs);

  // Estimated revenue: each campaign pays cpm_cents per 1000 impressions.
  // Clicks are deliberately not reported: they are handled locally by the
  // client (no click beacon), so the server has no click data to count.
  const cpmByCampaign = new Map(listCampaignsByChannel(channel_id).map((c) => [c.id, c.cpm_cents || 0]));
  let revenueCents = 0;
  for (const [campaignId, count] of Object.entries(stats.by_campaign)) {
    revenueCents += (count * (cpmByCampaign.get(campaignId) || 0)) / 1000;
  }

  return res.json({
    ...stats,
    channel_id,
    from: fromMs,
    to: toMs,
    impressions: stats.total,
    clicks: 0,
    revenue_cents: Math.round(revenueCents),
  });
});

// ──────────────────────────────────────────────────────────────────────
// POST /v1/ads/campaigns — advertiser creates a campaign
// ──────────────────────────────────────────────────────────────────────
app.post('/v1/ads/campaigns', requireAdmin, (req, res) => {
  const { advertiser_id, channel_id, budget_cents, cpm_cents, daily_cap } = req.body || {};
  if (!shortString(advertiser_id, 128) || !shortString(channel_id, 128) || !budget_cents) {
    return res.status(400).json({ error: 'advertiser_id, channel_id, budget_cents required' });
  }

  const budget = parseInt(budget_cents, 10);
  const cpm = cpm_cents ? parseInt(cpm_cents, 10) : 0;
  const cap = daily_cap ? parseInt(daily_cap, 10) : null;
  if (!Number.isFinite(budget) || budget <= 0) {
    return res.status(400).json({ error: 'budget_cents must be a positive integer' });
  }
  if (!Number.isFinite(cpm) || cpm < 0 || (cap !== null && (!Number.isFinite(cap) || cap <= 0))) {
    return res.status(400).json({ error: 'invalid cpm_cents or daily_cap' });
  }

  const campaign = createCampaign({
    advertiser_id,
    channel_id,
    budget_cents: budget,
    cpm_cents: cpm,
    daily_cap: cap,
  });
  return res.status(201).json({ campaign });
});

// ──────────────────────────────────────────────────────────────────────
// POST /v1/ads/creatives — advertiser creates a creative
// ──────────────────────────────────────────────────────────────────────
app.post('/v1/ads/creatives', requireAdmin, (req, res) => {
  const { campaign_id, title, body, image_url, click_url, erid } = req.body || {};
  if (!shortString(campaign_id, 128) || !shortString(title, 200) || !click_url) {
    return res.status(400).json({ error: 'campaign_id, title, click_url required' });
  }
  if (!getCampaign(campaign_id)) {
    return res.status(404).json({ error: 'unknown campaign' });
  }
  if (!isHttpUrl(click_url) || (image_url != null && image_url !== '' && !isHttpUrl(image_url))) {
    return res.status(400).json({ error: 'click_url and image_url must be http(s) URLs' });
  }
  if (body != null && (typeof body !== 'string' || body.length > 2000)) {
    return res.status(400).json({ error: 'invalid body' });
  }
  if (erid != null && !shortString(erid, 64)) {
    return res.status(400).json({ error: 'invalid erid' });
  }

  const creative = createCreative({
    campaign_id,
    title,
    body: body || '',
    image_url: image_url || null,
    click_url,
    erid: erid || null,
  });
  return res.status(201).json({ creative });
});

// ──────────────────────────────────────────────────────────────────────
// GET /v1/ads/channels — promoted channels for catalog/search
// ──────────────────────────────────────────────────────────────────────
app.get('/v1/ads/channels', rateLimit('promoted', 60, 60 * 1000), (req, res) => {
  const { limit } = req.query;
  const lim = Math.min(Math.max(parseInt(limit || '3', 10), 1), 20);
  const channels = listPromotedChannels(lim);
  return res.json({ channels });
});

// ──────────────────────────────────────────────────────────────────────
// POST /v1/ads/promoted — create a promoted channel (admin only)
// ──────────────────────────────────────────────────────────────────────
app.post('/v1/ads/promoted', requireAdmin, (req, res) => {
  const { channel_id, name, description, avatar, subscribers, cta_label, destination_url, accent, priority } = req.body || {};
  if (!shortString(channel_id, 128) || !shortString(name, 100) || !isHttpUrl(destination_url)) {
    return res.status(400).json({ error: 'channel_id, name, destination_url required (destination_url must be http(s))' });
  }
  if (description != null && (!shortString(description, 500))) {
    return res.status(400).json({ error: 'description too long' });
  }
  if (accent != null && !/^#[0-9a-fA-F]{6}$/.test(accent)) {
    return res.status(400).json({ error: 'accent must be a hex color like #ff4e18' });
  }
  const promoted = createPromotedChannel({
    channel_id,
    name,
    description: description || '',
    avatar: avatar || null,
    subscribers: typeof subscribers === 'number' && subscribers >= 0 ? subscribers : 0,
    cta_label: cta_label || 'Подробнее',
    destination_url,
    accent: accent || '#ff4e18',
    priority: typeof priority === 'number' ? priority : 0,
  });
  return res.status(201).json({ promoted });
});

// ──────────────────────────────────────────────────────────────────────
// Payout endpoints (50% rev share)
// ──────────────────────────────────────────────────────────────────────

// POST /v1/payouts/account — create/verify payout account (channel admin)
app.post('/v1/payouts/account', requireAdmin, (req, res) => {
  const { channel_id, type, details } = req.body || {};
  // type: 'self_employed' | 'individual' | 'legal_entity'
  // details: { inn, bank_account, wallet_address, etc. }
  if (!shortString(channel_id, 128) || !shortString(type, 32)) {
    return res.status(400).json({ error: 'channel_id and type required' });
  }
  const existing = getPayoutAccountByChannel(channel_id);
  if (existing) {
    return res.status(409).json({ error: 'payout account already exists for this channel', account: existing });
  }
  const account = createPayoutAccount({ channel_id, type, details: details || {}, status: 'pending_verification' });
  return res.status(201).json({ account });
});

// GET /v1/payouts/account?channel_id=ID
app.get('/v1/payouts/account', requireAdmin, (req, res) => {
  const { channel_id } = req.query;
  if (!shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'channel_id required' });
  }
  const account = getPayoutAccountByChannel(channel_id);
  if (!account) return res.status(404).json({ error: 'not found' });
  return res.json({ account });
});

// POST /v1/payouts — create payout (called by admin/cron after hold period)
app.post('/v1/payouts', requireAdmin, (req, res) => {
  const { channel_id, period_from, period_to } = req.body || {};
  if (!shortString(channel_id, 128) || !Number.isFinite(period_from) || !Number.isFinite(period_to)) {
    return res.status(400).json({ error: 'channel_id, period_from, period_to required' });
  }
  const stats = getImpressionStats(channel_id, period_from, period_to);
  const cpmByCampaign = new Map(listCampaignsByChannel(channel_id).map((c) => [c.id, c.winning_cpm_cents || c.cpm_cents || 0]));
  let revenueCents = 0;
  for (const [campaignId, count] of Object.entries(stats.by_campaign)) {
    revenueCents += (count * (cpmByCampaign.get(campaignId) || 0)) / 1000;
  }
  revenueCents = Math.round(revenueCents);
  const payoutCents = Math.floor(revenueCents * 0.5); // 50% rev share

  if (payoutCents <= 0) {
    return res.status(400).json({ error: 'no revenue to payout' });
  }

  const account = getPayoutAccountByChannel(channel_id);
  if (!account || account.status !== 'verified') {
    return res.status(400).json({ error: 'verified payout account required' });
  }

  const payout = createPayout({
    channel_id,
    account_id: account.id,
    period_from,
    period_to,
    revenue_cents: revenueCents,
    payout_cents: payoutCents,
    status: 'pending',
  });
  return res.status(201).json({ payout });
});

// GET /v1/payouts?channel_id=ID
app.get('/v1/payouts', requireAdmin, (req, res) => {
  const { channel_id } = req.query;
  if (!shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'channel_id required' });
  }
  const payoutList = listPayoutsByChannel(channel_id);
  return res.json({ payouts: payoutList });
});

// POST /v1/payouts/:id/complete — mark payout as completed (with txid)
app.post('/v1/payouts/:id/complete', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { txid } = req.body || {};
  if (!shortString(txid, 128)) {
    return res.status(400).json({ error: 'txid required' });
  }
  const payout = updatePayoutStatus(id, 'completed', txid);
  if (!payout) return res.status(404).json({ error: 'not found' });
  return res.json({ payout });
});

// ──────────────────────────────────────────────────────────────────────
// ERID generation (ОРД integration)
// ──────────────────────────────────────────────────────────────────────

// POST /v1/erid — generate ERID for a creative (admin)
app.post('/v1/erid', requireAdmin, async (req, res) => {
  const { creative_id, advertiser_name, advertiser_inn, advertiser_ogrn, campaign_name, start_date, end_date, targeting } = req.body || {};
  if (!shortString(creative_id, 128) || !shortString(advertiser_name, 200)) {
    return res.status(400).json({ error: 'creative_id and advertiser_name required' });
  }
  const creative = getCreative(creative_id);
  if (!creative) return res.status(404).json({ error: 'creative not found' });
  if (creative.erid) return res.json({ erid: creative.erid, status: 'existing' });

  let erid;
  let status = 'mock';

  // Try to use real ОРД client if credentials are configured
  if (process.env.ORD_CLIENT_ID && process.env.ORD_CLIENT_SECRET) {
    try {
      await loadOrdClient();
      const ordClient = new OrdClient({
        operator: process.env.ORD_OPERATOR || 'yandex',
        clientId: process.env.ORD_CLIENT_ID,
        clientSecret: process.env.ORD_CLIENT_SECRET,
      });

      const campaign = getCampaign(creative.campaign_id);
      const registerResult = await ordClient.registerAd({
        advertiserName: advertiser_name,
        advertiserInn: advertiser_inn,
        advertiserOgrn: advertiser_ogrn,
        campaignName: campaign_name || campaign?.advertiser_id || 'Unknown',
        creativeTitle: creative.title,
        creativeBody: creative.body,
        creativeImageUrl: creative.image_url,
        creativeClickUrl: creative.click_url,
        startDate: start_date || new Date().toISOString(),
        endDate: end_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        targeting,
      });

      erid = registerResult.erid;
      status = 'registered';
    } catch (error) {
      console.warn('[ORD] Registration failed, falling back to mock:', error.message);
    }
  }

  // Fallback to mock ERID
  if (!erid) {
    erid = `erid_${randomBytes(8).toString('hex')}`;
    status = 'mock';
  }

  // Update creative with ERID
  creatives.set(creative_id, { erid });

  return res.json({ erid, creative_id, status });
});

// ──────────────────────────────────────────────────────────────────────
// 3% Advertising Tax (Рекламный сбор)
// ──────────────────────────────────────────────────────────────────────

// GET /v1/tax/calculate?revenue_cents=100000
app.get('/v1/tax/calculate', requireAdmin, (req, res) => {
  const { revenue_cents } = req.query;
  const revenue = parseInt(revenue_cents || '0', 10);
  if (!Number.isFinite(revenue) || revenue < 0) {
    return res.status(400).json({ error: 'revenue_cents required' });
  }
  const tax = calculateAdTax(revenue);
  const net = calculateNetRevenue(revenue);
  return res.json({ revenue_cents: revenue, tax_cents: tax, net_cents: net, rate: 0.03 });
});

// ──────────────────────────────────────────────────────────────────────
// Blogger Registry (Реестр блогеров РКН) — channels 10,000+
// ──────────────────────────────────────────────────────────────────────

// GET /v1/blogger-registry?channel_id=ID
app.get('/v1/blogger-registry', requireAdmin, (req, res) => {
  const { channel_id, channel_name, subscribers } = req.query;
  if (!shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'channel_id required' });
  }
  const subscribersCount = parseInt(subscribers || '0', 10);
  const entry = checkBloggerRegistry(channel_id, channel_name || channel_id, subscribersCount);
  return res.json({ entry });
});

// POST /v1/blogger-registry — update status (when manually verified)
app.post('/v1/blogger-registry', requireAdmin, (req, res) => {
  const { channel_id, status, registry_number } = req.body || {};
  if (!shortString(channel_id, 128) || !['pending', 'registered', 'failed'].includes(status)) {
    return res.status(400).json({ error: 'channel_id and valid status required' });
  }
  const entry = updateBloggerRegistryStatus(channel_id, status, registry_number);
  if (!entry) return res.status(404).json({ error: 'not found' });
  return res.json({ entry });
});

// Bind a port only when this file is the entry point, so tests can import the
// app and listen on an ephemeral port instead of colliding with a running
// server (or a previous test run).
const isMainModule =
  typeof process.argv[1] === 'string' && resolve(process.argv[1]) === __filename;

if (isMainModule) {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Ad server listening on :${PORT}`);
  });
}

export default app;
