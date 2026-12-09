/// <reference types="vitest/globals" />

import { describe, it, expect, afterEach } from 'vitest';
import { P2PManager, type P2PStorage } from './p2pManager';
import { createAnonymousIdentity } from '../crypto/identity';
import {
  createSignalingBus,
  createRelayPair,
  installWebRtcStub,
  waitFor,
} from '../../test/p2pHarness';

installWebRtcStub();

describe('P2PManager end-to-end: two peers exchange a message', () => {
  const managers: P2PManager[] = [];

  afterEach(() => {
    managers.splice(0).forEach((manager) => manager.close());
  });

  it('delivers an encrypted message from alice to bob over the relay', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );

    const bobInbox: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: asMeshRelay(aliceRelay),
      onMessage: (_from, text) => bobInbox.push(text),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: (_from, text) => bobInbox.push(text),
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();

    // Exchange prekey bundles via signaling bus.
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    // Alice sends a message; it goes through the relay (WebRTC channel is not
    // connected in this harness, so the relay path is exercised).
    const ok = await aliceManager.sendMessage(bob.fingerprint, 'hello, real p2p');
    expect(ok).toBe(true);

    await waitFor(() => bobInbox.length === 1);
    expect(bobInbox[0]).toBe('hello, real p2p');
  });

  it('restores prekeys and the ratchet session after a manager restart', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const persistence = {
      prekeys: new Map<string, unknown>(),
      sessions: new Map<string, unknown>(),
    };
    const storage: P2PStorage = {
      async loadPreKeyStore<T>(owner: string) {
        return (persistence.prekeys.get(owner) as T | undefined) ?? null;
      },
      async savePreKeyStore(owner: string, value: unknown) {
        persistence.prekeys.set(owner, structuredClone(value));
      },
      async loadSession<T>(key: string) {
        return (persistence.sessions.get(key) as T | undefined) ?? null;
      },
      async saveSession(key: string, value: unknown) {
        persistence.sessions.set(key, structuredClone(value));
      },
      async loadPendingPayloads(key: string) {
        return (persistence.sessions.get(key) as any[] | undefined) ?? null;
      },
      async savePendingPayloads(key: string, payloads: any[]) {
        if (payloads.length === 0) persistence.sessions.delete(key);
        else persistence.sessions.set(key, structuredClone(payloads));
      },
    };

    let bus = createSignalingBus();
    let relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    const aliceInbox: string[] = [];
    const bobInbox: string[] = [];
    let aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
      storage,
    });
    let bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage,
      onMessage: (_from, text) => bobInbox.push(text),
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const aliceBundleBeforeRestart = await aliceManager.getPreKeyBundle();
    const bobBundleBeforeRestart = await bobManager.getPreKeyBundle();
    aliceManager.registerPeerBundle(bob.fingerprint, bobBundleBeforeRestart);
    bobManager.registerPeerBundle(alice.fingerprint, aliceBundleBeforeRestart);

    expect(await aliceManager.sendMessage(bob.fingerprint, 'before restart')).toBe(true);
    await waitFor(() => bobInbox.length === 1);
    expect(persistence.sessions.has(`p2p:${bob.fingerprint}`)).toBe(true);
    expect(persistence.sessions.has(`p2p:${alice.fingerprint}`)).toBe(true);
    expect(persistence.prekeys.has('self')).toBe(true);

    aliceManager.close();
    bobManager.close();

    bus = createSignalingBus();
    relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
      storage,
    });
    bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage,
      onMessage: (_from, text) => bobInbox.push(text),
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const aliceBundleAfterRestart = await aliceManager.getPreKeyBundle();
    const bobBundleAfterRestart = await bobManager.getPreKeyBundle();

    expect(aliceBundleAfterRestart.signedPreKey.keyId).toBe(aliceBundleBeforeRestart.signedPreKey.keyId);
    expect(bobBundleAfterRestart.signedPreKey.keyId).toBe(bobBundleBeforeRestart.signedPreKey.keyId);
    expect(aliceBundleAfterRestart.oneTimePreKey?.keyId).toBe(aliceBundleBeforeRestart.oneTimePreKey?.keyId);
    expect(bobBundleAfterRestart.oneTimePreKey?.keyId).toBe(bobBundleBeforeRestart.oneTimePreKey?.keyId);

    aliceManager.registerPeerBundle(bob.fingerprint, bobBundleAfterRestart);
    bobManager.registerPeerBundle(alice.fingerprint, aliceBundleAfterRestart);
    expect(await aliceManager.sendMessage(bob.fingerprint, 'after restart')).toBe(true);
    await waitFor(() => bobInbox.length === 2);
    expect(bobInbox).toEqual(['before restart', 'after restart']);
  });

  it('awaits transport delivery and retains the ordered queue across failures', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const send = vi.fn()
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockRejectedValueOnce(new Error('network still unavailable'));
    const errors: Error[] = [];
    const persistedPending = new Map<string, any[]>();
    const retryStorage: P2PStorage = {
      async loadPreKeyStore<T>(owner: string) { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op test session store */ },
      async loadPendingPayloads(key: string) { return persistedPending.get(key) ?? null; },
      async savePendingPayloads(key: string, payloads: any[]) {
        if (payloads.length === 0) persistedPending.delete(key);
        else persistedPending.set(key, structuredClone(payloads));
      },
    };
    const relay = {
      onDeliver: () => undefined,
      send: () => false,
      close: () => undefined,
    };
    const manager = new P2PManager({
      identity: alice,
      signaling: createSignalingBus().clientFor(alice.fingerprint),
      relay: relay as any,
      transportManager: { send } as any,
      storage: retryStorage,
      onError: (error) => errors.push(error),
    });
    managers.push(manager);

    await manager.initialize();
    const peerBundleManager = new P2PManager({
      identity: bob,
      signaling: createSignalingBus().clientFor(bob.fingerprint),
    });
    managers.push(peerBundleManager);
    manager.registerPeerBundle(bob.fingerprint, await peerBundleManager.getPreKeyBundle());

    expect(await manager.sendMessage(bob.fingerprint, 'first queued message')).toBe(false);
    expect(await manager.sendMessage(bob.fingerprint, 'second queued message')).toBe(false);

    const internals = manager as any;
    const peer = internals.peers.get(bob.fingerprint);
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(persistedPending.get(`p2p_pending:${alice.fingerprint}:${bob.fingerprint}`)).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(1);

    // A failed queue flush must retain the first payload and every later one.
    await internals.flushPending(peer);
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(2);

    // A later reconnect drains both in original order.
    await internals.flushPending(peer);
    expect(peer.pendingPayloads).toHaveLength(0);
    expect(send).toHaveBeenCalledTimes(4);

    // A new manager reloads the encrypted pending queue and can drain it after
    // connectivity returns, without rebuilding the original ratchet payloads.
    const recoveredSend = vi.fn().mockResolvedValue(undefined);
    const recoveredManager = new P2PManager({
      identity: alice,
      signaling: createSignalingBus().clientFor(alice.fingerprint),
      relay: relay as any,
      transportManager: { send: recoveredSend } as any,
      storage: retryStorage,
    });
    managers.push(recoveredManager);
    await recoveredManager.initialize();
    const recoveredPeer = (recoveredManager as any).getPeer(bob.fingerprint);
    // Re-seed persisted packets to model an app process that was terminated
    // while delivery was still unavailable.
    await retryStorage.savePendingPayloads(
      `p2p_pending:${alice.fingerprint}:${bob.fingerprint}`,
      [peer.pendingPayloads[0] ?? { recovered: true }, { recovered: true, seq: 2 }] as any,
    );
    await (recoveredManager as any).flushPending(recoveredPeer);
    expect(recoveredSend).toHaveBeenCalledTimes(2);
    expect(persistedPending.has(`p2p_pending:${alice.fingerprint}:${bob.fingerprint}`)).toBe(false);
    expect(errors.map((error) => error.message)).toEqual([
      'network unavailable',
      'network still unavailable',
    ]);
  });

  it('rejects a message to an unknown peer without a bundle', async () => {
    const alice = await createAnonymousIdentity();
    const manager = new P2PManager({ identity: alice, signaling: createSignalingBus().clientFor(alice.fingerprint) });
    managers.push(manager);

    await manager.initialize();
    await expect(manager.sendMessage('unknown_peer', 'nope')).rejects.toThrow(
      /Waiting for prekey bundle/,
    );
  });
});
