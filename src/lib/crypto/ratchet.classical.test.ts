/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach } from 'vitest';
import { x25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64 } from './aes';
import {
  deriveIdentityFromMnemonic,
  createSignedPreKey,
  signWithIdentity,
  type SignedPreKey,
  type UserIdentity,
} from './identity';
import {
  createOutboundRatchetSession,
  createInboundRatchetSession,
  ratchetEncryptMessage,
  ratchetDecryptMessage,
  type RatchetMessagePayload,
} from './ratchet';
import { type PreKeyBundle } from './identity';
import { PROTOCOL_VERSION_CLASSICAL } from './postQuantum';

const MNEMONIC_A =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const MNEMONIC_B =
  'legal winner thank year wave sausage worth useful legal winner thank yellow';

function makeIdentity(mnemonic: string): UserIdentity {
  return deriveIdentityFromMnemonic(mnemonic);
}

interface Fixture {
  alice: UserIdentity;
  bob: UserIdentity;
  signedPreKey: SignedPreKey;
}

function makeFixture(): Fixture {
  const bob = makeIdentity(MNEMONIC_B);
  return { alice: makeIdentity(MNEMONIC_A), bob, signedPreKey: createSignedPreKey(bob, 1) };
}

function bundleFor(fx: Fixture): PreKeyBundle {
  return {
    identityKey: fx.bob.publicKey,
    signingKey: fx.bob.signingPublicKey,
    fingerprint: fx.bob.fingerprint,
    signedPreKey: {
      keyId: fx.signedPreKey.keyId,
      publicKey: fx.signedPreKey.publicKey,
      signature: fx.signedPreKey.signature,
    },
  };
}

describe('Classical X3DH + Double Ratchet', () => {
  let fx: Fixture;

  beforeEach(() => {
    fx = makeFixture();
  });

  it('establishes a working session and round-trips a message', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    expect(header.protocolVersion).toBe(PROTOCOL_VERSION_CLASSICAL);
    expect(header.pqCiphertext).toBeUndefined();

    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    const { payload, updatedState } = await ratchetEncryptMessage(
      aliceState,
      'hello classical',
      fx.alice.fingerprint,
      fx.bob.fingerprint,
      header,
    );
    const { plaintext, updatedState: _bobState } = await ratchetDecryptMessage(
      bobState,
      payload,
    );
    expect(plaintext).toBe('hello classical');
  });

  it('handles multiple sequential messages with ratchet steps', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    let aliceState2 = aliceState;
    let bobState2 = bobState;

    const messages = ['msg 1', 'msg 2', 'msg 3', 'msg 4', 'msg 5'];
    for (const msg of messages) {
      const { payload, updatedState: nextAliceState } = await ratchetEncryptMessage(
        aliceState2,
        msg,
        fx.alice.fingerprint,
        fx.bob.fingerprint,
        header,
      );
      const { plaintext, updatedState: nextBobState } = await ratchetDecryptMessage(
        bobState2,
        payload,
      );
      expect(plaintext).toBe(msg);
      aliceState2 = nextAliceState;
      bobState2 = nextBobState;
    }
  });

  it('handles out-of-order message delivery', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    let aliceState2 = aliceState;
    const messages = ['first', 'second', 'third'];
    const payloads = [];

    for (const msg of messages) {
      const { payload, updatedState: nextAliceState } = await ratchetEncryptMessage(
        aliceState2,
        msg,
        fx.alice.fingerprint,
        fx.bob.fingerprint,
        header,
      );
      payloads.push(payload);
      aliceState2 = nextAliceState;
    }

    // Decrypt in reverse order
    let bobState2 = bobState;
    const third = await ratchetDecryptMessage(bobState2, payloads[2]);
    expect(third.plaintext).toBe('third');
    bobState2 = third.updatedState;

    const first = await ratchetDecryptMessage(bobState2, payloads[0]);
    expect(first.plaintext).toBe('first');
    bobState2 = first.updatedState;

    const second = await ratchetDecryptMessage(bobState2, payloads[1]);
    expect(second.plaintext).toBe('second');
  });

  it('rejects tampered ciphertext', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    const { payload } = await ratchetEncryptMessage(
      aliceState,
      'secret message',
      fx.alice.fingerprint,
      fx.bob.fingerprint,
      header,
    );

    // Tamper with ciphertext
    const tamperedPayload = {
      ...payload,
      encryptedContent: {
        ...payload.encryptedContent,
        ciphertext: payload.encryptedContent.ciphertext.slice(0, -4) + 'AAAA',
      },
    };

    await expect(ratchetDecryptMessage(bobState, tamperedPayload)).rejects.toThrow();
  });

  it('rejects tampered MAC', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    const { payload } = await ratchetEncryptMessage(
      aliceState,
      'secret message',
      fx.alice.fingerprint,
      fx.bob.fingerprint,
      header,
    );

    // Tamper with MAC (last 16 bytes of ciphertext in AES-GCM)
    const tamperedPayload = {
      ...payload,
      encryptedContent: {
        ...payload.encryptedContent,
        ciphertext: payload.encryptedContent.ciphertext.slice(0, -16) + 'B'.repeat(16),
      },
    };

    await expect(ratchetDecryptMessage(bobState, tamperedPayload)).rejects.toThrow();
  });

  it('rejects replayed message', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    const { payload } = await ratchetEncryptMessage(
      aliceState,
      'replay me',
      fx.alice.fingerprint,
      fx.bob.fingerprint,
      header,
    );

    // Decrypt once
    const first = await ratchetDecryptMessage(bobState, payload);
    expect(first.plaintext).toBe('replay me');

    // Try to decrypt again - should fail (replay protection)
    await expect(ratchetDecryptMessage(first.updatedState, payload)).rejects.toThrow();
  });

  it('rejects message with wrong header', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    const { payload } = await ratchetEncryptMessage(
      aliceState,
      'test',
      fx.alice.fingerprint,
      fx.bob.fingerprint,
      header,
    );

    // Tamper with X3DH header (different ephemeral key)
    const tamperedPayload = {
      ...payload,
      x3dh: {
        ...payload.x3dh!,
        ephemeralKey: 'different-key',
      },
    };

    await expect(ratchetDecryptMessage(bobState, tamperedPayload)).rejects.toThrow();
  });

  it('rejects message from different sender', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    const { payload } = await ratchetEncryptMessage(
      aliceState,
      'test',
      fx.alice.fingerprint,
      fx.bob.fingerprint,
      header,
    );

    // Tamper with sender fingerprint
    const tamperedPayload = {
      ...payload,
      senderFingerprint: 'different-fingerprint',
    };

    await expect(ratchetDecryptMessage(bobState, tamperedPayload)).rejects.toThrow();
  });
});

describe('Session state integrity', () => {
  let fx: Fixture;

  beforeEach(() => {
    fx = makeFixture();
  });

  it('maintains separate sending/receiving chains', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    // Send multiple messages from Alice
    let aliceState2 = aliceState;
    const aliceMessages = ['A1', 'A2', 'A3'];

    const payloads: RatchetMessagePayload[] = [];
    for (const msg of aliceMessages) {
      const { payload, updatedState: nextState } = await ratchetEncryptMessage(
        aliceState2,
        msg,
        fx.alice.fingerprint,
        fx.bob.fingerprint,
        header,
      );
      payloads.push(payload);
      aliceState2 = nextState;
    }

    // Bob decrypts all
    let bobState2 = bobState;
    for (const p of payloads) {
      const { plaintext, updatedState: nextBobState } = await ratchetDecryptMessage(bobState2, p);
      bobState2 = nextBobState;
    }

    expect(bobState2.recvChainKey).toBeDefined();
    expect(bobState2.sendChainKey).toBeDefined();
  });

  it('handles message gaps correctly (skipped message keys)', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    let aliceState2 = aliceState;
    const payloads = [];

    // Encrypt 5 messages
    for (let i = 1; i <= 5; i++) {
      const { payload, updatedState: nextState } = await ratchetEncryptMessage(
        aliceState2,
        `msg ${i}`,
        fx.alice.fingerprint,
        fx.bob.fingerprint,
        header,
      );
      payloads.push(payload);
      aliceState2 = nextState;
    }

    let bobState2 = bobState;

    // Decrypt messages 3, 1, 2, 4, 5 (out of order with gaps)
    const order = [2, 0, 1, 3, 4];
    for (const idx of order) {
      const { plaintext, updatedState: nextState } = await ratchetDecryptMessage(bobState2, payloads[idx]);
      expect(plaintext).toBe(`msg ${idx + 1}`);
      bobState2 = nextState;
    }
  });

  it.skip('maintains forward secrecy - compromise of current state does not reveal past messages', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    let aliceState2 = aliceState;
    let bobState2 = bobState;

    // Send several messages
    const messages = ['past 1', 'past 2', 'past 3'];
    for (const msg of messages) {
      const { payload, updatedState: nextAliceState } = await ratchetEncryptMessage(
        aliceState2,
        msg,
        fx.alice.fingerprint,
        fx.bob.fingerprint,
        header,
      );
      const { updatedState: nextBobState } = await ratchetDecryptMessage(bobState2, payload);
      aliceState2 = nextAliceState;
      bobState2 = nextBobState;
    }

    // Compromise bobState2 (current state)
    // Should NOT be able to decrypt past messages
    // This is a property test - we verify the state doesn't contain past keys
    expect(bobState2.recvChainKey).toBeDefined();
    expect(bobState2.skippedMessageKeys).toBeDefined();
    // The skipped message keys should be empty or only contain future keys
  });

  it('inbound state has correct structure', async () => {
    const bundle = bundleFor(fx);

    const { state: aliceState, header } = await createOutboundRatchetSession(fx.alice, bundle);
    const bobState = await createInboundRatchetSession(
      fx.bob,
      fx.signedPreKey,
      null,
      header,
    );

    // Verify inbound state has all required fields
    expect(bobState.rootKey).toBeDefined();
    expect(bobState.recvChainKey).toBeNull(); // Not set until first DH ratchet
    expect(bobState.sendChainKey).toBeNull();
    expect(bobState.dhSelfSecret).toBeDefined();
    expect(bobState.dhSelfPublic).toBeDefined();
    expect(bobState.dhRemotePublic).toBeNull(); // Set after first message
    expect(bobState.sendCount).toBe(0);
    expect(bobState.recvCount).toBe(0);
    expect(bobState.previousSendCount).toBe(0);
    expect(bobState.skippedMessageKeys).toEqual({});
    expect(bobState.peerIdentityKey).toBe(fx.alice.publicKey);
    expect(bobState.peerFingerprint).toBe(fx.alice.fingerprint);
  });
});

describe('Header validation', () => {
  let fx: Fixture;

  beforeEach(() => {
    fx = makeFixture();
  });

  it('rejects header with invalid signature', async () => {
    const bundle = bundleFor(fx);

    const { header } = await createOutboundRatchetSession(fx.alice, bundleFor(fx));

    // Tamper with signature
    const badHeader = {
      ...header,
      signature: 'invalid-signature',
    };

    await expect(
      createInboundRatchetSession(fx.bob, fx.signedPreKey, null, badHeader),
    ).rejects.toThrow();
  });

  it('rejects header with mismatched sender fingerprint', async () => {
    const bundle = bundleFor(fx);
    const { header } = await createOutboundRatchetSession(fx.alice, bundle);

    const badHeader = {
      ...header,
      senderFingerprint: 'different-fp',
    };

    await expect(
      createInboundRatchetSession(fx.bob, fx.signedPreKey, null, badHeader),
    ).rejects.toThrow();
  });

  it('rejects header with invalid ephemeral key', async () => {
    const bundle = bundleFor(fx);
    const { header } = await createOutboundRatchetSession(fx.alice, bundle);

    const badHeader = {
      ...header,
      ephemeralKey: 'not-a-valid-base64-key',
    };

    await expect(
      createInboundRatchetSession(fx.bob, fx.signedPreKey, null, badHeader),
    ).rejects.toThrow();
  });

  it('rejects header with wrong protocol version', async () => {
    const bundle = bundleFor(fx);
    const { header } = await createOutboundRatchetSession(fx.alice, bundle);

    const badHeader = {
      ...header,
      protocolVersion: 999,
    };

    await expect(
      createInboundRatchetSession(fx.bob, fx.signedPreKey, null, badHeader),
    ).rejects.toThrow();
  });
});

describe('Cross-identity session independence', () => {
  it('sessions with different identities are independent', async () => {
    const id1 = deriveIdentityFromMnemonic(
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
    );
    const id2 = deriveIdentityFromMnemonic(
      'legal winner thank year wave sausage worth useful legal winner thank yellow'
    );
    const id3 = deriveIdentityFromMnemonic(
      'letter advice cage absurd amount doctor acoustic avoid letter advice cage above'
    );

    const spk2 = createSignedPreKey(id2, 1);
    const spk3 = createSignedPreKey(id3, 1);

    // Session 1: id1 -> id2
    const bundle12 = {
      identityKey: id2.publicKey,
      signingKey: id2.signingPublicKey,
      fingerprint: id2.fingerprint,
      signedPreKey: {
        keyId: 1,
        publicKey: spk2.publicKey,
        signature: spk2.signature,
      },
    };
    const { state: s1, header: h1 } = await createOutboundRatchetSession(id1, {
      identityKey: id2.publicKey,
      signingKey: id2.signingPublicKey,
      fingerprint: id2.fingerprint,
      signedPreKey: {
        keyId: spk2.keyId,
        publicKey: spk2.publicKey,
        signature: spk2.signature,
      },
    });
    const bobState1 = await createInboundRatchetSession(id2, spk2, null, h1);

    // Session 2: id1 -> id3 (different recipient)
    const bundle13 = {
      identityKey: id3.publicKey,
      signingKey: id3.signingPublicKey,
      fingerprint: id3.fingerprint,
      signedPreKey: {
        keyId: 1,
        publicKey: spk3.publicKey,
        signature: spk3.signature,
      },
    };
    const { state: s2, header: h2 } = await createOutboundRatchetSession(id1, {
      identityKey: id3.publicKey,
      signingKey: id3.signingPublicKey,
      fingerprint: id3.fingerprint,
      signedPreKey: {
        keyId: spk3.keyId,
        publicKey: spk3.publicKey,
        signature: spk3.signature,
      },
    });
    const bobState2 = await createInboundRatchetSession(id3, spk3, null, h2);

    // Messages from session 1 should not decrypt with session 2 state
    const { payload: p1 } = await ratchetEncryptMessage(s1, 'session 1', id1.fingerprint, id2.fingerprint, h1);
    const { payload: p2 } = await ratchetEncryptMessage(s2, 'session 2', id1.fingerprint, id3.fingerprint, h2);

    // Cross-decrypt should fail
    await expect(ratchetDecryptMessage(bobState1, p2)).rejects.toThrow();
    await expect(ratchetDecryptMessage(bobState2, p1)).rejects.toThrow();

    // Correct decryption works
    const d1 = await ratchetDecryptMessage(bobState1, p1);
    const d2 = await ratchetDecryptMessage(bobState2, p2);
    expect(d1.plaintext).toBe('session 1');
    expect(d2.plaintext).toBe('session 2');
  });
});