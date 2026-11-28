/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import { bufferToBase64 } from '../crypto/aes';
import { deriveIdentityFromMnemonic } from '../crypto/identity';
import { deriveChannelEpochKey, deriveChannelSigningKey } from './channelCrypto';
import { unwrapEpochKey, wrapEpochKey } from './channelEnvelopes';

const AUTHOR_MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const SUBSCRIBER_MNEMONIC =
  'legal winner thank year wave sausage worth useful legal winner thank yellow';
const STRANGER_MNEMONIC =
  'zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong';

const author = deriveIdentityFromMnemonic(AUTHOR_MNEMONIC);
const subscriber = deriveIdentityFromMnemonic(SUBSCRIBER_MNEMONIC);
const stranger = deriveIdentityFromMnemonic(STRANGER_MNEMONIC);

const CHANNEL_ID = 'channel-1';
const EPOCH = 3;
const epochKey = deriveChannelEpochKey(author, CHANNEL_ID, EPOCH);
const signingPub = deriveChannelSigningKey(author, CHANNEL_ID).publicKey;

async function makeEnvelope() {
  return wrapEpochKey({
    identity: author,
    channelId: CHANNEL_ID,
    epoch: EPOCH,
    epochKey,
    toFp: subscriber.fingerprint,
    toPublicKey: subscriber.publicKey,
  });
}

describe('channel envelopes', () => {
  it('wraps an epoch key for one subscriber and unwraps it', async () => {
    const envelope = await makeEnvelope();

    expect(envelope.to).toBe(subscriber.fingerprint);
    expect(envelope.e).toBe(EPOCH);
    expect(JSON.stringify(envelope)).not.toContain(bufferToBase64(epochKey));

    const opened = await unwrapEpochKey({ identity: subscriber, envelope, signingPub });
    expect(opened && Array.from(opened)).toEqual(Array.from(epochKey));
  });

  it('keeps the envelope small (fixed-size JSON)', async () => {
    const envelope = await makeEnvelope();
    expect(JSON.stringify(envelope).length).toBeLessThan(1024);
  });

  it('does not open for another subscriber', async () => {
    const envelope = await makeEnvelope();
    expect(await unwrapEpochKey({ identity: stranger, envelope, signingPub })).toBeNull();
  });

  it('rejects a signature from another channel key', async () => {
    const envelope = await makeEnvelope();
    const otherSigningPub = deriveChannelSigningKey(author, 'channel-2').publicKey;
    expect(
      await unwrapEpochKey({ identity: subscriber, envelope, signingPub: otherSigningPub }),
    ).toBeNull();
  });

  it('rejects a tampered recipient, ciphertext or ephemeral key', async () => {
    const envelope = await makeEnvelope();

    expect(
      await unwrapEpochKey({
        identity: subscriber,
        envelope: {
          ...envelope,
          to: `${subscriber.fingerprint.slice(0, -1)}${subscriber.fingerprint.endsWith('0') ? '1' : '0'}`,
        },
        signingPub,
      }),
    ).toBeNull();
    expect(
      await unwrapEpochKey({
        identity: subscriber,
        envelope: { ...envelope, ct: envelope.ct.slice(0, -4) + 'AAAA' },
        signingPub,
      }),
    ).toBeNull();
    expect(
      await unwrapEpochKey({
        identity: subscriber,
        envelope: { ...envelope, eph: envelope.eph.slice(0, -4) + 'AAAA' },
        signingPub,
      }),
    ).toBeNull();
    expect(
      await unwrapEpochKey({
        identity: subscriber,
        envelope: { ...envelope, sig: envelope.sig.slice(0, -4) + 'AAAA' },
        signingPub,
      }),
    ).toBeNull();
  });

  it('does not open an envelope of another epoch', async () => {
    const envelope = await makeEnvelope();
    const otherEpochKey = deriveChannelEpochKey(author, CHANNEL_ID, EPOCH + 1);

    expect(
      await unwrapEpochKey({
        identity: subscriber,
        envelope: { ...envelope, e: EPOCH + 1 },
        signingPub,
      }),
    ).toBeNull();
    expect(otherEpochKey).not.toEqual(epochKey);
  });
});
