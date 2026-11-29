/// <reference types="vitest/globals" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChannelPost } from '../../types/messenger';
import { deriveIdentityFromMnemonic } from '../crypto/identity';
import { deriveChannelEpochKey, sealChannelPost } from './channelCrypto';
import { createChannelCertificate } from './channelSigning';
import { loadPaidChannelFeed } from './paidChannelFeed';

const AUTHOR_MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const OTHER_MNEMONIC =
  'legal winner thank year wave sausage worth useful legal winner thank yellow';
const author = deriveIdentityFromMnemonic(AUTHOR_MNEMONIC);
const _other = deriveIdentityFromMnemonic(OTHER_MNEMONIC);

const CHANNEL_ID = 'chan-feed-1';
const certificate = createChannelCertificate(author, CHANNEL_ID);
const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);

function plainPost(id: string, createdAt: number): ChannelPost {
  return {
    id,
    channelId: CHANNEL_ID,
    time: '12:00',
    dateKey: 28,
    title: `Title ${id}`,
    text: `Secret body ${id}`,
    commentsCount: 0,
    reactions: [],
    createdAt,
    authorName: 'Author',
  };
}

let serverPosts: ChannelPost[] = [];

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function installFetch(options: { certificateOverride?: unknown } = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/posts')) {
        return json({ ok: true, posts: serverPosts, currentEpoch: 1, access: 'paid' });
      }
      if (url.endsWith(`/api/channels/${CHANNEL_ID}`)) {
        return json({
          ok: true,
          channel: {
            ch: CHANNEL_ID,
            certificate: options.certificateOverride ?? certificate,
            access: 'paid',
            pricePlans: [],
            preview: null,
            currentEpoch: 1,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      return json({ ok: false, reason: `unexpected ${url}` });
    }),
  );
}

async function sealed(id: string, epoch = 1, createdAt = NOW): Promise<ChannelPost> {
  return sealChannelPost(author, CHANNEL_ID, plainPost(id, createdAt), epoch);
}

describe('paid channel feed', () => {
  beforeEach(async () => {
    serverPosts = [await sealed('post-1')];
    await installFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('decrypts server posts with the unwrapped epoch key, newest first', async () => {
    serverPosts = [await sealed('post-old', 1, NOW - 60_000), await sealed('post-1')];
    const epochKey = deriveChannelEpochKey(author, CHANNEL_ID, 1);
    const feed = await loadPaidChannelFeed({
      channelId: CHANNEL_ID,
      token: 'CH1.payload.sig',
      unlockEpoch: async () => epochKey,
    });

    expect(feed.channel.certificate.signingPub).toBe(certificate.signingPub);
    expect(feed.unreadable).toBe(0);
    expect(feed.posts.map((post) => post.id)).toEqual(['post-1', 'post-old']);
    expect(feed.posts[0].title).toBe('Title post-1');
    expect(feed.posts[0].text).toBe('Secret body post-1');
    expect(feed.posts[0].enc).toBeUndefined();
  });

  it('drops records it cannot decrypt and counts them', async () => {
    serverPosts = [await sealed('post-1'), await sealed('post-2', 2)];
    const epochKey = deriveChannelEpochKey(author, CHANNEL_ID, 1);

    const feed = await loadPaidChannelFeed({
      channelId: CHANNEL_ID,
      token: 'CH1.payload.sig',
      unlockEpoch: async (epoch) => (epoch === 1 ? epochKey : null),
    });

    expect(feed.posts.map((post) => post.id)).toEqual(['post-1']);
    expect(feed.unreadable).toBe(1);
  });

  it('does not open an epoch-1 post with the epoch-2 key', async () => {
    serverPosts = [await sealed('post-1', 1), await sealed('post-2', 2)];
    const epochKey = deriveChannelEpochKey(author, CHANNEL_ID, 2);

    const feed = await loadPaidChannelFeed({
      channelId: CHANNEL_ID,
      token: 'CH1.payload.sig',
      unlockEpoch: async () => epochKey,
    });

    // post-1 was sealed with the epoch-1 key, so the epoch-2 key must not open it.
    expect(feed.posts.map((post) => post.id)).toEqual(['post-2']);
    expect(feed.unreadable).toBe(1);
  });

  it('rejects a channel with an invalid certificate', async () => {
    await installFetch({
      certificateOverride: { ...certificate, ownerFp: `nova_pk_${'b'.repeat(64)}` },
    });

    await expect(
      loadPaidChannelFeed({
        channelId: CHANNEL_ID,
        token: 'CH1.payload.sig',
        unlockEpoch: async () => deriveChannelEpochKey(author, CHANNEL_ID, 1),
      }),
    ).rejects.toThrow('Invalid channel certificate');
  });
});
