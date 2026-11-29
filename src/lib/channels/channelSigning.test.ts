/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import { deriveIdentityFromMnemonic, verifyIdentitySignature } from '../crypto/identity';
import {
  channelSubscribeMessage,
  createChannelCertificate,
  signChannelSubscribe,
  signChannelEpoch,
  signChannelRequest,
  verifyChannelCertificate,
  verifyChannelEpoch,
} from './channelSigning';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const OTHER_MNEMONIC =
  'legal winner thank year wave sausage worth useful legal winner thank yellow';

const identity = deriveIdentityFromMnemonic(MNEMONIC);
const otherIdentity = deriveIdentityFromMnemonic(OTHER_MNEMONIC);

const CHANNEL_ID = 'channel-1';

describe('channel certificates', () => {
  it('creates a certificate whose owner chain verifies', () => {
    const certificate = createChannelCertificate(identity, CHANNEL_ID);

    expect(certificate.ownerFp).toBe(identity.fingerprint);
    expect(certificate.ownerSigningPub).toBe(identity.signingPublicKey);
    expect(verifyChannelCertificate(certificate)).toBe(true);
  });

  it('rejects a certificate re-signed by someone else', () => {
    const certificate = createChannelCertificate(identity, CHANNEL_ID);
    const forged = { ...certificate, ownerFp: otherIdentity.fingerprint };

    expect(verifyChannelCertificate(forged)).toBe(false);
  });

  it('rejects a swapped channel signing key', () => {
    const certificate = createChannelCertificate(identity, CHANNEL_ID);
    const otherCertificate = createChannelCertificate(identity, 'channel-2');

    expect(
      verifyChannelCertificate({ ...certificate, signingPub: otherCertificate.signingPub }),
    ).toBe(false);
  });

  it('rejects a certificate for a different channel id', () => {
    const certificate = createChannelCertificate(identity, CHANNEL_ID);

    expect(verifyChannelCertificate({ ...certificate, ch: 'channel-2' })).toBe(false);
  });
});

describe('channel epoch metadata', () => {
  it('signs and verifies an epoch', () => {
    const meta = signChannelEpoch(identity, CHANNEL_ID, 2, 1000);
    const signingPub = createChannelCertificate(identity, CHANNEL_ID).signingPub;

    expect(verifyChannelEpoch(meta, signingPub)).toBe(true);
    expect(verifyChannelEpoch(meta, signingPub, 3)).toBe(false);
  });

  it('rejects tampered epoch fields and another channel key', () => {
    const meta = signChannelEpoch(identity, CHANNEL_ID, 2, 1000);
    const signingPub = createChannelCertificate(identity, CHANNEL_ID).signingPub;
    const otherSigningPub = createChannelCertificate(otherIdentity, CHANNEL_ID).signingPub;

    expect(verifyChannelEpoch({ ...meta, e: 3 }, signingPub)).toBe(false);
    expect(verifyChannelEpoch({ ...meta, issuedAt: 1001 }, signingPub)).toBe(false);
    expect(verifyChannelEpoch(meta, otherSigningPub)).toBe(false);
  });
});

describe('channel subscribe proof', () => {
  const x25519Pub = identity.publicKey;

  it('signs the fingerprint, encryption key and plan with the identity key', () => {
    const proof = signChannelSubscribe(identity, CHANNEL_ID, x25519Pub, '30d', {
      ts: 1000,
      nonce: 'abcdef0123456789',
    });

    expect(proof.signingPub).toBe(identity.signingPublicKey);
    expect(proof.ts).toBe(1000);
    expect(proof.nonce).toBe('abcdef0123456789');
    expect(
      verifyIdentitySignature(
        proof.signingPub,
        channelSubscribeMessage({
          ch: CHANNEL_ID,
          fp: identity.fingerprint,
          x25519Pub,
          plan: '30d',
          ts: 1000,
          nonce: 'abcdef0123456789',
        }),
        proof.sig,
      ),
    ).toBe(true);
  });

  it('binds the plan and the encryption key', () => {
    const base = signChannelSubscribe(identity, CHANNEL_ID, x25519Pub, '30d', {
      ts: 1000,
      nonce: 'abcdef0123456789',
    });

    expect(
      verifyIdentitySignature(
        base.signingPub,
        channelSubscribeMessage({
          ch: CHANNEL_ID,
          fp: identity.fingerprint,
          x25519Pub,
          plan: '365d',
          ts: 1000,
          nonce: 'abcdef0123456789',
        }),
        base.sig,
      ),
    ).toBe(false);
    expect(
      verifyIdentitySignature(
        base.signingPub,
        channelSubscribeMessage({
          ch: CHANNEL_ID,
          fp: identity.fingerprint,
          x25519Pub: otherIdentity.publicKey,
          plan: '30d',
          ts: 1000,
          nonce: 'abcdef0123456789',
        }),
        base.sig,
      ),
    ).toBe(false);
  });
});

describe('channel author requests', () => {
  it('signs method, path and body with a fresh nonce', async () => {
    const first = await signChannelRequest(identity, CHANNEL_ID, {
      method: 'PUT',
      path: '/api/channels/channel-1/meta',
      body: '{"access":"paid"}',
    });
    const second = await signChannelRequest(identity, CHANNEL_ID, {
      method: 'PUT',
      path: '/api/channels/channel-1/meta',
      body: '{"access":"paid"}',
    });

    expect(first['X-Nova-Channel-Nonce']).not.toBe(second['X-Nova-Channel-Nonce']);
    expect(first['X-Nova-Channel-Sig']).not.toBe(second['X-Nova-Channel-Sig']);
    expect(first['X-Nova-Channel-Pub']).toBe(
      createChannelCertificate(identity, CHANNEL_ID).signingPub,
    );
  });

  it('signs a different body differently', async () => {
    const a = await signChannelRequest(identity, CHANNEL_ID, {
      method: 'POST',
      path: '/api/channels/channel-1/revoke',
      body: '{"fp":"nova_pk_a"}',
    });
    const b = await signChannelRequest(identity, CHANNEL_ID, {
      method: 'POST',
      path: '/api/channels/channel-1/revoke',
      body: '{"fp":"nova_pk_b"}',
    });

    expect(a['X-Nova-Channel-Sig']).not.toBe(b['X-Nova-Channel-Sig']);
  });
});
