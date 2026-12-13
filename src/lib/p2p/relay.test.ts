import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MeshRelay, RELAY_BROADCAST } from './relay';

class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  readonly posted: unknown[] = [];
  closed = false;

  constructor(public readonly name: string) {
    FakeBroadcastChannel.instances.push(this);
  }

  postMessage(message: unknown) {
    this.posted.push(message);
  }

  close() {
    this.closed = true;
  }
}

describe('MeshRelay transport semantics', () => {
  beforeEach(() => {
    FakeBroadcastChannel.instances = [];
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not treat a local BroadcastChannel as delivery to a remote peer', () => {
    const relay = new MeshRelay('local-fingerprint');

    expect(relay.send('remote-fingerprint', { ciphertext: 'opaque' })).toBe(false);
    expect(FakeBroadcastChannel.instances[0].posted).toHaveLength(0);

    relay.close();
  });

  it('uses a registered direct peer route for unicast traffic', () => {
    const relay = new MeshRelay('local-fingerprint');
    const send = vi.fn(() => true);
    relay.addDirectPeer('remote-fingerprint', send);

    expect(relay.send('remote-fingerprint', { ciphertext: 'opaque' })).toBe(true);
    expect(send).toHaveBeenCalledOnce();
    expect(FakeBroadcastChannel.instances[0].posted).toHaveLength(0);

    relay.close();
  });

  it('keeps the local broadcast channel for explicit group broadcasts', () => {
    const relay = new MeshRelay('local-fingerprint');

    expect(relay.send(RELAY_BROADCAST, { type: 'group-join' })).toBe(true);
    expect(FakeBroadcastChannel.instances[0].posted).toHaveLength(1);

    relay.close();
  });
});
