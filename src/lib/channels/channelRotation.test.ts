/// <reference types="vitest/globals" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { x25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64 } from '../crypto/aes';
import { deriveIdentityFromMnemonic } from '../crypto/identity';
import { deriveChannelEpochKey } from './channelCrypto';
import { createChannelCertificate } from './channelSigning';
import { revokeChannelSubscriber, rotateChannelEpoch } from './channelRotation';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const identity = deriveIdentityFromMnemonic(MNEMONIC);

const CHANNEL_ID = 'chan-rotate-1';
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

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function installFetch(options: { rejected?: { to: string; reason: string }[] } = {}) {
  calls = [];
  const activeFp = 'nova_pk_active';
  const activePub = subscriberKey();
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

      if (url.includes('/subscribers')) {
        return json({
          ok: true,
          currentEpoch: 1,
          subscribers: [
            {
              fp: activeFp,
              x25519Pub: activePub,
              status: 'active',
              expiresAt: Date.now() + 86_400_000,
              epoch: 1,
            },
            {
              fp: 'nova_pk_pending',
              x25519Pub: subscriberKey(),
              status: 'pending_grant',
              expiresAt: Date.now() + 86_400_000,
              epoch: null,
            },
            {
              fp: 'nova_pk_expired',
              x25519Pub: subscriberKey(),
              status: 'active',
              expiresAt: Date.now() - 1000,
              epoch: 1,
            },
          ],
        });
      }
      if (url.includes('/epochs')) {
        const body = init.body ? (JSON.parse(String(init.body)) as { meta: unknown }) : { meta: {} };
        return json({ ok: true, epoch: body.meta });
      }
      if (url.includes('/envelopes/2')) {
        const body = init.body ? (JSON.parse(String(init.body)) as { envelopes: unknown[] }) : { envelopes: [] };
        return json({
          ok: true,
          stored: body.envelopes.length - (options.rejected?.length ?? 0),
          rejected: options.rejected ?? [],
        });
      }
      if (url.includes('/revoke')) {
        return json({ ok: true, status: 'revoked' });
      }
      if (url.endsWith(`/api/channels/${CHANNEL_ID}`)) {
        return json({
          ok: true,
          channel: {
            ch: CHANNEL_ID,
            certificate,
            access: 'paid',
            pricePlans: [],
            preview: null,
            currentEpoch: 1,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      return json({ ok: false, reason: `unexpected ${method} ${url}` });
    }),
  );
}

describe('channel epoch rotation', () => {
  beforeEach(() => {
    installFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('announces the epoch, then wraps it for active subscribers only', async () => {
    const result = await rotateChannelEpoch(identity, CHANNEL_ID);

    expect(result).toMatchObject({
      epoch: 2,
      subscribers: 1,
      granted: 1,
      complete: true,
      failed: [],
      rejected: [],
    });

    const order = calls.map((call) => `${call.method} ${call.url.replace(/^.*\/api/, '/api')}`);
    expect(order).toEqual([
      `GET /api/channels/${CHANNEL_ID}`,
      `POST /api/channels/${CHANNEL_ID}/epochs`,
      `GET /api/channels/${CHANNEL_ID}/subscribers`,
      `PUT /api/channels/${CHANNEL_ID}/envelopes/2`,
    ]);

    const upload = calls[3].body as { envelopes: { to: string; e: number; ct: string }[] };
    expect(upload.envelopes).toHaveLength(1);
    expect(upload.envelopes[0].to).toBe('nova_pk_active');
    expect(upload.envelopes[0].e).toBe(2);

    // The epoch key itself never travels in the clear.
    const epochKey = deriveChannelEpochKey(identity, CHANNEL_ID, 2);
    expect(JSON.stringify(upload)).not.toContain(bufferToBase64(epochKey));
  });

  it('reports a partial rotation when the server refuses an envelope', async () => {
    installFetch({ rejected: [{ to: 'nova_pk_active', reason: 'revoked' }] });

    const result = await rotateChannelEpoch(identity, CHANNEL_ID);

    expect(result.granted).toBe(0);
    expect(result.rejected).toEqual([{ to: 'nova_pk_active', reason: 'revoked' }]);
    expect(result.complete).toBe(false);
  });

  it('refuses to skip epochs', async () => {
    await expect(
      rotateChannelEpoch(identity, CHANNEL_ID, { epoch: 5 }),
    ).rejects.toThrow('Epochs must be declared one at a time');
    expect(calls).toHaveLength(1);
  });

  it('revokes before rotating so the revoked key is never re-wrapped', async () => {
    const result = await revokeChannelSubscriber(identity, CHANNEL_ID, 'nova_pk_active');

    expect(result.revoked).toBe(true);
    expect(result.rotation?.epoch).toBe(2);
    expect(calls[0].url).toContain('/revoke');
    expect(calls[0].method).toBe('POST');
    expect(calls.some((call) => call.url.includes('/envelopes/2'))).toBe(true);
  });

  it('can revoke without rotating when the caller opts out', async () => {
    const result = await revokeChannelSubscriber(identity, CHANNEL_ID, 'nova_pk_active', {
      rotate: false,
    });

    expect(result.rotation).toBeNull();
    expect(calls.map((call) => call.url)).toEqual([`/api/channels/${CHANNEL_ID}/revoke`]);
  });
});
