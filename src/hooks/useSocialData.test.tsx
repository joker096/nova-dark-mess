/// <reference types="vitest/globals" />

import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChannelInfo, ChannelPost } from '../types/messenger';
import { deriveIdentityFromMnemonic } from '../lib/crypto/identity';
import { CHANNEL_POSTS_STORAGE_KEY, CHANNELS_STORAGE_KEY } from '../lib/social/store';
import { isSealedChannelPost, sealChannelPost } from '../lib/channels/channelCrypto';
import { useSocialData } from './useSocialData';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const identity = deriveIdentityFromMnemonic(MNEMONIC);

// The global test setup mocks a bare fingerprint identity, which cannot derive
// channel keys. This spec needs a real one.
vi.mock('./useSecurity', () => ({
  useSecurity: () => ({ identity: mnemonicIdentity }),
}));

const mnemonicIdentity = identity;

const NOW = new Date(2026, 10, 28, 12, 0, 0).getTime();

const post: ChannelPost = {
  id: 'post-1',
  channelId: 'chan-1',
  time: '12:00',
  dateKey: 28,
  title: 'Paid post',
  text: 'Secret body',
  commentsCount: 0,
  reactions: [],
  createdAt: NOW,
  authorName: 'Author',
};

const ownedChannel: ChannelInfo = {
  id: 'chan-1',
  name: 'Paid channel',
  subscribers: 1,
  createdAt: NOW,
  isOwned: true,
};

function seedStorage(posts: ChannelPost[], channel = ownedChannel): void {
  localStorage.setItem(CHANNELS_STORAGE_KEY, JSON.stringify([channel]));
  localStorage.setItem(CHANNEL_POSTS_STORAGE_KEY, JSON.stringify(posts));
}

describe('useSocialData - encrypted channel posts', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('writes only ciphertext for owned channels and keeps plaintext in memory', async () => {
    seedStorage([post]);

    const { result } = renderHook(() => useSocialData());

    await waitFor(() => {
      const stored = localStorage.getItem(CHANNEL_POSTS_STORAGE_KEY) ?? '';
      expect(stored).toContain('"enc"');
      expect(stored).not.toContain('Secret body');
    });

    expect(result.current.posts).toHaveLength(1);
    expect(result.current.posts[0].text).toBe('Secret body');
    expect(result.current.posts[0].enc).toBeUndefined();
  });

  it('seals new posts with the channel current epoch', async () => {
    seedStorage([post], { ...ownedChannel, keyEpoch: 3 });

    renderHook(() => useSocialData());

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(CHANNEL_POSTS_STORAGE_KEY) ?? '[]');
      expect(stored[0]?.e).toBe(3);
    });
  });

  it('opens sealed posts loaded from storage back into memory', async () => {
    const sealed = await sealChannelPost(identity, 'chan-1', post);
    seedStorage([sealed]);

    const { result } = renderHook(() => useSocialData());

    await waitFor(() => {
      expect(result.current.posts[0]?.text).toBe('Secret body');
    });
    expect(result.current.posts.every((entry) => !isSealedChannelPost(entry))).toBe(true);
  });

  it('leaves posts of channels the user does not own as plaintext', async () => {
    const publicPost = { ...post, channelId: 'kyiv-channel', text: 'Public body' };
    localStorage.setItem(CHANNEL_POSTS_STORAGE_KEY, JSON.stringify([publicPost]));

    const { result } = renderHook(() => useSocialData());

    await waitFor(() => {
      const stored = localStorage.getItem(CHANNEL_POSTS_STORAGE_KEY) ?? '';
      expect(stored).toContain('Public body');
    });
    expect(result.current.posts[0].text).toBe('Public body');
  });
});
