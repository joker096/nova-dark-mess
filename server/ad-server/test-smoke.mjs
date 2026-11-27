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

await new Promise((resolve) => server.close(resolve));
fs.rmSync(TMP, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
