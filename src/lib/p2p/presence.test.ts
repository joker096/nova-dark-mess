/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ed25519 } from '@noble/curves/ed25519.js';
import type { UserIdentity } from '../crypto/identity';
import {
  heartbeatPresence,
  presenceIdFor,
  resolvePresenceIds,
} from './presence';

// A real Ed25519 identity: the relay verifies the heartbeat signature against
// the key registered for the presence id.
const signingSecret = ed25519.utils.randomSecretKey();
const identity = {
  version: 2,
  fingerprint: 'nova_pk_test',
  publicKey: '',
  signingPublicKey: Buffer.from(ed25519.getPublicKey(signingSecret)).toString('base64'),
  privateKeyRaw: Buffer.concat([Buffer.alloc(32), Buffer.from(signingSecret)]).toString('base64'),
  mnemonic: '',
  createdAt: '2026-01-01T00:00:00.000Z',
} as UserIdentity;

function fetchRecorder() {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const impl = vi.fn(async (url: URL | RequestInfo, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  });
  return { impl, calls };
}

beforeEach(() => {
  localStorage.clear();
});

describe('presence privacy', () => {
  it('hashes fingerprints into opaque presence ids deterministically', async () => {
    const a = await presenceIdFor('ABCD-1234', true);
    const b = await presenceIdFor('ABCD-1234', true);
    expect(a).toBe(b);
    expect(a).toMatch(/^ph1\.[0-9a-f]{32}$/);
    expect(a).not.toContain('ABCD');
  });

  it('passes the fingerprint through when hashing is off', async () => {
    await expect(presenceIdFor('ABCD-1234', false)).resolves.toBe('ABCD-1234');
  });

  it('registers the signing key once, then sends a signed hashed heartbeat', async () => {
    const { impl, calls } = fetchRecorder();
    expect(await heartbeatPresence('ABCD-1234', impl, { hash: true, ttl: 'long', identity })).toBe(true);
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toMatch(/\/api\/presence\/register$/);
    expect(JSON.parse(String(calls[0].init?.body)).publicKey).toBe(identity.signingPublicKey);

    const body = JSON.parse(String(calls[1].init?.body));
    expect(body.fingerprint).toMatch(/^ph1\.[0-9a-f]{32}$/);
    expect(body.ttlMs).toBe(300_000);
    expect(body.signature).toEqual(expect.any(String));

    // The signature covers the announced id, so a relay can verify it.
    const signature = Uint8Array.from(Buffer.from(body.signature, 'base64'));
    expect(
      ed25519.verify(signature, new TextEncoder().encode(body.fingerprint), ed25519.getPublicKey(signingSecret)),
    ).toBe(true);
  });

  it('sends the raw fingerprint when hashing is disabled', async () => {
    const { impl, calls } = fetchRecorder();
    await heartbeatPresence('RAW-9876', impl, { hash: false, identity });
    const body = JSON.parse(String(calls[calls.length - 1].init?.body));
    expect(body.fingerprint).toBe('RAW-9876');
  });

  it('sends nothing unsigned when no identity is available', async () => {
    const { impl, calls } = fetchRecorder();
    expect(await heartbeatPresence('ABCD-1234', impl, { hash: true })).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it('resolves hashed ids back to locally known fingerprints', async () => {
    const ids = [
      await presenceIdFor('peer-A', true),
      await presenceIdFor('stranger', true),
      'raw-peer',
    ];
    const peers = await resolvePresenceIds(ids, ['peer-A', 'raw-peer'], true);
    expect(peers.sort()).toEqual(['peer-A', 'raw-peer'].sort());
  });

  it('keeps unknown hashed ids opaque (never leaks a guess)', async () => {
    const ids = [await presenceIdFor('stranger', true)];
    const peers = await resolvePresenceIds(ids, ['peer-A'], true);
    expect(peers).toEqual([]);
  });

  it('resolves raw fingerprints when hashing is off', async () => {
    const peers = await resolvePresenceIds(['peer-A', 'ghost'], ['peer-A'], false);
    expect(peers).toEqual(['peer-A']);
  });
});
