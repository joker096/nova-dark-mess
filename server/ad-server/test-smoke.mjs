/**
 * Smoke tests for the ad server.
 *
 * Covers the auth boundary added in the 2026-11-27 audit: campaign/creative
 * creation and the revenue aggregate stats endpoint are staff-only, while ad
 * selection and anonymous impressions stay public.
 *
 * Run: node test-smoke.mjs (from server/ad-server)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ad-server-test-'));
process.env.AD_ADMIN_TOKEN = 'test-admin-token';
process.env.DATA_DIR = TMP;

const { default: app } = await import('./index.js');

const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

let passed = 0;
let failed = 0;

async function check(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name}`);
    console.error(`  ${error?.message || error}`);
  }
}

async function call(method, route, body, headers = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, json: text ? JSON.parse(text) : null };
}

const admin = { Authorization: 'Bearer test-admin-token' };
let campaignId = '';
let creativeId = '';

await check('campaign creation without token is rejected', async () => {
  const res = await call('POST', '/v1/ads/campaigns', {
    advertiser_id: 'adv-1',
    channel_id: 'ch-1',
    budget_cents: 10_000,
  });
  assert.equal(res.status, 401);
});

await check('campaign creation with a wrong token is rejected', async () => {
  const res = await call(
    'POST',
    '/v1/ads/campaigns',
    { advertiser_id: 'adv-1', channel_id: 'ch-1', budget_cents: 10_000 },
    { Authorization: 'Bearer not-the-token' },
  );
  assert.equal(res.status, 401);
});

await check('campaign creation with the admin token works', async () => {
  const res = await call(
    'POST',
    '/v1/ads/campaigns',
    { advertiser_id: 'adv-1', channel_id: 'ch-1', budget_cents: 10_000, cpm_cents: 100 },
    admin,
  );
  assert.equal(res.status, 201);
  campaignId = res.json.campaign.id;
  assert.ok(campaignId);
});

await check('creative creation requires the admin token', async () => {
  const res = await call('POST', '/v1/ads/creatives', {
    campaign_id: campaignId,
    title: 'Test creative',
    click_url: 'https://example.com/ad',
  });
  assert.equal(res.status, 401);
});

await check('creative creation rejects javascript: urls', async () => {
  const res = await call(
    'POST',
    '/v1/ads/creatives',
    { campaign_id: campaignId, title: 'Bad', click_url: 'javascript:alert(1)' },
    admin,
  );
  assert.equal(res.status, 400);
});

await check('creative creation with the admin token works', async () => {
  const res = await call(
    'POST',
    '/v1/ads/creatives',
    { campaign_id: campaignId, title: 'Test creative', click_url: 'https://example.com/ad' },
    admin,
  );
  assert.equal(res.status, 201);
  creativeId = res.json.creative.id;
  assert.ok(creativeId);
});

await check('ad selection stays public', async () => {
  const res = await call('GET', '/v1/ads?channel_id=ch-1');
  assert.equal(res.status, 200);
  assert.equal(res.json.ad.creative_id, creativeId);
  assert.equal(res.json.ad.marked_as_ad, true);
});

await check('anonymous impression is recorded', async () => {
  const res = await call('POST', '/v1/ads/impression', {
    campaign_id: campaignId,
    creative_id: creativeId,
    channel_id: 'ch-1',
  });
  assert.equal(res.status, 201);
});

await check('impressions for unknown creatives are rejected', async () => {
  const res = await call('POST', '/v1/ads/impression', {
    campaign_id: campaignId,
    creative_id: 'made-up',
    channel_id: 'ch-1',
  });
  assert.equal(res.status, 404);
});

await check('stats without a token are rejected', async () => {
  const res = await call('GET', '/v1/ads/stats?channel_id=ch-1');
  assert.equal(res.status, 401);
});

await check('stats with a wrong token are rejected', async () => {
  const res = await call('GET', '/v1/ads/stats?channel_id=ch-1', undefined, {
    Authorization: 'Bearer not-the-token',
  });
  assert.equal(res.status, 401);
});

await check('stats with the admin token return the aggregates', async () => {
  const res = await call('GET', '/v1/ads/stats?channel_id=ch-1', undefined, admin);
  assert.equal(res.status, 200);
  assert.equal(res.json.channel_id, 'ch-1');
  assert.equal(res.json.impressions, 1);
  assert.equal(typeof res.json.revenue_cents, 'number');
});

// Auction metadata in ad response
await check('ad response includes auction metadata', async () => {
  const res = await call('GET', '/v1/ads?channel_id=ch-1');
  assert.equal(res.status, 200);
  assert.ok(res.json.ad._auction);
  assert.equal(typeof res.json.ad._auction.cpm_cents, 'number');
  assert.ok(res.json.ad._auction.cpm_cents > 0);
});

// Promoted channels endpoint
await check('promoted channels endpoint works', async () => {
  const res = await call('POST', '/v1/ads/promoted', {
    channel_id: 'promo-ch-1',
    name: 'Test Promoted Channel',
    destination_url: 'https://example.com/promo',
  }, admin);
  assert.equal(res.status, 201);
  assert.equal(res.json.promoted.channel_id, 'promo-ch-1');
});

await check('promoted channels list is public', async () => {
  const res = await call('GET', '/v1/ads/channels?limit=5');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.json.channels));
  assert.ok(res.json.channels.length >= 1);
});

// ERID generation
await check('ERID generation works', async () => {
  const res = await call('POST', '/v1/erid', {
    creative_id: creativeId,
    advertiser_name: 'Test Advertiser',
  }, admin);
  assert.equal(res.status, 200);
  assert.ok(res.json.erid);
  assert.ok(res.json.erid.startsWith('erid_'));
});

await check('ERID requires admin token', async () => {
  const res = await call('POST', '/v1/erid', {
    creative_id: creativeId,
    advertiser_name: 'Test Advertiser',
  });
  assert.equal(res.status, 401);
});

await check('payout account creation', async () => {
  const res = await call('POST', '/v1/payouts/account', {
    channel_id: 'ch-1',
    type: 'self_employed',
    details: { inn: '1234567890' },
  }, admin);
  assert.equal(res.status, 201);
  assert.ok(res.json.account.id);
});

// Payout creation requires verified account (will fail initially)
await check('payout creation requires verified account', async () => {
  const res = await call('POST', '/v1/payouts', {
    channel_id: 'ch-1',
    period_from: 0,
    period_to: Date.now(),
  }, admin);
  // Fails because account is not verified yet
  assert.ok([400, 409].includes(res.status));
});

// 3% Advertising Tax
await check('tax calculation works', async () => {
  const res = await call('GET', '/v1/tax/calculate?revenue_cents=100000', undefined, admin);
  assert.equal(res.status, 200);
  assert.equal(res.json.revenue_cents, 100000);
  assert.equal(res.json.tax_cents, 3000); // 3% of 100000 = 3000 cents
  assert.equal(res.json.net_cents, 97000);
});

// Blogger Registry
await check('blogger registry check works', async () => {
  const res = await call('GET', '/v1/blogger-registry?channel_id=test-ch-1&channel_name=Test&subscribers=5000', undefined, admin);
  assert.equal(res.status, 200);
  assert.equal(res.json.entry.channel_id, 'test-ch-1');
  assert.equal(res.json.entry.status, 'not_required');
});

await check('blogger registry requires registration for 10k+', async () => {
  const res = await call('GET', '/v1/blogger-registry?channel_id=big-ch-1&channel_name=Big&subscribers=15000', undefined, admin);
  assert.equal(res.status, 200);
  assert.equal(res.json.entry.status, 'pending');
});

await check('blogger registry update status', async () => {
  const res = await call('POST', '/v1/blogger-registry', {
    channel_id: 'big-ch-1',
    status: 'registered',
    registry_number: 'RKN-12345',
  }, admin);
  assert.equal(res.status, 200);
  assert.equal(res.json.entry.status, 'registered');
  assert.equal(res.json.entry.registry_number, 'RKN-12345');
});

await new Promise((resolve) => server.close(resolve));
fs.rmSync(TMP, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
