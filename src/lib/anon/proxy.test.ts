import { describe, it, expect } from 'vitest';
import { ProxyAnonTransport } from './proxy';
import {
  generateRoutingKeyPair,
  openRoutingEnvelope,
  sealRoutingEnvelope,
} from './routing';
import { generateQueueSigningKeyPair } from './signing';

function mockFetch(payload: unknown) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init: init || {} });
    return { ok: true, json: async () => payload } as Response;
  }) as typeof fetch;
  return { fn, calls };
}

describe('proxy transport', () => {
  it('requires a pinned relay routing key', () => {
    expect(
      () =>
        new ProxyAnonTransport({
          proxyUrl: 'https://proxy.example',
          relayId: 'r1',
          relayPublicKey: '',
        }),
    ).toThrow(/routing public key/i);
  });

  it('creates a queue through a sealed response', async () => {
    const pair = generateRoutingKeyPair();
    const queueId = 'q_0123456789abcdef0123456789abcdef';
    const senderToken = 'sender-token-value';
    const recipientToken = 'recipient-token-value';
    const expiresAt = Date.now() + 60_000;
    let seen: { action?: string; replyPublicKey?: string; ttlMs?: number } | null = null;
    const fn = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      const route = (await openRoutingEnvelope(pair.privateKey, body.envelope)) as unknown as {
        action: string;
        replyPublicKey: string;
        ttlMs?: number;
      };
      seen = route;
      const envelope = await sealRoutingEnvelope(route.replyPublicKey, {
        action: 'create',
        queueId,
        senderToken,
        recipientToken,
        expiresAt,
      });
      return { ok: true, json: async () => ({ ok: true, envelope }) } as Response;
    }) as typeof fetch;
    const transport = new ProxyAnonTransport({
      proxyUrl: 'https://proxy.example',
      relayId: 'r1',
      relayPublicKey: pair.publicKey,
      fetchImpl: fn,
    });

    const created = await transport.createQueue(60_000);
    expect(created).toMatchObject({ queueId, senderToken, recipientToken, expiresAt });
    expect(created?.signingKey).toEqual(expect.any(String));
    expect(created?.signingPublicKey).toEqual(expect.any(String));
    expect(seen?.action).toBe('create');
    expect(seen?.replyPublicKey).toBeTruthy();
    expect(seen?.ttlMs).toBe(60_000);
  });

  it('sends only the relay id and a sealed envelope to the proxy', async () => {
    const pair = generateRoutingKeyPair();
    const { fn, calls } = mockFetch({ ok: true, packetId: 'p_1', expiresAt: 123 });
    const transport = new ProxyAnonTransport({
      proxyUrl: 'https://proxy.example',
      relayId: 'r1',
      relayPublicKey: pair.publicKey,
      fetchImpl: fn,
    });
    const queueId = 'q_0123456789abcdef0123456789abcdef';
    const senderToken = 'sender-token-value';
    const packet = 'cGFja2V0';
    const signing = generateQueueSigningKeyPair();

    const result = await transport.enqueue(queueId, senderToken, packet, signing.privateKey);
    expect(result).toEqual({ packetId: 'p_1', expiresAt: 123 });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://proxy.example/api/anon/hop');

    const body = JSON.parse(String(calls[0].init.body));
    expect(Object.keys(body).sort()).toEqual(['envelope', 'relay']);
    expect(body.relay).toBe('r1');
    expect(body.queueId).toBeUndefined();
    expect(body.senderToken).toBeUndefined();
    expect(body.packet).toBeUndefined();
    expect(body.envelope?.v).toBe(1);

    const opened = await openRoutingEnvelope(pair.privateKey, body.envelope);
    expect(opened).toMatchObject({
      v: 1,
      action: 'enqueue',
      queueId,
      token: senderToken,
      packet,
      signature: expect.any(String),
      signedAt: expect.any(Number),
      commandNonce: expect.any(String),
    });
  });

  it('seals poll commands with the recipient token', async () => {
    const pair = generateRoutingKeyPair();
    const { fn, calls } = mockFetch({ ok: true, packets: [], nextCursor: null });
    const transport = new ProxyAnonTransport({
      proxyUrl: 'https://proxy.example',
      relayId: 'r1',
      relayPublicKey: pair.publicKey,
      fetchImpl: fn,
    });
    const queueId = 'q_0123456789abcdef0123456789abcdef';
    const recipientToken = 'recipient-token-value';
    const signing = generateQueueSigningKeyPair();

    const result = await transport.poll(queueId, recipientToken, 5, signing.privateKey);
    expect(result).toEqual({ packets: [], nextCursor: null });

    const body = JSON.parse(String(calls[0].init.body));
    expect(body.queueId).toBeUndefined();
    expect(body.recipientToken).toBeUndefined();

    const opened = await openRoutingEnvelope(pair.privateKey, body.envelope);
    expect(opened).toMatchObject({
      v: 1,
      action: 'poll',
      queueId,
      token: recipientToken,
      limit: 5,
      signature: expect.any(String),
      signedAt: expect.any(Number),
      commandNonce: expect.any(String),
    });
  });

  it('seals ack commands', async () => {
    const pair = generateRoutingKeyPair();
    const { fn, calls } = mockFetch({ ok: true });
    const transport = new ProxyAnonTransport({
      proxyUrl: 'https://proxy.example',
      relayId: 'r1',
      relayPublicKey: pair.publicKey,
      fetchImpl: fn,
    });
    const queueId = 'q_0123456789abcdef0123456789abcdef';
    const recipientToken = 'recipient-token-value';
    const signing = generateQueueSigningKeyPair();

    await expect(
      transport.ack(queueId, recipientToken, ['p_1', 'p_2'], signing.privateKey),
    ).resolves.toBe(true);

    const body = JSON.parse(String(calls[0].init.body));
    const opened = await openRoutingEnvelope(pair.privateKey, body.envelope);
    expect(opened).toMatchObject({
      v: 1,
      action: 'ack',
      queueId,
      token: recipientToken,
      packetIds: ['p_1', 'p_2'],
      signature: expect.any(String),
      signedAt: expect.any(Number),
      commandNonce: expect.any(String),
    });
  });
});
