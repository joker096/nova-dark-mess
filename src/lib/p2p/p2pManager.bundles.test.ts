/// <reference types="vitest/globals" />

import { describe, it, expect, afterEach } from 'vitest';
import { P2PManager } from './p2pManager';
import { createAnonymousIdentity, type PreKeyBundle } from '../crypto/identity';
import {
  createRelayPair,
  createSignalingBus,
  createSilentSignaling,
  installWebRtcStub,
  waitFor,
} from '../../test/p2pHarness';

installWebRtcStub();

function lastResetPayloadFrom(sent: unknown[]) {
  return [...sent]
    .reverse()
    .find((payload) => Boolean((payload as { x3dh?: unknown }).x3dh)) as
    | { x3dh?: { generation?: number; signedPreKeyId: number } }
    | undefined;
}

describe('P2PManager prekey bundle freshness', () => {
  const managers: P2PManager[] = [];

  afterEach(() => {
    managers.splice(0).forEach((manager) => manager.close());
  });

  it('refreshes the peer bundle before re-keying, so a rotated signed prekey is used', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );

    const bobInbox: string[] = [];
    const bobErrors: Error[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: asMeshRelay(aliceRelay),
      bundleMaxAgeMs: 0,
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: (_from, text) => { bobInbox.push(text); },
      onError: (error) => bobErrors.push(error),
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const initialBundle = await bobManager.getPreKeyBundle();
    aliceManager.registerPeerBundle(bob.fingerprint, initialBundle);
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    await aliceManager.sendMessage(bob.fingerprint, 'before rotation');
    await waitFor(() => bobInbox.length === 1, 5000);

    const rotated = await bobManager.rotateSignedPreKey();
    expect(rotated.signedPreKey.keyId).not.toBe(initialBundle.signedPreKey.keyId);

    expect(await aliceManager.rekeySession(bob.fingerprint)).toBe(true);
    expect(bus.sent.some((message) => message.type === 'prekey_request')).toBe(true);

    await aliceManager.sendMessage(bob.fingerprint, 'after rotation');
    await waitFor(() => bobInbox.length === 2 || bobErrors.length > 0);
    expect(bobErrors.map((error) => error.message)).toEqual([]);
    expect(bobInbox[1]).toBe('after rotation');
    expect(lastResetPayloadFrom(aliceRelay.sent)?.x3dh?.signedPreKeyId).toBe(
      rotated.signedPreKey.keyId,
    );
  });

  it('still wins when no refresh is possible by keeping the previous signed prekey', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );

    const bobInbox: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: createSilentSignaling(),
      relay: asMeshRelay(aliceRelay),
      // Never treat the cached bundle as stale: the reset will use the old SPK.
      bundleMaxAgeMs: Number.POSITIVE_INFINITY,
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: createSilentSignaling(),
      relay: asMeshRelay(bobRelay),
      onMessage: (_from, text) => { bobInbox.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const cachedBundle = await bobManager.getPreKeyBundle();
    aliceManager.registerPeerBundle(bob.fingerprint, cachedBundle);
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    await aliceManager.sendMessage(bob.fingerprint, 'before rotation');
    await waitFor(() => bobInbox.length === 1);

    await bobManager.rotateSignedPreKey();

    expect(await aliceManager.rekeySession(bob.fingerprint)).toBe(true);

    await aliceManager.sendMessage(bob.fingerprint, 'stale bundle reset');
    await waitFor(() => bobInbox.length === 2);
    expect(bobInbox[1]).toBe('stale bundle reset');
    expect(lastResetPayloadFrom(aliceRelay.sent)?.x3dh?.signedPreKeyId).toBe(
      cachedBundle.signedPreKey.keyId,
    );
  });

  it('reports every accepted bundle so the key journal sees a bot key rotation', async () => {
    const alice = await createAnonymousIdentity();
    const bot = await createAnonymousIdentity();
    const observed: Array<{ fingerprint: string; signedPreKeyId: number }> = [];

    const aliceManager = new P2PManager({
      identity: alice,
      signaling: createSilentSignaling(),
      onPeerBundle: (fingerprint, bundle) =>
        observed.push({ fingerprint, signedPreKeyId: bundle.signedPreKey.keyId }),
    });
    const botManager = new P2PManager({
      identity: bot,
      signaling: createSilentSignaling(),
    });
    managers.push(aliceManager, botManager);

    const initial = await botManager.getPreKeyBundle();
    expect(aliceManager.registerPeerBundle(bot.fingerprint, initial)).toBe(true);
    expect(observed).toEqual([{ fingerprint: bot.fingerprint, signedPreKeyId: initial.signedPreKey.keyId }]);

    const rotated = await botManager.rotateSignedPreKey();
    expect(aliceManager.registerPeerBundle(bot.fingerprint, rotated)).toBe(true);
    expect(observed).toHaveLength(2);
    expect(observed[1].signedPreKeyId).toBe(rotated.signedPreKey.keyId);
    expect(observed[1].signedPreKeyId).not.toBe(observed[0].signedPreKeyId);
  });

  it('rejects a valid signed bundle registered under a different fingerprint', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const errors: Error[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: createSilentSignaling(),
      onError: (error) => errors.push(error),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: createSilentSignaling(),
    });
    managers.push(aliceManager, bobManager);

    const bobBundle = await bobManager.getPreKeyBundle();

    expect(aliceManager.registerPeerBundle(alice.fingerprint, bobBundle)).toBe(false);
    expect(aliceManager.getPeerBundle(alice.fingerprint)).toBeNull();
    expect(aliceManager.registerPeerBundle(
      alice.fingerprint,
      null as unknown as PreKeyBundle,
    )).toBe(false);
    expect(aliceManager.getPeerBundle(alice.fingerprint)).toBeNull();
    expect(errors.map((error) => error.message)).toEqual([
      'Peer prekey bundle fingerprint mismatch',
      'Peer prekey bundle fingerprint mismatch',
    ]);
  });

  it('never rejects a bundle because the observer threw', async () => {
    const alice = await createAnonymousIdentity();
    const bot = await createAnonymousIdentity();
    const errors: Error[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: createSilentSignaling(),
      onPeerBundle: () => {
        throw new Error('journal unavailable');
      },
      onError: (error) => errors.push(error),
    });
    const botManager = new P2PManager({ identity: bot, signaling: createSilentSignaling() });
    managers.push(aliceManager, botManager);

    expect(aliceManager.registerPeerBundle(bot.fingerprint, await botManager.getPreKeyBundle())).toBe(true);
    expect(errors.map((error) => error.message)).toEqual(['journal unavailable']);
  });
});
