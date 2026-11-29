/// <reference types="vitest/globals" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChannelPost } from '../../types/messenger';
import { deriveIdentityFromMnemonic } from '../crypto/identity';
import { isSealedChannelPost } from './channelCrypto';
import { publishOwnedChannelPosts, resetOwnedChannelSync } from './ownedChannelPublisher';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const identity = deriveIdentityFromMnemonic(MNEMONIC);
const CHANNEL_ID = 'chan-publish-1';
const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);

interface Call {
  url: string;
  method: string;
  body: { posts?: ChannelPost[] } | null;
}

let calls: Call[] = [];

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function post(id: string, text: string): ChannelPost {
  return {
    id,
    channelId: CHANNEL_ID,
    time: '12:00',
    dateKey: 28,
    title: `Title ${id}`,
    text,
    commentsCount: 0,
    reactions: [],
    createdAt: NOW,
    authorName: 'Author',
  };
}

function uploads(): Call[] {
  return calls.filter((call) => call.method === 'PUT');
}

function deletes(): Call[] {
  return calls.filter((call) => call.method === 'DELETE');
}

describe('owned channel publisher', () => {
  beforeEach(() => {
    resetOwnedChannelSync();
    calls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = String(input);
        const method = (init.method || 'GET').toUpperCase();
        const body = init.body ? (JSON.parse(String(init.body)) as { posts?: ChannelPost[] }) : null;
        calls.push({ url, method, body });
        if (method === 'PUT' && url.includes('/posts')) {
          return json({ ok: true, stored: body?.posts?.length ?? 0, rejected: [] });
        }
        if (method === 'DELETE') return json({ ok: true });
        return json({ ok: false, reason: `unexpected ${method} ${url}` });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uploads sealed posts and does not re-upload unchanged content', async () => {
    const posts = [post('post-1', 'First'), post('post-2', 'Second')];

    const first = await publishOwnedChannelPosts(identity, CHANNEL_ID, posts);
    expect(first).toMatchObject({ uploaded: 2, deleted: 0, rejected: 0 });
    expect(uploads()).toHaveLength(1);
    const sent = uploads()[0].body?.posts ?? [];
    expect(sent).toHaveLength(2);
    expect(sent.every(isSealedChannelPost)).toBe(true);
    expect(sent.every((entry) => entry.text === '' && entry.title === '')).toBe(true);
    expect(JSON.stringify(sent)).not.toContain('First');

    const second = await publishOwnedChannelPosts(identity, CHANNEL_ID, posts);
    expect(second.uploaded).toBe(0);
    expect(uploads()).toHaveLength(1);
  });

  it('seals uploaded posts with the channel epoch at publish time', async () => {
    await publishOwnedChannelPosts(identity, CHANNEL_ID, [post('post-1', 'First')], 5);

    const sent = uploads()[0].body?.posts ?? [];
    expect(sent).toHaveLength(1);
    expect(sent[0].e).toBe(5);
  });

  it('re-uploads only an edited post', async () => {
    const posts = [post('post-1', 'First'), post('post-2', 'Second')];
    await publishOwnedChannelPosts(identity, CHANNEL_ID, posts);

    const edited = [posts[0], { ...posts[1], text: 'Second, edited' }];
    const result = await publishOwnedChannelPosts(identity, CHANNEL_ID, edited);

    expect(result.uploaded).toBe(1);
    expect(uploads()).toHaveLength(2);
    expect(uploads()[1].body?.posts).toHaveLength(1);
  });

  it('deletes posts missing from the new snapshot', async () => {
    const posts = [post('post-1', 'First'), post('post-2', 'Second')];
    await publishOwnedChannelPosts(identity, CHANNEL_ID, posts);

    const result = await publishOwnedChannelPosts(identity, CHANNEL_ID, [posts[0]]);

    expect(result.deleted).toBe(1);
    expect(deletes()).toHaveLength(1);
    expect(deletes()[0].url).toContain('/posts/post-2');

    // The deletion is not repeated on the next unchanged pass.
    const again = await publishOwnedChannelPosts(identity, CHANNEL_ID, [posts[0]]);
    expect(again.deleted).toBe(0);
    expect(deletes()).toHaveLength(1);
  });

  it('does nothing without a usable identity', async () => {
    const result = await publishOwnedChannelPosts(
      { fingerprint: 'test-fingerprint' },
      CHANNEL_ID,
      [post('post-1', 'First')],
    );

    expect(result).toMatchObject({ uploaded: 0, deleted: 0, rejected: 0 });
    expect(calls).toHaveLength(0);
  });
});
