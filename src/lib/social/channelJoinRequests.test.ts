/// <reference types="vitest/globals" />

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  getPendingChannelJoinRequests,
  loadChannelJoinRequests,
  saveChannelJoinRequests,
  setChannelJoinRequestStatus,
  upsertChannelJoinRequest,
} from './channelJoinRequests';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('channel join requests', () => {
  it('starts empty', () => {
    expect(loadChannelJoinRequests('chan-1')).toEqual([]);
  });

  it('upserts a pending request', () => {
    const next = upsertChannelJoinRequest('chan-1', {
      fingerprint: 'fp-alice',
      name: 'Alice',
    });
    expect(next).toHaveLength(1);
    expect(next[0].status).toBe('pending');
    expect(loadChannelJoinRequests('chan-1')).toHaveLength(1);
  });

  it('keeps first createdAt on re-request', () => {
    upsertChannelJoinRequest('chan-1', { fingerprint: 'fp-alice', name: 'Alice' });
    const createdAt = loadChannelJoinRequests('chan-1')[0].createdAt;
    upsertChannelJoinRequest('chan-1', { fingerprint: 'fp-alice', name: 'Alice' });
    expect(loadChannelJoinRequests('chan-1')).toHaveLength(1);
    expect(loadChannelJoinRequests('chan-1')[0].createdAt).toBe(createdAt);
  });

  it('approves and declines requests independently', () => {
    upsertChannelJoinRequest('chan-1', { fingerprint: 'fp-a', name: 'A' });
    upsertChannelJoinRequest('chan-1', { fingerprint: 'fp-b', name: 'B' });

    setChannelJoinRequestStatus('chan-1', 'fp-a', 'approved');
    setChannelJoinRequestStatus('chan-1', 'fp-b', 'rejected');

    expect(getPendingChannelJoinRequests('chan-1')).toEqual([]);
    expect(
      loadChannelJoinRequests('chan-1').find((r) => r.fingerprint === 'fp-a')?.status,
    ).toBe('approved');
    expect(
      loadChannelJoinRequests('chan-1').find((r) => r.fingerprint === 'fp-b')?.status,
    ).toBe('rejected');
  });

  it('ignores unknown fingerprint on status change', () => {
    const before = loadChannelJoinRequests('chan-1');
    setChannelJoinRequestStatus('chan-1', 'fp-unknown', 'approved');
    expect(loadChannelJoinRequests('chan-1')).toEqual(before);
  });
});
