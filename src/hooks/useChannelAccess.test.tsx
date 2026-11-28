/// <reference types="vitest/globals" />

import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deriveIdentityFromMnemonic } from '../lib/crypto/identity';
import { CHANNEL_ACCESS_STORAGE_KEY } from '../lib/channels/paidAccess';
import { useChannelAccess } from './useChannelAccess';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const identity = deriveIdentityFromMnemonic(MNEMONIC);

vi.mock('./useSecurity', () => ({
  useSecurity: () => ({ identity: mnemonicIdentity }),
}));
const mnemonicIdentity = identity;

const CHANNEL_ID = 'chan-access-1';
const EXPIRES_AT = Date.now() + 30 * 86_400_000;

let status: 'pending_grant' | 'active' | 'revoked' = 'pending_grant';

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function storedAccess() {
  return JSON.parse(localStorage.getItem(CHANNEL_ACCESS_STORAGE_KEY) || '{}') as Record<
    string,
    { status: string; token: string; epoch: number | null }
  >;
}

describe('useChannelAccess', () => {
  beforeEach(() => {
    localStorage.clear();
    status = 'pending_grant';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/subscribe')) {
          return json({
            ok: true,
            status: 'pending_grant',
            expiresAt: EXPIRES_AT,
            token: 'CH1.payload.sig',
          });
        }
        if (url.includes('/entitlement')) {
          return json({ ok: true, status, expiresAt: EXPIRES_AT, plan: '30d', epoch: 2 });
        }
        return json({ ok: false, reason: `unexpected ${url}` });
      }),
    );
  });

  it('stores a pending entitlement token after the request', async () => {
    const { result } = renderHook(() => useChannelAccess(CHANNEL_ID));

    expect(result.current.status).toBe('none');

    await act(async () => {
      await result.current.requestAccess('30d');
    });

    await waitFor(() => {
      expect(result.current.status).toBe('pending_grant');
    });
    expect(result.current.hasAccess).toBe(false);
    expect(storedAccess()[CHANNEL_ID]).toMatchObject({
      status: 'pending_grant',
      token: 'CH1.payload.sig',
    });
  });

  it('refreshes the entitlement and flips to active', async () => {
    const { result } = renderHook(() => useChannelAccess(CHANNEL_ID));
    await act(async () => {
      await result.current.requestAccess('30d');
    });

    status = 'active';
    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('active');
    });
    expect(result.current.hasAccess).toBe(true);
    expect(result.current.epoch).toBe(2);
    expect(storedAccess()[CHANNEL_ID].status).toBe('active');
  });

  it('surfaces a revoked entitlement', async () => {
    const { result } = renderHook(() => useChannelAccess(CHANNEL_ID));
    await act(async () => {
      await result.current.requestAccess('30d');
    });

    status = 'revoked';
    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('revoked');
    });
    expect(result.current.hasAccess).toBe(false);
  });

  it('does nothing without a channel id', () => {
    const { result } = renderHook(() => useChannelAccess(undefined));

    expect(result.current.status).toBe('none');
    expect(result.current.hasAccess).toBe(false);
  });
});
