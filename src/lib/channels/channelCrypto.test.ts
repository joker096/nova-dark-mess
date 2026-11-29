/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import type { ChannelPost } from '../../types/messenger';
import { deriveIdentityFromMnemonic, type UserIdentity } from '../crypto/identity';
import {
  INITIAL_CHANNEL_EPOCH,
  canSealChannelPosts,
  deriveChannelEpochKey,
  deriveChannelSigningKey,
  isSealedChannelPost,
  openChannelPost,
  openChannelPosts,
  sealChannelPost,
  sealOwnedChannelPosts,
} from './channelCrypto';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const OTHER_MNEMONIC =
  'legal winner thank year wave sausage worth useful legal winner thank yellow';

const identity = deriveIdentityFromMnemonic(MNEMONIC);
const otherIdentity = deriveIdentityFromMnemonic(OTHER_MNEMONIC);

const NOW = new Date(2026, 10, 28, 12, 0, 0).getTime();

function makePost(overrides: Partial<ChannelPost> = {}): ChannelPost {
  return {
    id: 'post-1',
    channelId: 'channel-1',
    time: '12:00',
    dateKey: 28,
    title: 'Paid post',
    text: 'Secret text that must not reach localStorage',
    commentsCount: 1,
    comments: [
      { id: 'comment-1', postId: 'post-1', text: 'Secret comment', authorName: 'Me', createdAt: NOW },
    ],
    reactions: [{ emoji: '❤️', count: 2 }],
    createdAt: NOW,
    authorName: 'Author',
    ...overrides,
  };
}

describe('channel crypto - keys', () => {
  it('derives a deterministic per-channel signing key', () => {
    const first = deriveChannelSigningKey(identity, 'channel-1');
    const second = deriveChannelSigningKey(identity, 'channel-1');
    const otherChannel = deriveChannelSigningKey(identity, 'channel-2');

    expect(first.publicKey).toBe(second.publicKey);
    expect(first.publicKey).not.toBe(otherChannel.publicKey);
  });

  it('derives different keys for different identities', () => {
    expect(deriveChannelSigningKey(identity, 'channel-1').publicKey).not.toBe(
      deriveChannelSigningKey(otherIdentity, 'channel-1').publicKey,
    );
  });

  it('separates epoch keys per epoch and channel', () => {
    const epoch1 = deriveChannelEpochKey(identity, 'channel-1', 1);
    const epoch2 = deriveChannelEpochKey(identity, 'channel-1', 2);
    const otherChannel = deriveChannelEpochKey(identity, 'channel-2', 1);

    expect(Array.from(epoch1)).not.toEqual(Array.from(epoch2));
    expect(Array.from(epoch1)).not.toEqual(Array.from(otherChannel));
  });

  it('rejects identities that cannot derive channel keys', () => {
    expect(canSealChannelPosts({ fingerprint: 'test-fingerprint' })).toBe(false);
    expect(canSealChannelPosts(null)).toBe(false);
    expect(canSealChannelPosts(identity)).toBe(true);
  });
});

describe('channel crypto - post sealing', () => {
  it('round-trips the payload and keeps plaintext out of the record', async () => {
    const post = makePost();
    const sealed = await sealChannelPost(identity, 'channel-1', post);

    expect(isSealedChannelPost(sealed)).toBe(true);
    expect(sealed.e).toBe(INITIAL_CHANNEL_EPOCH);
    expect(sealed.title).toBe('');
    expect(sealed.text).toBe('');
    expect(JSON.stringify(sealed)).not.toContain('Secret text');
    expect(JSON.stringify(sealed)).not.toContain('Secret comment');

    const opened = await openChannelPost(identity, sealed);
    expect(opened?.title).toBe('Paid post');
    expect(opened?.text).toBe('Secret text that must not reach localStorage');
    expect(opened?.comments?.[0].text).toBe('Secret comment');
    expect(opened?.enc).toBeUndefined();
    expect(opened?.sig).toBeUndefined();
  });

  it('keeps open metadata readable without the key', async () => {
    const sealed = await sealChannelPost(identity, 'channel-1', makePost());

    expect(sealed.id).toBe('post-1');
    expect(sealed.createdAt).toBe(NOW);
    expect(sealed.reactions).toEqual([{ emoji: '❤️', count: 2 }]);
    expect(sealed.commentsCount).toBe(1);
  });

  it('does not open a record sealed for another identity', async () => {
    const sealed = await sealChannelPost(identity, 'channel-1', makePost());

    expect(await openChannelPost(otherIdentity, sealed)).toBeNull();
  });

  it('rejects tampered ciphertext, signature and channel id', async () => {
    const sealed = await sealChannelPost(identity, 'channel-1', makePost());

    const badCiphertext = { ...sealed, enc: { ...sealed.enc, ct: sealed.enc.ct.slice(0, -4) + 'AAAA' } };
    const badSignature = { ...sealed, sig: sealed.sig.slice(0, -4) + 'AAAA' };
    const badSigningKey = {
      ...sealed,
      signingPub: deriveChannelSigningKey(identity, 'channel-2').publicKey,
    };
    const otherChannel = { ...sealed, channelId: 'channel-2' };

    expect(await openChannelPost(identity, badCiphertext)).toBeNull();
    expect(await openChannelPost(identity, badSignature)).toBeNull();
    expect(await openChannelPost(identity, badSigningKey)).toBeNull();
    expect(await openChannelPost(identity, otherChannel)).toBeNull();
  });

  it('binds the creation time through the additional data', async () => {
    const sealed = await sealChannelPost(identity, 'channel-1', makePost());
    const shifted = { ...sealed, createdAt: NOW + 1000 };

    expect(await openChannelPost(identity, shifted)).toBeNull();
  });

  it('does not let an epoch key read a post of another epoch', async () => {
    const sealed = await sealChannelPost(identity, 'channel-1', makePost(), 1);
    const forged = { ...sealed, e: 2 };

    expect(await openChannelPost(identity, forged)).toBeNull();
  });

  it('leaves plaintext posts of non-owned channels untouched', async () => {
    const plain = makePost({ channelId: 'kyiv-channel' });
    const sealedPosts = await sealOwnedChannelPosts([plain], new Set(['channel-1']), identity);

    expect(sealedPosts[0]).toBe(plain);
    expect(isSealedChannelPost(sealedPosts[0])).toBe(false);
  });

  it('seals every post of an owned channel and opens them back', async () => {
    const posts = [
      makePost({ id: 'post-1' }),
      makePost({ id: 'post-2', title: 'Second', text: 'Another secret' }),
      makePost({ id: 'post-3', channelId: 'kyiv-channel', text: 'Public mock post' }),
    ];

    const sealed = await sealOwnedChannelPosts(posts, new Set(['channel-1']), identity);
    expect(sealed.filter(isSealedChannelPost)).toHaveLength(2);
    expect(JSON.stringify(sealed)).not.toContain('Another secret');
    expect(sealed[2].text).toBe('Public mock post');

    const opened = await openChannelPosts(sealed, identity);
    expect(opened[0].text).toBe('Secret text that must not reach localStorage');
    expect(opened[1].text).toBe('Another secret');
    expect(opened[2].text).toBe('Public mock post');
    expect(opened.some(isSealedChannelPost)).toBe(false);
  });

  it('seals each owned channel with its current epoch', async () => {
    const sealed = await sealOwnedChannelPosts(
      [makePost({ id: 'epoch-post' })],
      new Set(['channel-1']),
      identity,
      new Map([['channel-1', 4]]),
    );

    expect(isSealedChannelPost(sealed[0])).toBe(true);
    expect(sealed[0].e).toBe(4);
    expect((await openChannelPost(identity, sealed[0]))?.text).toBe(
      'Secret text that must not reach localStorage',
    );
  });

  it('returns an unreadable sealed record as-is when batch-opening', async () => {
    const sealed = await sealChannelPost(identity, 'channel-1', makePost());
    const opened = await openChannelPosts([sealed], otherIdentity as UserIdentity);

    expect(isSealedChannelPost(opened[0])).toBe(true);
  });
});
