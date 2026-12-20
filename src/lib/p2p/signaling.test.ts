import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { P2PSignalingClient } from './signaling';
import { createAnonymousIdentity, identityPrivateKeys } from '../crypto/identity';
import { bufferToBase64 } from '../crypto/aes';

describe('P2PSignalingClient signatures', () => {
  let alice: Awaited<ReturnType<typeof createAnonymousIdentity>>;
  let bob: Awaited<ReturnType<typeof createAnonymousIdentity>>;
  let attackerKey: { priv: string; pub: string };

  beforeEach(async () => {
    alice = await createAnonymousIdentity();
    bob = await createAnonymousIdentity();
    const { ed25519 } = await import('@noble/curves/ed25519.js');
    const priv = new Uint8Array(32);
    crypto.getRandomValues(priv);
    attackerKey = {
      priv: bufferToBase64(priv),
      pub: bufferToBase64(ed25519.getPublicKey(priv)),
    };
  });

  afterEach(() => {
    // no-op
  });

  it('delivers a validly signed message', async () => {
    const aliceKeys = identityPrivateKeys(alice);
    const bobKeys = identityPrivateKeys(bob);

    const sender = new P2PSignalingClient({
      signingPrivateKey: bufferToBase64(aliceKeys.ed25519Secret),
      signingPublicKey: alice.signingPublicKey,
    });
    const receiver = new P2PSignalingClient({
      signingPrivateKey: bufferToBase64(bobKeys.ed25519Secret),
      signingPublicKey: bob.signingPublicKey,
    });

    const received: unknown[] = [];
    receiver.onMessage((msg) => received.push(msg));

    await sender.connect();
    await receiver.connect();

    await sender.sendSignal({
      type: 'ping',
      senderFingerprint: alice.fingerprint,
      targetFingerprint: bob.fingerprint,
      payload: { hello: 42 },
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(received).toHaveLength(1);
    expect((received[0] as { payload?: unknown }).payload).toEqual({ hello: 42 });
  });

  it('drops a message whose signing key does not match the sender fingerprint', async () => {
    const bobKeys = identityPrivateKeys(bob);

    const attacker = new P2PSignalingClient({
      signingPrivateKey: attackerKey.priv,
      signingPublicKey: attackerKey.pub,
    });
    const receiver = new P2PSignalingClient({
      signingPrivateKey: bufferToBase64(bobKeys.ed25519Secret),
      signingPublicKey: bob.signingPublicKey,
    });

    const received: unknown[] = [];
    receiver.onMessage((msg) => received.push(msg));

    await attacker.connect();
    await receiver.connect();

    await attacker.sendSignal({
      type: 'ping',
      senderFingerprint: alice.fingerprint, // spoofed fingerprint
      targetFingerprint: bob.fingerprint,
      payload: { hello: 42 },
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(received).toHaveLength(0);
  });

  it('rejects unsigned messages when the receiver has an identity key', async () => {
    const bobKeys = identityPrivateKeys(bob);
    const sender = new P2PSignalingClient({});
    const receiver = new P2PSignalingClient({
      signingPrivateKey: bufferToBase64(bobKeys.ed25519Secret),
      signingPublicKey: bob.signingPublicKey,
    });

    const received: unknown[] = [];
    receiver.onMessage((msg) => received.push(msg));

    await sender.connect();
    await receiver.connect();
    await sender.sendSignal({
      type: 'call_invite',
      senderFingerprint: alice.fingerprint,
      targetFingerprint: bob.fingerprint,
      payload: { callId: 'forged-call', mode: 'voice' },
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(received).toHaveLength(0);
  });

  it('accepts unsigned messages for backward compatibility', async () => {
    const sender = new P2PSignalingClient({});
    const receiver = new P2PSignalingClient({});

    const received: unknown[] = [];
    receiver.onMessage((msg) => received.push(msg));

    await sender.connect();
    await receiver.connect();

    await sender.sendSignal({
      type: 'ping',
      senderFingerprint: 'sender-fp',
      targetFingerprint: 'receiver-fp',
      payload: { ok: true },
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(received).toHaveLength(1);
  });

  it('retains queued signaling frames when a reconnect send races with socket closure', () => {
    vi.stubGlobal('WebSocket', { OPEN: 1, CONNECTING: 0 });
    const client = new P2PSignalingClient({});
    const queued = {
      type: 'ping' as const,
      senderFingerprint: 'sender-fingerprint',
      targetFingerprint: 'target-fingerprint',
      payload: { probe: true },
    };
    const send = vi.fn(() => { throw new Error('socket closed during send'); });
    const close = vi.fn();
    const socket = {
      readyState: 1,
      send,
      close,
      addEventListener: vi.fn(),
    };
    (client as any).socket = socket;
    (client as any).outbox.push(queued);

    (client as any).flushOutbox();

    expect(send).toHaveBeenCalledOnce();
    expect((client as any).outbox).toEqual([queued]);
    expect(close).toHaveBeenCalledOnce();
    client.close();
    vi.unstubAllGlobals();
  });

  it('rotates to the next independent endpoint after a WebSocket disconnect', async () => {
    class FakeWebSocket {
      static CONNECTING = 0;
      static OPEN = 1;
      static instances: FakeWebSocket[] = [];
      readyState = FakeWebSocket.CONNECTING;
      onopen?: () => void;
      onerror?: () => void;
      onclose?: () => void;
      constructor(public readonly url: string) {
        FakeWebSocket.instances.push(this);
      }
      send() {}
      close() {
        this.readyState = 3;
        this.onclose?.();
      }
      addEventListener() {}
      fail() {
        this.readyState = 3;
        this.onerror?.();
        this.onclose?.();
      }
    }

    vi.stubGlobal('WebSocket', FakeWebSocket);
    vi.useFakeTimers();
    const urls = [
      'wss://primary.example/api/signaling',
      'wss://backup.example/api/signaling',
    ];
    const client = new P2PSignalingClient({ urls });
    try {
      const connection = client.connect();
      expect(FakeWebSocket.instances[0]?.url).toBe(urls[0]);
      FakeWebSocket.instances[0].fail();
      await expect(connection).resolves.toBe(false);
      expect(client.getActiveUrl()).toBe(urls[1]);
    } finally {
      client.close();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('queues a direct signaling send when the open socket closes before send', async () => {
    vi.stubGlobal('WebSocket', { OPEN: 1, CONNECTING: 0 });
    const client = new P2PSignalingClient({});
    const queued = {
      type: 'call_invite' as const,
      senderFingerprint: 'sender-fingerprint',
      targetFingerprint: 'target-fingerprint',
      payload: { callId: 'call-1' },
    };
    const send = vi.fn(() => { throw new Error('socket closed during send'); });
    const close = vi.fn();
    const socket = {
      readyState: 1,
      send,
      close,
      addEventListener: vi.fn(),
    };
    (client as any).socket = socket;

    await expect(client.sendSignal(queued)).resolves.toBeUndefined();

    expect(send).toHaveBeenCalledOnce();
    expect((client as any).outbox).toEqual([queued]);
    expect(close).toHaveBeenCalledOnce();
    client.close();
    vi.unstubAllGlobals();
  });
});