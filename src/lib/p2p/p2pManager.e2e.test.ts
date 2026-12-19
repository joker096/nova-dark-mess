/// <reference types="vitest/globals" />

import { describe, it, expect, afterEach, vi } from 'vitest';
import { P2PManager, type P2PStorage } from './p2pManager';
import type { RatchetMessagePayload } from '../crypto/ratchet';
import { createAnonymousIdentity } from '../crypto/identity';
import { withChatLifecycleLock } from '../storage/chatLifecycleLock';
import {
  createSignalingBus,
  createRelayPair,
  createSilentSignaling,
  installWebRtcStub,
  waitFor,
} from '../../test/p2pHarness';

installWebRtcStub();

describe('P2PManager end-to-end: two peers exchange a message', () => {
  it('serializes ratchet mutations from separate manager instances with Web Locks', async () => {
    const identity = await createAnonymousIdentity();
    const remote = await createAnonymousIdentity();
    const managersForIdentity = [
      new P2PManager({ identity, signaling: createSilentSignaling() }),
      new P2PManager({ identity, signaling: createSilentSignaling() }),
    ];
    managers.push(...managersForIdentity);
    await Promise.all(managersForIdentity.map((manager) => manager.initialize()));
    const peers = managersForIdentity.map((manager) => (manager as any).getPeer(remote.fingerprint));

    const queues = new Map<string, Promise<void>>();
    vi.stubGlobal('navigator', {
      locks: {
        async request<T>(name: string, callback: () => Promise<T>): Promise<T> {
          const previous = queues.get(name) ?? Promise.resolve();
          let release!: () => void;
          const gate = new Promise<void>((resolve) => { release = resolve; });
          const tail = previous.then(() => gate);
          queues.set(name, tail);
          await previous;
          try {
            return await callback();
          } finally {
            release();
            if (queues.get(name) === tail) queues.delete(name);
          }
        },
      },
    });

    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });
    let firstEntered = false;
    let secondEntered = false;
    const first = (managersForIdentity[0] as any).withRatchetLock(peers[0], async () => {
      firstEntered = true;
      await firstGate;
    });
    await waitFor(() => firstEntered);
    const second = (managersForIdentity[1] as any).withRatchetLock(peers[1], async () => {
      secondEntered = true;
    });
    await Promise.resolve();
    await Promise.resolve();

    expect(secondEntered).toBe(false);
    releaseFirst();
    await Promise.all([first, second]);
    expect(secondEntered).toBe(true);
  });

  it('does not dispatch a queued ciphertext after another tab commits contact deletion', async () => {
    const identity = await createAnonymousIdentity();
    const remote = await createAnonymousIdentity();
    const send = vi.fn().mockResolvedValue(undefined);
    let active = true;
    let commitStarted!: () => void;
    const commitEntered = new Promise<void>((resolve) => { commitStarted = resolve; });
    let releaseCommit!: () => void;
    const commitGate = new Promise<void>((resolve) => { releaseCommit = resolve; });
    const queues = new Map<string, Promise<void>>();

    vi.stubGlobal('navigator', {
      locks: {
        async request<T>(name: string, callback: () => Promise<T>): Promise<T> {
          const previous = queues.get(name) ?? Promise.resolve();
          let release!: () => void;
          const gate = new Promise<void>((resolve) => { release = resolve; });
          const tail = previous.then(() => gate);
          queues.set(name, tail);
          await previous;
          try {
            return await callback();
          } finally {
            release();
            if (queues.get(name) === tail) queues.delete(name);
          }
        },
      },
    });

    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* outbound session bootstrap */ },
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* atomic outbox method below is used */ },
      async saveSessionAndPendingPayloads() {
        commitStarted();
        await commitGate;
      },
      async isPeerContactActive() { return active; },
    };
    const manager = new P2PManager({
      identity,
      signaling: createSilentSignaling(),
      storage,
      transportManager: { send } as any,
    });
    const peerManager = new P2PManager({
      identity: remote,
      signaling: createSilentSignaling(),
    });
    managers.push(manager, peerManager);
    await Promise.all([manager.initialize(), peerManager.initialize()]);
    manager.registerPeerBundle(remote.fingerprint, await peerManager.getPreKeyBundle());

    const sending = manager.sendMessage(remote.fingerprint, 'must not escape after deletion');
    await commitEntered;

    // Deletion queues behind the in-flight ratchet/outbox transaction while
    // holding the same cross-tab lifecycle lock used by the sender.
    let deletionCommitted = false;
    const deleting = withChatLifecycleLock(remote.fingerprint, async () => {
      active = false;
      deletionCommitted = true;
    });
    releaseCommit();
    await deleting;
    expect(deletionCommitted).toBe(true);

    await expect(sending).rejects.toThrow(/contact has been removed/i);
    expect(send).not.toHaveBeenCalled();
    expect((manager as any).peers.get(remote.fingerprint).pendingPayloads).toHaveLength(1);
  });

  it('refreshes cached ratchet state and outbox after acquiring the cross-tab lock', async () => {
    const identity = await createAnonymousIdentity();
    const remote = await createAnonymousIdentity();
    const freshSession = { marker: 'fresh-session' };
    const freshPayload: RatchetMessagePayload = {
      version: 2,
      senderFingerprint: identity.fingerprint,
      recipientFingerprint: remote.fingerprint,
      ephemeralPublicKey: 'ephemeral',
      sequenceNumber: 7,
      previousChainLength: 0,
      encryptedContent: { ciphertext: 'ciphertext', iv: 'initialization-vector' },
      timestamp: 1,
    };
    const storage = {
      async loadPreKeyStore<T>() { return null as T | null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession() { return freshSession; },
      async saveSession() { /* no-op test session store */ },
      async loadPendingPayloads() { return [freshPayload]; },
      async savePendingPayloads() { /* no-op test outbox store */ },
    };
    const manager = new P2PManager({
      identity,
      signaling: createSilentSignaling(),
      storage: storage as any,
    });
    managers.push(manager);
    await manager.initialize();
    const peer = (manager as any).getPeer(remote.fingerprint);
    peer.session = { marker: 'stale-session' };
    peer.pendingPayloads = [];
    peer.pendingPayloadsLoaded = true;

    const lockQueues = new Map<string, Promise<void>>();
    vi.stubGlobal('navigator', {
      locks: {
        async request<T>(name: string, callback: () => Promise<T>): Promise<T> {
          const previous = lockQueues.get(name) ?? Promise.resolve();
          let release!: () => void;
          const gate = new Promise<void>((resolve) => { release = resolve; });
          const tail = previous.then(() => gate);
          lockQueues.set(name, tail);
          await previous;
          try { return await callback(); }
          finally {
            release();
            if (lockQueues.get(name) === tail) lockQueues.delete(name);
          }
        },
      },
    });

    await (manager as any).withRatchetLock(peer, async () => {
      expect(peer.session).toMatchObject(freshSession);
      expect(peer.pendingPayloads).toEqual([freshPayload]);
    });
  });

  it('forgets a removed peer and blocks messaging until the contact is explicitly re-added', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const bundle = await bobManager.getPreKeyBundle();
    expect(aliceManager.registerPeerBundle(bob.fingerprint, bundle)).toBe(true);

    await aliceManager.removePeer(bob.fingerprint);

    expect(aliceManager.listPeers()).not.toContain(bob.fingerprint);
    expect(aliceManager.registerPeerBundle(bob.fingerprint, bundle)).toBe(false);
    await expect(aliceManager.sendMessage(bob.fingerprint, 'must not send')).rejects.toThrow(/removed/i);

    aliceManager.allowPeer(bob.fingerprint);
    expect(aliceManager.registerPeerBundle(bob.fingerprint, bundle)).toBe(true);
  });


  const managers: P2PManager[] = [];

  afterEach(() => {
    managers.splice(0).forEach((manager) => manager.close());
    vi.unstubAllGlobals();
  });


  it('does not dispatch a message when the manager closes during the durable outbox commit', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    let releaseCommit!: () => void;
    let commitEntered!: () => void;
    const commitGate = new Promise<void>((resolve) => { releaseCommit = resolve; });
    const commitStarted = new Promise<void>((resolve) => { commitEntered = resolve; });
    const transportSend = vi.fn().mockResolvedValue(undefined);
    const relaySend = vi.fn(() => false);
    const relay = { onDeliver: () => undefined, send: relaySend, close: vi.fn() };

    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op fallback session store */ },
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* atomic commit below is used */ },
      async saveSessionAndPendingPayloads() {
        commitEntered();
        await commitGate;
      },
    };

    const manager = new P2PManager({
      identity: alice,
      signaling: createSilentSignaling(),
      relay: relay as any,
      transportManager: { send: transportSend } as any,
      storage,
    });
    const peerManager = new P2PManager({ identity: bob, signaling: createSilentSignaling() });
    managers.push(manager, peerManager);

    await manager.initialize();
    await peerManager.initialize();
    manager.registerPeerBundle(bob.fingerprint, await peerManager.getPreKeyBundle());

    const pendingSend = manager.sendMessage(bob.fingerprint, 'must stay queued after shutdown');
    await commitStarted;
    manager.close();
    releaseCommit();

    await expect(pendingSend).resolves.toBe(false);
    expect(relaySend).not.toHaveBeenCalled();
    expect(transportSend).not.toHaveBeenCalled();
    await expect(manager.sendMessage(bob.fingerprint, 'after shutdown')).rejects.toThrow(/closed/i);
    expect(manager.registerPeerBundle(bob.fingerprint, await peerManager.getPreKeyBundle())).toBe(false);
  });

  it('allows encrypted delivery to an installed bot in a group without creating a direct contact', async () => {
    installWebRtcStub();
    const alice = await createAnonymousIdentity();
    const bot = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const relays = createRelayPair(alice.fingerprint, bot.fingerprint);
    const activeBotGroupPeers = new Set([bot.fingerprint]);
    const inbox: string[] = [];
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op group-bot key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op group-bot session store */ },
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* atomic outbox is used */ },
      async isPeerContactActive() { return false; },
    };
    const sender = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
      storage,
      isPeerBotGroupMember: (fingerprint) => activeBotGroupPeers.has(fingerprint),
    });
    const gateway = new P2PManager({
      identity: bot,
      signaling: bus.clientFor(bot.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      onMessage: (_from, text) => { inbox.push(text); },
    });
    managers.push(sender, gateway);
    await Promise.all([sender.initialize(), gateway.initialize()]);
    sender.registerPeerBundle(bot.fingerprint, await gateway.getPreKeyBundle());
    gateway.registerPeerBundle(alice.fingerprint, await sender.getPreKeyBundle());

    await sender.sendMessage(bot.fingerprint, 'encrypted group frame', {
      requireDeliveryAck: false,
      resolveWhenQueued: true,
    });
    await waitFor(() => inbox.includes('encrypted group frame'));
    expect(inbox).toContain('encrypted group frame');

    activeBotGroupPeers.delete(bot.fingerprint);
    await sender.removeGroupPeer(bot.fingerprint);
    await expect(sender.sendMessage(bot.fingerprint, 'after group removal'))
      .rejects.toThrow(/contact has been removed/i);

    activeBotGroupPeers.add(bot.fingerprint);
    sender.allowPeer(bot.fingerprint);
    // Removing a group peer also clears its cached prekey bundle; re-advertise
    // a fresh bundle before the peer is allowed to receive another session.
    sender.registerPeerBundle(bot.fingerprint, await gateway.getPreKeyBundle());
    await sender.sendMessage(bot.fingerprint, 'after group re-add', {
      requireDeliveryAck: false,
      resolveWhenQueued: true,
    });
    await waitFor(() => inbox.includes('after group re-add'));
    expect(inbox).toContain('after group re-add');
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
      onMessage: (_from, text) => { bobInbox.push(text); },
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: (_from, text) => { bobInbox.push(text); },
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
    expect(ok).toBe(false); // Transport acceptance is not recipient delivery.

    await waitFor(() => bobInbox.length === 1);
    await waitFor(() => (aliceManager as any).peers.get(bob.fingerprint).pendingPayloads.length === 0);
    expect(bobInbox[0]).toBe('hello, real p2p');
  });


  it('does not run receipt/file side effects when the inbound ratchet commit fails', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    let failCommit = false;
    let failedCommits = 0;
    const afterCommit = vi.fn();
    const onError = vi.fn();
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* atomic method below is used */ },
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* atomic method below is used */ },
      async saveSessionAndPendingPayloads() {
        if (failCommit) {
          failedCommits += 1;
          throw new Error('IndexedDB transaction aborted');
        }
      },
    };
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage,
      onError,
      onMessage: () => ({ afterCommit }),
    });
    managers.push(aliceManager, bobManager);
    await Promise.all([aliceManager.initialize(), bobManager.initialize()]);
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    failCommit = true;
    await aliceManager.sendMessage(bob.fingerprint, JSON.stringify({
      type: 'typing',
      chatId: alice.fingerprint,
      senderFingerprint: alice.fingerprint,
      recipientFingerprint: bob.fingerprint,
      timestamp: Date.now(),
    }), { requireDeliveryAck: false });

    await waitFor(() => failedCommits === 1);
    expect(afterCommit).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'IndexedDB transaction aborted' }),
      alice.fingerprint,
    );
    expect((bobManager as any).peers.get(alice.fingerprint).session).toBeNull();
  });

  it('atomically commits inbound ratchet state and one-time-prekey consumption for control payloads', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    const inbox: string[] = [];
    const atomicCommits: Array<{
      sessionKey: string;
      pendingKey: string;
      session: any;
      payloads: RatchetMessagePayload[];
      preKeyStore?: any;
    }> = [];
    const saveSession = vi.fn(async () => undefined);
    const savePreKeyStore = vi.fn(async () => undefined);
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      savePreKeyStore,
      async loadSession<T>() { return null; },
      saveSession,
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* atomic method below is used */ },
      async saveSessionAndPendingPayloads(sessionKey, session, pendingKey, payloads, preKeyStore) {
        atomicCommits.push({
          sessionKey,
          pendingKey,
          session,
          payloads: structuredClone(payloads),
          preKeyStore: preKeyStore === undefined ? undefined : structuredClone(preKeyStore),
        });
      },
    };
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage,
      // Service/control payloads do not create a chat row, so the callback
      // intentionally leaves persistence to P2PManager.
      onMessage: (_from, text) => { inbox.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const bobBundle = await bobManager.getPreKeyBundle();
    const consumedPreKeyId = bobBundle.oneTimePreKey?.keyId;
    expect(consumedPreKeyId).toBeDefined();
    aliceManager.registerPeerBundle(bob.fingerprint, bobBundle);
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    // Ignore initial key/bootstrap writes; only writes after the inbound
    // control packet are relevant to this atomicity regression.
    saveSession.mockClear();
    savePreKeyStore.mockClear();

    const controlPayload = JSON.stringify({
      type: 'typing',
      chatId: 'direct-control-test',
      senderFingerprint: alice.fingerprint,
      recipientFingerprint: bob.fingerprint,
      timestamp: Date.now(),
    });
    await aliceManager.sendMessage(bob.fingerprint, controlPayload, { requireDeliveryAck: false });
    await waitFor(() => inbox.length === 1);
    await waitFor(() => atomicCommits.some((entry) => entry.preKeyStore !== undefined));

    const inboundCommit = atomicCommits.find((entry) => entry.preKeyStore !== undefined);
    expect(inboundCommit).toBeDefined();
    expect(inboundCommit!.sessionKey).toBe(`p2p:${alice.fingerprint}`);
    expect(inboundCommit!.pendingKey).toBe(`p2p_pending:${bob.fingerprint}:${alice.fingerprint}`);
    expect(inboundCommit!.session._p2pReceivedPacketIds).toHaveLength(1);
    expect(inboundCommit!.preKeyStore.oneTimePreKeys.some(
      (key: { keyId: number }) => key.keyId === consumedPreKeyId,
    )).toBe(false);
    expect(saveSession).not.toHaveBeenCalled();
    expect(savePreKeyStore).not.toHaveBeenCalled();
  });

  it('continues the durable outbox after ACKing the head item', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );
    const realSend = aliceRelay.send.bind(aliceRelay);
    let online = false;
    aliceRelay.send = (destination, payload) => online ? realSend(destination, payload) : false;

    const received: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: asMeshRelay(aliceRelay),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: (_from, text) => { received.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    expect(await aliceManager.sendMessage(bob.fingerprint, 'first queued')).toBe(false);
    expect(await aliceManager.sendMessage(bob.fingerprint, 'second queued')).toBe(false);
    const alicePeer = (aliceManager as any).peers.get(bob.fingerprint);
    expect(alicePeer.pendingPayloads).toHaveLength(2);

    online = true;
    await aliceManager.resumePendingDeliveries();
    await waitFor(() => received.length === 2);
    await waitFor(() => alicePeer.pendingPayloads.length === 0);
    expect(received).toEqual(['first queued', 'second queued']);
  });

  it('re-ACKs a duplicate packet without decrypting or publishing it twice', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );
    const received: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: asMeshRelay(aliceRelay),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: (_from, text) => { received.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    expect(await aliceManager.sendMessage(bob.fingerprint, 'deliver once')).toBe(false);
    await waitFor(() => received.length === 1);
    await waitFor(() => (aliceManager as any).peers.get(bob.fingerprint).pendingPayloads.length === 0);

    const originalPacket = aliceRelay.sent.find((value) =>
      typeof value === 'object' && value !== null
      && (value as RatchetMessagePayload).recipientFingerprint === bob.fingerprint
      && (value as RatchetMessagePayload).deliveryAckFor === undefined
    ) as RatchetMessagePayload | undefined;
    expect(originalPacket).toBeDefined();

    await (bobManager as any).handleIncomingPayload(alice.fingerprint, originalPacket!);
    await waitFor(() => (aliceManager as any).peers.get(bob.fingerprint).pendingPayloads.length === 0);
    expect(received).toEqual(['deliver once']);
  });

  it('recovers a lost delivery ACK from the durable receiver outbox after restart', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    const createPersistence = () => ({
      prekeys: new Map<string, unknown>(),
      sessions: new Map<string, unknown>(),
      pending: new Map<string, RatchetMessagePayload[]>(),
    });
    const alicePersistence = createPersistence();
    const bobPersistence = createPersistence();
    const createStorage = (persistence: ReturnType<typeof createPersistence>): P2PStorage => ({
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
        return persistence.pending.get(key) ?? null;
      },
      async savePendingPayloads(key: string, payloads: RatchetMessagePayload[]) {
        if (payloads.length === 0) persistence.pending.delete(key);
        else persistence.pending.set(key, structuredClone(payloads));
      },
      async saveSessionAndPendingPayloads(sessionKey, session, pendingKey, payloads, preKeyStore) {
        persistence.sessions.set(sessionKey, structuredClone(session));
        if (payloads.length === 0) persistence.pending.delete(pendingKey);
        else persistence.pending.set(pendingKey, structuredClone(payloads));
        if (preKeyStore !== undefined) persistence.prekeys.set('self', structuredClone(preKeyStore));
      },
    });
    const aliceStorage = createStorage(alicePersistence);
    const bobStorage = createStorage(bobPersistence);
    const bobInbox: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
      storage: aliceStorage,
    });
    let bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage: bobStorage,
      onMessage: (_from, text) => { bobInbox.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    // The first ACK is lost on the wire. The receiver must keep it in its
    // durable outbox rather than considering transport failure a delivery.
    relays.bobRelay.send = () => false;
    expect(await aliceManager.sendMessage(bob.fingerprint, 'commit before ACK')).toBe(false);
    await waitFor(() => bobInbox.length === 1);
    await waitFor(() => bobPersistence.pending.size > 0);
    const originalPacket = relays.aliceRelay.sent.find((value) =>
      typeof value === 'object' && value !== null
      && (value as RatchetMessagePayload).recipientFingerprint === bob.fingerprint
      && (value as RatchetMessagePayload).deliveryAckFor === undefined
    ) as RatchetMessagePayload | undefined;
    expect(originalPacket).toBeDefined();
    expect(bobInbox).toEqual(['commit before ACK']);

    bobManager.close();
    const recoveredAcks: RatchetMessagePayload[] = [];
    const recoveredBus = createSignalingBus();
    bobManager = new P2PManager({
      identity: bob,
      signaling: recoveredBus.clientFor(bob.fingerprint),
      storage: bobStorage,
      transportManager: {
        async send(data: Uint8Array) {
          recoveredAcks.push(JSON.parse(new TextDecoder().decode(data)) as RatchetMessagePayload);
        },
      } as any,
      onMessage: (_from, text) => { bobInbox.push(text); },
    });
    managers.push(bobManager);
    await bobManager.initialize();
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    // The sender retries the original ciphertext after the receiver restart.
    // The durable packet-id journal must suppress a second publication while
    // the receiver still emits an authenticated delivery ACK.
    await (bobManager as any).handleIncomingPayload(alice.fingerprint, originalPacket!);
    await bobManager.resumePendingDeliveries([alice.fingerprint]);

    expect(recoveredAcks.length).toBeGreaterThanOrEqual(1);
    const originalPacketId = `${originalPacket!.senderFingerprint}|${originalPacket!.recipientFingerprint}|${originalPacket!.ephemeralPublicKey}|${originalPacket!.sequenceNumber}`;
    expect(recoveredAcks.every((ack) => ack.deliveryAckFor === originalPacketId)).toBe(true);
    expect(bobInbox).toEqual(['commit before ACK']);

    await (aliceManager as any).handleIncomingPayload(bob.fingerprint, recoveredAcks[0]);
    await waitFor(() => (aliceManager as any).peers.get(bob.fingerprint).pendingPayloads.length === 0);
    expect(bobInbox).toEqual(['commit before ACK']);
  });

  it('serializes inbound messages while a previous message is being committed', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );

    let releaseFirst!: () => void;
    let firstEntered!: () => void;
    const firstCommit = new Promise<void>((resolve) => { releaseFirst = resolve; });
    const firstStarted = new Promise<void>((resolve) => { firstEntered = resolve; });
    const received: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: asMeshRelay(aliceRelay),
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: async (_from, text) => {
        if (text === 'first') {
          firstEntered();
          await firstCommit;
        }
        received.push(text);
        return false;
      },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    expect(await aliceManager.sendMessage(bob.fingerprint, 'first')).toBe(false);
    await firstStarted;
    expect(await aliceManager.sendMessage(bob.fingerprint, 'second')).toBe(false);

    // The second ratchet packet must wait behind the first message's durable
    // commit callback, rather than decrypting against the same old session.
    await Promise.resolve();
    expect(received).toEqual([]);

    releaseFirst();
    await waitFor(() => received.length === 2);
    expect(received).toEqual(['first', 'second']);
  });

  it('serializes an outbound ratchet advance behind an inbound message commit', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const bus = createSignalingBus();
    const { aliceRelay, bobRelay, asMeshRelay } = createRelayPair(
      alice.fingerprint,
      bob.fingerprint,
    );

    let releaseIncoming!: () => void;
    let incomingStarted!: () => void;
    const incomingCommit = new Promise<void>((resolve) => { releaseIncoming = resolve; });
    const incomingStart = new Promise<void>((resolve) => { incomingStarted = resolve; });
    const aliceInbox: string[] = [];
    const aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: asMeshRelay(aliceRelay),
      onMessage: (_from, text) => { aliceInbox.push(text); },
    });
    const bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: asMeshRelay(bobRelay),
      onMessage: async (_from, text) => {
        if (text === 'incoming') {
          incomingStarted();
          await incomingCommit;
        }
        return false;
      },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    aliceManager.registerPeerBundle(bob.fingerprint, await bobManager.getPreKeyBundle());
    bobManager.registerPeerBundle(alice.fingerprint, await aliceManager.getPreKeyBundle());

    expect(await aliceManager.sendMessage(bob.fingerprint, 'incoming')).toBe(false);
    await incomingStart;

    let replyFinished = false;
    const reply = bobManager.sendMessage(alice.fingerprint, 'reply').then(() => {
      replyFinished = true;
    });
    await Promise.resolve();
    expect(replyFinished).toBe(false);

    releaseIncoming();
    await reply;
    await waitFor(() => aliceInbox.length === 1);
    expect(aliceInbox).toEqual(['reply']);
  });

  it('restores prekeys and the ratchet session after a manager restart', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    // Each mobile identity owns a separate encrypted DB. Sharing one map
    // would make both users overwrite the same local "self" prekey record.
    const createPersistence = () => ({
      prekeys: new Map<string, unknown>(),
      sessions: new Map<string, unknown>(),
    });
    const alicePersistence = createPersistence();
    const bobPersistence = createPersistence();
    const createStorage = (persistence: ReturnType<typeof createPersistence>): P2PStorage => ({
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
        return (persistence.sessions.get(key) as RatchetMessagePayload[] | undefined) ?? null;
      },
      async savePendingPayloads(key: string, payloads: RatchetMessagePayload[]) {
        if (payloads.length === 0) persistence.sessions.delete(key);
        else persistence.sessions.set(key, structuredClone(payloads));
      },
    });
    const aliceStorage = createStorage(alicePersistence);
    const bobStorage = createStorage(bobPersistence);

    let bus = createSignalingBus();
    let relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    const aliceInbox: string[] = [];
    const bobInbox: string[] = [];
    let aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
      storage: aliceStorage,
    });
    let bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage: bobStorage,
      onMessage: (_from, text) => { bobInbox.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const aliceBundleBeforeRestart = await aliceManager.getPreKeyBundle();
    const bobBundleBeforeRestart = await bobManager.getPreKeyBundle();
    aliceManager.registerPeerBundle(bob.fingerprint, bobBundleBeforeRestart);
    bobManager.registerPeerBundle(alice.fingerprint, aliceBundleBeforeRestart);

    expect(await aliceManager.sendMessage(bob.fingerprint, 'before restart')).toBe(false);
    await waitFor(() => bobInbox.length === 1);
    await waitFor(() => (aliceManager as any).peers.get(bob.fingerprint).pendingPayloads.length === 0);
    expect(alicePersistence.sessions.has(`p2p:${bob.fingerprint}`)).toBe(true);
    expect(bobPersistence.sessions.has(`p2p:${alice.fingerprint}`)).toBe(true);
    expect(alicePersistence.prekeys.has('self')).toBe(true);
    expect(bobPersistence.prekeys.has('self')).toBe(true);

    aliceManager.close();
    bobManager.close();

    bus = createSignalingBus();
    relays = createRelayPair(alice.fingerprint, bob.fingerprint);
    aliceManager = new P2PManager({
      identity: alice,
      signaling: bus.clientFor(alice.fingerprint),
      relay: relays.asMeshRelay(relays.aliceRelay),
      storage: aliceStorage,
    });
    bobManager = new P2PManager({
      identity: bob,
      signaling: bus.clientFor(bob.fingerprint),
      relay: relays.asMeshRelay(relays.bobRelay),
      storage: bobStorage,
      onMessage: (_from, text) => { bobInbox.push(text); },
    });
    managers.push(aliceManager, bobManager);

    await aliceManager.initialize();
    await bobManager.initialize();
    const aliceBundleAfterRestart = await aliceManager.getPreKeyBundle();
    const bobBundleAfterRestart = await bobManager.getPreKeyBundle();

    expect(aliceBundleAfterRestart.signedPreKey.keyId).toBe(aliceBundleBeforeRestart.signedPreKey.keyId);
    expect(bobBundleAfterRestart.signedPreKey.keyId).toBe(bobBundleBeforeRestart.signedPreKey.keyId);
    expect(aliceBundleAfterRestart.oneTimePreKey?.keyId).toBe(aliceBundleBeforeRestart.oneTimePreKey?.keyId);
    // Bob consumed the advertised one-time prekey while opening Alice's
    // first message. Restart must preserve that consumption and advertise a
    // fresh key, never resurrect the already-used private prekey.
    expect(bobBundleAfterRestart.oneTimePreKey?.keyId).toBeDefined();
    expect(bobBundleAfterRestart.oneTimePreKey?.keyId).not.toBe(
      bobBundleBeforeRestart.oneTimePreKey?.keyId,
    );

    aliceManager.registerPeerBundle(bob.fingerprint, bobBundleAfterRestart);
    bobManager.registerPeerBundle(alice.fingerprint, aliceBundleAfterRestart);
    expect(await aliceManager.sendMessage(bob.fingerprint, 'after restart')).toBe(false);
    await waitFor(() => bobInbox.length === 2);
    await waitFor(() => (aliceManager as any).peers.get(bob.fingerprint).pendingPayloads.length === 0);
    expect(bobInbox).toEqual(['before restart', 'after restart']);
  });

  it('keeps transport-accepted messages queued until a recipient delivery ACK', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const send = vi.fn()
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockRejectedValueOnce(new Error('network still unavailable'))
      .mockRejectedValueOnce(new Error('network dropped during retry'));
    const errors: Error[] = [];
    const persistedPending = new Map<string, RatchetMessagePayload[]>();
    const retryStorage: P2PStorage = {
      async loadPreKeyStore<T>(owner: string) { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op test session store */ },
      async loadPendingPayloads(key: string) { return persistedPending.get(key) ?? null; },
      async savePendingPayloads(key: string, payloads: RatchetMessagePayload[]) {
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
    // The second send first tried to drain the previous item, but the transport
    // still failed. Both original ciphertexts remain in order.
    expect(send).toHaveBeenCalledTimes(2);

    // A further failed retry also leaves both items durably queued.
    await internals.flushPending(peer);
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(3);

    // A fresh manager loads the exact persisted ciphertexts and drains them
    // after connectivity returns, without rebuilding the ratchet payloads.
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
    await recoveredManager.resumePendingDeliveries([bob.fingerprint]);
    expect(recoveredSend).toHaveBeenCalledTimes(1);
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(persistedPending.get(`p2p_pending:${alice.fingerprint}:${bob.fingerprint}`)).toHaveLength(2);
    expect(errors.map((error) => error.message)).toEqual([
      'network unavailable',
      'network still unavailable',
      'network dropped during retry',
    ]);
  });

  it('reports durable queue acceptance while an earlier ACK-required send is in flight', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    let releaseFirst!: () => void;
    let firstEntered!: () => void;
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });
    const firstStarted = new Promise<void>((resolve) => { firstEntered = resolve; });
    const persisted = new Map<string, RatchetMessagePayload[]>();
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op test session store */ },
      async loadPendingPayloads(key: string) { return persisted.get(key) ?? null; },
      async savePendingPayloads(key: string, payloads: RatchetMessagePayload[]) {
        if (payloads.length === 0) persisted.delete(key);
        else persisted.set(key, structuredClone(payloads));
      },
    };
    const send = vi.fn(async () => {
      firstEntered();
      await firstGate;
    });
    const relay = { onDeliver: () => undefined, send: () => false, close: () => undefined };
    const manager = new P2PManager({
      identity: alice,
      signaling: createSignalingBus().clientFor(alice.fingerprint),
      relay: relay as any,
      transportManager: { send } as any,
      storage,
    });
    managers.push(manager);
    const peerManager = new P2PManager({
      identity: bob,
      signaling: createSignalingBus().clientFor(bob.fingerprint),
    });
    managers.push(peerManager);

    await manager.initialize();
    manager.registerPeerBundle(bob.fingerprint, await peerManager.getPreKeyBundle());

    const firstSend = manager.sendMessage(bob.fingerprint, 'ordinary message');
    await firstStarted;
    await expect(manager.sendMessage(bob.fingerprint, 'group frame', {
      requireDeliveryAck: false,
      resolveWhenQueued: true,
    })).resolves.toBe(true);

    const peer = (manager as any).peers.get(bob.fingerprint);
    const pendingKey = `p2p_pending:${alice.fingerprint}:${bob.fingerprint}`;
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(persisted.get(pendingKey)).toHaveLength(2);
    expect(peer.pendingPayloads[1].requireDeliveryAck).toBe(false);

    releaseFirst();
    await expect(firstSend).resolves.toBe(false);
    // The first message still awaits its recipient ACK, so the queued
    // protocol frame must remain behind it and must not be sent out of order.
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(send).toHaveBeenCalledOnce();
  });

  it('keeps later messages queued behind an ACK-required head during a retry', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    let releaseFirstRetry!: () => void;
    const firstRetry = new Promise<void>((resolve) => { releaseFirstRetry = resolve; });
    const send = vi.fn()
      .mockRejectedValueOnce(new Error('offline before retry'))
      .mockImplementationOnce(() => firstRetry)
      .mockResolvedValue(undefined);
    const persistedPending = new Map<string, RatchetMessagePayload[]>();
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op test session store */ },
      async loadPendingPayloads(key: string) { return persistedPending.get(key) ?? null; },
      async savePendingPayloads(key: string, payloads: RatchetMessagePayload[]) {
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
      storage,
    });
    managers.push(manager);

    await manager.initialize();
    const peerManager = new P2PManager({
      identity: bob,
      signaling: createSignalingBus().clientFor(bob.fingerprint),
    });
    managers.push(peerManager);
    manager.registerPeerBundle(bob.fingerprint, await peerManager.getPreKeyBundle());

    expect(await manager.sendMessage(bob.fingerprint, 'first message')).toBe(false);
    const peer = (manager as any).peers.get(bob.fingerprint);
    const flushing = (manager as any).flushPending(peer) as Promise<void>;
    await waitFor(() => send.mock.calls.length === 2);

    // This send observes an active flush. It must join behind the first
    // message, which still requires an authenticated recipient ACK.
    expect(await manager.sendMessage(bob.fingerprint, 'arrived during flush')).toBe(false);
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(persistedPending.get(`p2p_pending:${alice.fingerprint}:${bob.fingerprint}`)).toHaveLength(2);

    releaseFirstRetry();
    await flushing;
    expect(send).toHaveBeenCalledTimes(2);
    // The retry was accepted by the transport, but the recipient has not ACKed
    // the head. The later ciphertext must not be dispatched out of FIFO order.
    expect(peer.pendingPayloads).toHaveLength(2);
    expect(persistedPending.get(`p2p_pending:${alice.fingerprint}:${bob.fingerprint}`)).toHaveLength(2);
  });

  it('serializes pending-queue persistence so stale writes cannot resurrect sent messages', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    let releaseFirstRetry!: () => void;
    const firstRetry = new Promise<void>((resolve) => { releaseFirstRetry = resolve; });
    let releaseDelayedSave!: () => void;
    const delayedSave = new Promise<void>((resolve) => { releaseDelayedSave = resolve; });
    const send = vi.fn()
      .mockRejectedValueOnce(new Error('offline before retry'))
      .mockImplementationOnce(() => firstRetry)
      .mockResolvedValue(undefined);
    const pendingKey = `p2p_pending:${alice.fingerprint}:${bob.fingerprint}`;
    const persistedPending = new Map<string, RatchetMessagePayload[]>();
    let saveCalls = 0;
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* no-op test session store */ },
      async loadPendingPayloads(key: string) { return persistedPending.get(key) ?? null; },
      async savePendingPayloads(key: string, payloads: RatchetMessagePayload[]) {
        saveCalls += 1;
        // Hold the enqueue snapshot while the flush concurrently removes and
        // persists the delivered first item. An unsequenced adapter write can
        // finish last and resurrect the stale two-message snapshot.
        if (saveCalls === 2) await delayedSave;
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
      storage,
    });
    managers.push(manager);

    await manager.initialize();
    const peerManager = new P2PManager({
      identity: bob,
      signaling: createSignalingBus().clientFor(bob.fingerprint),
    });
    managers.push(peerManager);
    manager.registerPeerBundle(bob.fingerprint, await peerManager.getPreKeyBundle());

    expect(await manager.sendMessage(bob.fingerprint, 'first queued message', { requireDeliveryAck: false })).toBe(false);
    const peer = (manager as any).peers.get(bob.fingerprint);
    const flushing = (manager as any).flushPending(peer) as Promise<void>;
    await waitFor(() => send.mock.calls.length === 2);

    const secondSend = manager.sendMessage(bob.fingerprint, 'second message during flush');
    await waitFor(() => saveCalls === 2);

    releaseFirstRetry();
    // The second message is not published to the in-memory queue until its
    // durable enqueue commit completes. The first item therefore remains the
    // sole visible queue entry while that commit is deliberately blocked.
    expect(peer.pendingPayloads).toHaveLength(1);
    expect(saveCalls).toBe(2);
    releaseDelayedSave();

    await Promise.all([flushing, secondSend]);
    expect(send).toHaveBeenCalledTimes(3);
    // The first item has its own receipt policy and was removed after transport
    // acceptance. The later ACK-required message remains durable until its ACK.
    expect(saveCalls).toBe(3);
    expect(peer.pendingPayloads).toHaveLength(1);
    expect(persistedPending.get(pendingKey)).toHaveLength(1);
  });

  it('restarts existing channels when the network privacy policy changes', async () => {
    const identity = await createAnonymousIdentity();
    const manager = new P2PManager({
      identity,
      signaling: createSignalingBus().clientFor(identity.fingerprint),
    });
    managers.push(manager);

    const peer = (manager as any).getPeer('nova_pk_privacy_peer');
    const close = vi.fn();
    peer.channel = { close };
    const reconnect = vi.spyOn(manager, 'connect').mockResolvedValue();

    await manager.updateNetworkOptions({
      icePolicy: 'relay-only',
      iceServers: [],
    });

    expect(close).toHaveBeenCalledOnce();
    expect(peer.channel).toBeNull();
    expect((manager as any).icePolicy).toBe('relay-only');
    expect((manager as any).iceServers).toEqual([]);
    expect(reconnect).toHaveBeenCalledWith('nova_pk_privacy_peer', undefined);
  });

  it('does not restart channels when privacy settings are unchanged', async () => {
    const identity = await createAnonymousIdentity();
    const servers = [{ urls: 'turn:turn.example:3478', username: 'test', credential: 'test' }];
    const manager = new P2PManager({
      identity,
      signaling: createSignalingBus().clientFor(identity.fingerprint),
      icePolicy: 'relay-only',
      iceServers: servers,
    });
    managers.push(manager);

    const peer = (manager as any).getPeer('nova_pk_privacy_peer');
    const close = vi.fn();
    peer.channel = { close };

    await manager.updateNetworkOptions({
      icePolicy: 'relay-only',
      iceServers: servers,
    });

    expect(close).not.toHaveBeenCalled();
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

  it('does not advance the persisted ratchet or touch transport when atomic outbox commit fails', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const send = vi.fn().mockResolvedValue(undefined);
    const atomicCommit = vi.fn().mockRejectedValue(new Error('IndexedDB quota exceeded'));
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* outbound session bootstrap only */ },
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* legacy queue path is not used */ },
      saveSessionAndPendingPayloads: atomicCommit,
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
      storage,
    });
    managers.push(manager);
    const peerManager = new P2PManager({
      identity: bob,
      signaling: createSignalingBus().clientFor(bob.fingerprint),
    });
    managers.push(peerManager);

    await manager.initialize();
    manager.registerPeerBundle(bob.fingerprint, await peerManager.getPreKeyBundle());

    await expect(manager.sendMessage(bob.fingerprint, 'must remain recoverable'))
      .rejects.toThrow('IndexedDB quota exceeded');

    expect(atomicCommit).toHaveBeenCalledOnce();
    expect(atomicCommit.mock.calls[0][0]).toBe(`p2p:${bob.fingerprint}`);
    expect(atomicCommit.mock.calls[0][2]).toBe(`p2p_pending:${alice.fingerprint}:${bob.fingerprint}`);
    expect(atomicCommit.mock.calls[0][3]).toHaveLength(1);
    expect(send).not.toHaveBeenCalled();

    const peer = (manager as any).peers.get(bob.fingerprint);
    expect(peer.pendingPayloads).toHaveLength(0);
    expect(peer.pendingX3dhHeader).toBeDefined();
  });


  it('restores the pending X3DH header when a new outbound session is interrupted by restart', async () => {
    const alice = await createAnonymousIdentity();
    const bob = await createAnonymousIdentity();
    const sessions = new Map<string, unknown>();
    const pending = new Map<string, RatchetMessagePayload[]>();
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>(key: string) { return (sessions.get(key) as T | undefined) ?? null; },
      async saveSession(key: string, value: unknown) { sessions.set(key, structuredClone(value)); },
      async loadPendingPayloads(key: string) { return pending.get(key) ?? null; },
      async savePendingPayloads(key: string, values: RatchetMessagePayload[]) {
        if (values.length === 0) pending.delete(key);
        else pending.set(key, structuredClone(values));
      },
      async saveSessionAndPendingPayloads(sessionKey, session, pendingKey, values) {
        sessions.set(sessionKey, structuredClone(session));
        if (values.length === 0) pending.delete(pendingKey);
        else pending.set(pendingKey, structuredClone(values));
      },
    };
    const peerBundleManager = new P2PManager({
      identity: bob,
      signaling: createSignalingBus().clientFor(bob.fingerprint),
    });
    managers.push(peerBundleManager);

    let manager = new P2PManager({
      identity: alice,
      signaling: createSignalingBus().clientFor(alice.fingerprint),
      storage,
    });
    managers.push(manager);
    await manager.initialize();
    manager.registerPeerBundle(bob.fingerprint, await peerBundleManager.getPreKeyBundle());

    const peer = (manager as any).getPeer(bob.fingerprint);
    await (manager as any).ensureOutboundSession(peer);
    expect(peer.pendingX3dhHeader).toBeDefined();
    expect((sessions.get(`p2p:${bob.fingerprint}`) as any)._p2pPendingX3dhHeader).toBeDefined();

    manager.close();
    const sentPayloads: RatchetMessagePayload[] = [];
    const send = vi.fn(async (data: Uint8Array) => {
      sentPayloads.push(JSON.parse(new TextDecoder().decode(data)) as RatchetMessagePayload);
    });
    const relay = {
      onDeliver: () => undefined,
      send: () => false,
      close: () => undefined,
    };
    manager = new P2PManager({
      identity: alice,
      signaling: createSignalingBus().clientFor(alice.fingerprint),
      storage,
      relay: relay as any,
      transportManager: { send } as any,
    });
    managers.push(manager);
    await manager.initialize();
    manager.registerPeerBundle(bob.fingerprint, await peerBundleManager.getPreKeyBundle());

    expect(await manager.sendMessage(bob.fingerprint, 'first message after restart')).toBe(false);
    expect(send).toHaveBeenCalledOnce();
    expect(sentPayloads[0]?.x3dh).toBeDefined();
  });


  it('waits for an in-flight network send before committing cross-tab contact deletion', async () => {
    const identity = await createAnonymousIdentity();
    const remote = await createAnonymousIdentity();
    const sendEnteredSignal = (() => {
      let resolve!: () => void;
      const promise = new Promise<void>((done) => { resolve = done; });
      return { promise, resolve };
    })();
    const sendGate = (() => {
      let resolve!: () => void;
      const promise = new Promise<void>((done) => { resolve = done; });
      return { promise, resolve };
    })();
    const lockQueues = new Map<string, Promise<void>>();
    vi.stubGlobal('navigator', {
      locks: {
        async request<T>(name: string, callback: () => Promise<T>): Promise<T> {
          const previous = lockQueues.get(name) ?? Promise.resolve();
          let release!: () => void;
          const gate = new Promise<void>((resolve) => { release = resolve; });
          const tail = previous.then(() => gate);
          lockQueues.set(name, tail);
          await previous;
          try {
            return await callback();
          } finally {
            release();
            if (lockQueues.get(name) === tail) lockQueues.delete(name);
          }
        },
      },
    });

    let active = true;
    const storage: P2PStorage = {
      async loadPreKeyStore<T>() { return null; },
      async savePreKeyStore() { /* no-op test key store */ },
      async loadSession<T>() { return null; },
      async saveSession() { /* outbound session bootstrap */ },
      async loadPendingPayloads() { return null; },
      async savePendingPayloads() { /* atomic outbox method below is used */ },
      async saveSessionAndPendingPayloads() { /* durable ratchet/outbox commit */ },
      async isPeerContactActive() { return active; },
    };
    const send = vi.fn(async () => {
      sendEnteredSignal.resolve();
      await sendGate.promise;
    });
    const sender = new P2PManager({
      identity,
      signaling: createSilentSignaling(),
      storage,
      transportManager: { send } as any,
    });
    const secondTab = new P2PManager({
      identity,
      signaling: createSilentSignaling(),
      storage,
      transportManager: { send } as any,
    });
    const remoteManager = new P2PManager({
      identity: remote,
      signaling: createSilentSignaling(),
    });
    managers.push(sender, secondTab, remoteManager);
    await Promise.all([sender.initialize(), secondTab.initialize(), remoteManager.initialize()]);
    sender.registerPeerBundle(remote.fingerprint, await remoteManager.getPreKeyBundle());

    const sending = sender.sendMessage(remote.fingerprint, 'in-flight transport payload');
    await sendEnteredSignal.promise;

    let deletionCommitted = false;
    const deleting = withChatLifecycleLock(remote.fingerprint, async () => {
      active = false;
      deletionCommitted = true;
    });

    // The network operation owns the shared lifecycle lock until its promise settles.
    await Promise.resolve();
    expect(deletionCommitted).toBe(false);
    sendGate.resolve();
    await deleting;
    expect(deletionCommitted).toBe(true);
    await expect(sending).resolves.toBe(false);

    // A separate manager with a stale local view must re-check the encrypted
    // contact index under the lock and must not start another transport send.
    await expect(secondTab.sendMessage(remote.fingerprint, 'must be blocked'))
      .rejects.toThrow(/contact has been removed/i);
    expect(send).toHaveBeenCalledOnce();
  });

});
