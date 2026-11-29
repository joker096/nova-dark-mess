/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHANNEL_ACCESS_STORAGE_KEY,
  clearChannelAccess,
  getChannelAccess,
  hasChannelAccess,
  onChannelAccessChange,
  resolveChannelAccessStatus,
  setChannelAccess,
} from './paidAccess';

const NOW = new Date(2026, 10, 28, 12, 0, 0).getTime();

function seedAccess(overrides: Record<string, unknown> = {}) {
  setChannelAccess({
    channelId: 'chan-1',
    status: 'active',
    expiresAt: NOW + 86_400_000,
    epoch: 1,
    token: 'CH1.payload.sig',
    plan: '30d',
    ...overrides,
  } as Parameters<typeof setChannelAccess>[0]);
}

describe('paid channel access store', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists an entitlement and reports active access', () => {
    seedAccess();

    expect(JSON.parse(localStorage.getItem(CHANNEL_ACCESS_STORAGE_KEY) || '{}')['chan-1']).toMatchObject({
      status: 'active',
      epoch: 1,
    });
    expect(getChannelAccess('chan-1', NOW)?.status).toBe('active');
    expect(hasChannelAccess('chan-1', NOW)).toBe(true);
  });

  it('downgrades to expired locally once the period ends', () => {
    seedAccess();
    const after = NOW + 2 * 86_400_000;

    expect(getChannelAccess('chan-1', after)?.status).toBe('expired');
    expect(hasChannelAccess('chan-1', after)).toBe(false);
  });

  it('keeps revocation ahead of expiry', () => {
    seedAccess({ status: 'revoked', expiresAt: NOW + 86_400_000 });

    expect(resolveChannelAccessStatus({
      channelId: 'chan-1',
      status: 'revoked',
      expiresAt: NOW + 86_400_000,
      epoch: 1,
      token: 'CH1.payload.sig',
      updatedAt: NOW,
    }, NOW)).toBe('revoked');
  });

  it('clears an access record and notifies listeners', () => {
    seedAccess();
    const listener = vi.fn();
    const unsubscribe = onChannelAccessChange(listener);

    clearChannelAccess('chan-1');

    expect(listener).toHaveBeenCalledWith('chan-1');
    expect(getChannelAccess('chan-1', NOW)).toBeNull();
    unsubscribe();
  });
});
