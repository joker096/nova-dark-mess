/// <reference types="vitest/globals" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { x25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64 } from '../crypto/aes';
import { deriveIdentityFromMnemonic } from '../crypto/identity';
import { createChannelCertificate } from './channelSigning';
import { grantChannelPendingEnvelopes, runGrantPass } from './grantDaemon';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const identity = deriveIdentityFromMnemonic(MNEMONIC);
const CHANNEL_ID = 'chan-grant-1';
const certificate = createChannelCertificate(identity, CHANNEL_ID);

function subscriberKey(): string {
  return bufferToBase64(x25519.getPublicKey(x25519.utils.randomSecretKey()));
}

interface Call {
  url: string;
  method: string;
  body: Record<string, unknown> | null;
}

let calls: Call[] = [];
let channel: Record<string, unknown>;
let pending: Record<string, unknown>[];
let subscribers: Record<string, unknown>[];
let uploadStatus = 200;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function installFetch() {
  calls = [];
  channel = {
    ch: CHANNEL_ID,
    certificate,
    access: 'paid',
    pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
    preview: null,
    currentEpoch: 2,
    updatedAt: new Date().toISOString(),
  };
  pending = [];
  subscribers = [];
  uploadStatus = 200;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = (init.method || 'GET').toUpperCase();
      calls.push({
        url,
        method,
        body: init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null,
      });
      if (url.includes('/pending')) {
        return json({ ok: true, currentEpoch: channel.currentEpoch, pending });
      }
      if (url.includes('/subscribers')) {
        return json({ ok: true, currentEpoch: channel.currentEpoch, subscribers });
      }
      if (url.includes('/epochs')) {
        return json({ ok: true, epoch: init.body ? JSON.parse(String(init.body)).meta : {} });
      }
      if (url.includes('/envelopes/')) {
        if (uploadStatus !== 200) return json({ ok: false, reason: 'upload failed' }, uploadStatus);
        const body = init.body ? (JSON.parse(String(init.body)) as { envelopes: unknown[] }) : { envelopes: [] };
        return json({ ok: true, stored: body.envelopes.length, rejected: [] });
      }
      if (url.endsWith(`/api/channels/${CHANNEL_ID}`)) {
        return json({ ok: true, channel });
      }
      return json({ ok: false, reason: `unexpected ${method} ${url}` });
    }),
  );
}

const NOW = Date.now();

function activeSubscriber(fp: string, epoch: number | null) {
  return {
    fp,
    x25519Pub: subscriberKey(),
    status: 'active',
    expiresAt: NOW + 86_400_000,
    epoch,
  };
}

describe('grant daemon pass', () => {
  beforeEach(() => {
    installFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('grants pending subscribers and stale epochs only', async () => {
    pending = [{ fp: 'nova_pk_pending', x25519Pub: subscriberKey(), expiresAt: NOW + 86_400_000 }];
    subscribers = [
      activeSubscriber('nova_pk_stale', 1),
      activeSubscriber('nova_pk_current', 2),
      { ...activeSubscriber('nova_pk_expired', 1), expiresAt: NOW - 1000 },
    ];

    const result = await grantChannelPendingEnvelopes(identity, CHANNEL_ID);

    expect(result).toMatchObject({
      channelId: CHANNEL_ID,
      epoch: 2,
      skipped: false,
      pending: 0,
      targets: 2,
      granted: 2,
      failed: [],
    });
    const upload = calls.find((call) => call.method === 'PUT');
    expect(upload?.url).toContain('/envelopes/2');
    const envelopes = (upload?.body as { envelopes: { to: string }[] }).envelopes;
    expect(envelopes.map((envelope) => envelope.to).sort()).toEqual([
      'nova_pk_pending',
      'nova_pk_stale',
    ]);
  });

  it('skips a free channel without touching envelopes', async () => {
    channel.access = 'free';

    const result = await grantChannelPendingEnvelopes(identity, CHANNEL_ID);

    expect(result.skipped).toBe(true);
    expect(calls.some((call) => call.url.includes('/pending'))).toBe(false);
    expect(calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('declares epoch 1 when the first subscriber arrives', async () => {
    channel.currentEpoch = 0;
    pending = [{ fp: 'nova_pk_first', x25519Pub: subscriberKey(), expiresAt: NOW + 86_400_000 }];

    const result = await grantChannelPendingEnvelopes(identity, CHANNEL_ID);

    expect(result).toMatchObject({ epoch: 1, granted: 1, skipped: false });
    const order = calls.map((call) => `${call.method} ${call.url.replace(/^.*\/api/, '/api')}`);
    expect(order).toEqual([
      `GET /api/channels/${CHANNEL_ID}`,
      `GET /api/channels/${CHANNEL_ID}/pending`,
      `GET /api/channels/${CHANNEL_ID}/subscribers`,
      `POST /api/channels/${CHANNEL_ID}/epochs`,
      `PUT /api/channels/${CHANNEL_ID}/envelopes/1`,
    ]);
  });

  it('does not declare an epoch for a channel nobody subscribed to', async () => {
    channel.currentEpoch = 0;

    const result = await grantChannelPendingEnvelopes(identity, CHANNEL_ID);

    expect(result.skipped).toBe(true);
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });

  it('skips a run when everyone already has the current epoch', async () => {
    subscribers = [activeSubscriber('nova_pk_current', 2)];

    const result = await grantChannelPendingEnvelopes(identity, CHANNEL_ID);

    expect(result.skipped).toBe(true);
    expect(calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('rejects an invalid certificate before granting anything', async () => {
    channel.certificate = {
      ...certificate,
      ownerFp: `nova_pk_${'a'.repeat(64)}`,
    };

    await expect(grantChannelPendingEnvelopes(identity, CHANNEL_ID)).rejects.toThrow(
      'Invalid channel certificate',
    );
    expect(calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('keeps granting other channels when one channel fails', async () => {
    pending = [{ fp: 'nova_pk_pending', x25519Pub: subscriberKey(), expiresAt: NOW + 86_400_000 }];
    const entries = await runGrantPass(identity, ['broken-channel', CHANNEL_ID]);

    expect(entries).toHaveLength(2);
    expect(entries[0].error).toBeDefined();
    expect(entries[1].result?.granted).toBe(1);
  });
});
