/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAnonymousIdentity } from '../crypto/identity';
import type { P2PStorage } from './p2pManager';
import { P2PManager } from './p2pManager';
import { createSilentSignaling } from '../../test/p2pHarness';

describe('P2PManager local initialization', () => {
  const managers: P2PManager[] = [];

  afterEach(() => {
    managers.splice(0).forEach((manager) => manager.close());
  });

  it('prepares local prekeys without opening signaling and preserves online initialization', async () => {
    const identity = await createAnonymousIdentity();
    const signaling = createSilentSignaling();
    const connect = vi.spyOn(signaling, 'connect');
    const loadPreKeyStore = vi.fn(async () => null);
    const savePreKeyStore = vi.fn(async () => {});
    const storage: P2PStorage = {
      loadPreKeyStore: loadPreKeyStore as P2PStorage['loadPreKeyStore'],
      savePreKeyStore,
      async loadSession<T>() { return null; },
      async saveSession() {},
    };
    const manager = new P2PManager({ identity, signaling, storage });
    managers.push(manager);

    await manager.initializeLocal();
    await manager.initializeLocal();

    expect(loadPreKeyStore).toHaveBeenCalledTimes(1);
    expect(savePreKeyStore).toHaveBeenCalledTimes(1);
    expect(connect).not.toHaveBeenCalled();

    await manager.initialize();
    await manager.initialize();
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('shares one local prekey preparation across concurrent local and online initialization', async () => {
    const identity = await createAnonymousIdentity();
    const signaling = createSilentSignaling();
    const connect = vi.spyOn(signaling, 'connect');
    let releaseLoad!: () => void;
    const loadGate = new Promise<void>((resolve) => { releaseLoad = resolve; });
    const loadPreKeyStore = vi.fn(async () => {
      await loadGate;
      return null;
    });
    const savePreKeyStore = vi.fn(async () => {});
    const storage: P2PStorage = {
      loadPreKeyStore: loadPreKeyStore as P2PStorage['loadPreKeyStore'],
      savePreKeyStore,
      async loadSession<T>() { return null; },
      async saveSession() {},
    };
    const manager = new P2PManager({ identity, signaling, storage });
    managers.push(manager);

    const local = manager.initializeLocal();
    const online = manager.initialize();
    await Promise.resolve();
    expect(loadPreKeyStore).toHaveBeenCalledTimes(1);
    expect(connect).not.toHaveBeenCalled();

    releaseLoad();
    await Promise.all([local, online]);
    expect(loadPreKeyStore).toHaveBeenCalledTimes(1);
    expect(savePreKeyStore).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenCalledTimes(1);
  });
});
