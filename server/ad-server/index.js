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
import { timingSafeEqual } from 'crypto';
import { fileURLToPath } from 'url';
import { resolve } from 'path';
import {
  createCampaign, getCampaign, listCampaignsByChannel,
  createCreative, getCreative, listCreativesByCampaign,
  recordImpression, getImpressionStats, purgeExpiredImpressions,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);

const app = express();
app.use(express.json({ limit: '64kb' }));

const PORT = parseInt(process.env.PORT || '8082', 10);
const IMPRESSION_RETENTION_MS = parseInt(process.env.IMPRESSION_RETENTION_DAYS || '30', 10) * 24 * 60 * 60 * 1000;

// Advertiser/admin token. Campaigns and creatives are created only by staff, so
// these endpoints would otherwise let anyone inject ads into every channel.
const ADMIN_TOKEN = process.env.AD_ADMIN_TOKEN || '';

// Periodic cleanup of old impressions
setInterval(() => purgeExpiredImpressions(IMPRESSION_RETENTION_MS), 60 * 60 * 1000).unref?.();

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
// GET /v1/ads — pick an ad for a channel
// ──────────────────────────────────────────────────────────────────────
app.get('/v1/ads', rateLimit('ads', 120, 60 * 1000), (req, res) => {
  const { channel_id } = req.query;
  if (!shortString(channel_id, 128)) {
    return res.status(400).json({ error: 'channel_id required' });
  }

  const campaigns = listCampaignsByChannel(channel_id);
  if (campaigns.length === 0) {
    return res.status(204).end(); // no ad available
  }

  // Deterministic pick: first active campaign (MVP — manual sales, no auction yet)
  const campaign = campaigns[0];
  const creatives = listCreativesByCampaign(campaign.id);
  if (creatives.length === 0) {
    return res.status(204).end();
  }

  const creative = creatives[0];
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
  return res.status(201).json({ ok: true });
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
