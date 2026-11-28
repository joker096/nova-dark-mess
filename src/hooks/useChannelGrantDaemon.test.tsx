/// <reference types="vitest/globals" />

import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { x25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64 } from '../lib/crypto/aes';
import { deriveIdentityFromMnemonic } from '../lib/crypto/identity';
import { createChannelCertificate } from '../lib/channels/channelSigning';
import { useChannelGrantDaemon } from './useChannelGrantDaemon';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const identity = deriveIdentityFromMnemonic(MNEMONIC);

vi.mock('./useSecurity', () => ({
  useSecurity: () => ({ identity: mnemonicIdentity }),
}));
const mnemonicIdentity = identity;

const CHANNEL_ID = 'chan-daemon-1';
const certificate = createChannelCertificate(identity, CHANNEL_ID);
const NOW = Date.now();

let uploads: number[] = [];

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  uploads = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = (init.method || 'GET').toUpperCase();
      if (url.includes('/pending')) {
        return json({
          ok: true,
          currentEpoch: 2,
          pending: [
            {
              fp: 'nova_pk_pending',
              x25519Pub: bufferToBase64(x25519.getPublicKey(x25519.utils.randomSecretKey())),
              expiresAt: NOW + 86_400_000,
            },
          ],
        });
      }
      if (url.includes('/subscribers')) {
        return json({ ok: true, currentEpoch: 2, subscribers: [] });
      }
      if (url.includes('/envelopes/')) {
        const body = init.body ? (JSON.parse(String(init.body)) as { envelopes: unknown[] }) : { envelopes: [] };
        uploads.push(body.envelopes.length);
        return json({ ok: true, stored: body.envelopes.length, rejected: [] });
      }
      if (url.endsWith(`/api/channels/${CHANNEL_ID}`)) {
        return json({
          ok: true,
          channel: {
            ch: CHANNEL_ID,
            certificate,
            access: 'paid',
            pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
            preview: null,
            currentEpoch: 2,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      return json({ ok: false, reason: `unexpected ${method} ${url}` });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useChannelGrantDaemon', () => {
  it('runs a grant pass after the initial delay and reports the result', async () => {
    const { result } = renderHook(() =>
      useChannelGrantDaemon([CHANNEL_ID], { firstDelayMs: 5 }),
    );

    expect(result.current.lastRunAt).toBeNull();

    await waitFor(() => {
      expect(uploads).toEqual([1]);
    });

    await waitFor(() => {
      expect(result.current).toMatchObject({
        running: false,
        lastGranted: 1,
        lastError: null,
      });
    });
    expect(result.current.lastRunAt).not.toBeNull();
  });

  it('keeps polling on the interval', async () => {
    renderHook(() =>
      useChannelGrantDaemon([CHANNEL_ID], { firstDelayMs: 5, intervalMs: 20 }),
    );

    await waitFor(() => {
      expect(uploads).toHaveLength(1);
    });
    await waitFor(
      () => {
        expect(uploads.length).toBeGreaterThanOrEqual(2);
      },
      { timeout: 3000 },
    );
  });

  it('does not start without channels', () => {
    renderHook(() => useChannelGrantDaemon([], { firstDelayMs: 5 }));

    expect(uploads).toEqual([]);
  });
});
