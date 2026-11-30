/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChannelScreen } from './ChannelScreen';
import type { ChannelInfo, ChannelPost } from '../types/messenger';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: unknown) => {
      if (typeof options === 'string') return options;
      if (options && typeof options === 'object' && 'defaultValue' in options) {
        return String((options as { defaultValue: unknown }).defaultValue);
      }
      return key;
    },
    language: 'en',
  }),
}));

vi.mock('../hooks/usePremium', () => ({
  usePremium: () => ({
    premium: false,
    loading: false,
    checkout: vi.fn(),
    canUse: () => false,
    freeDaysRemaining: () => 0,
    minSubscriptionCost: 390,
  }),
}));

const accessState = vi.hoisted(() => ({
  status: 'active' as 'none' | 'pending_grant' | 'active' | 'expired' | 'revoked',
  token: 'CH1.payload.sig' as string | null,
}));

vi.mock('../hooks/useChannelAccess', () => ({
  useChannelAccess: () => ({
    status: accessState.status,
    expiresAt: Date.now() + 86_400_000,
    epoch: 2,
    token: accessState.token,
    hasAccess: accessState.status === 'active',
    busy: false,
    error: null,
    requestAccess: vi.fn(async () => undefined),
    requestCheckout: vi.fn(async () => undefined),
    refresh: vi.fn(async () => undefined),
    unlockEpoch: vi.fn(async () => new Uint8Array(32)),
  }),
}));

const feedState = vi.hoisted(() => ({
  posts: [] as ChannelPost[],
  loading: false,
  error: null as string | null,
  refresh: vi.fn(),
}));

vi.mock('../hooks/useChannelFeed', () => ({
  useChannelFeed: () => ({
    posts: feedState.posts,
    loading: feedState.loading,
    error: feedState.error,
    unreadable: 0,
    refresh: feedState.refresh,
  }),
}));

const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);

const channel: ChannelInfo = {
  id: 'subscriber-channel',
  name: 'Subscriber channel',
  subscribers: 100,
  createdAt: NOW - 86_400_000,
  isOwned: false,
  visibility: 'public',
  access: 'paid',
  pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
};

function localPost(id: string, title: string): ChannelPost {
  return {
    id,
    time: '11:00',
    dateKey: 28,
    title,
    text: `${title} body`,
    commentsCount: 0,
    reactions: [],
    channelId: channel.id,
    createdAt: NOW - 60_000,
  };
}

function serverPost(id: string, title: string): ChannelPost {
  return {
    id,
    time: '12:00',
    dateKey: 28,
    title,
    text: `${title} body`,
    commentsCount: 0,
    reactions: [],
    channelId: channel.id,
    createdAt: NOW,
  };
}

function renderChannel(target: ChannelInfo = channel) {
  return render(
    <ChannelScreen
      onBack={() => {}}
      channelId={target.id}
      channels={[target]}
      posts={[localPost('local-1', 'Local post')]}
      now={NOW}
    />,
  );
}

describe('ChannelScreen server feed', () => {
  beforeEach(() => {
    accessState.status = 'active';
    accessState.token = 'CH1.payload.sig';
    feedState.posts = [serverPost('server-1', 'Decrypted server post')];
    feedState.loading = false;
    feedState.error = null;
    feedState.refresh.mockClear();
  });

  it('renders decrypted server posts instead of local ones', () => {
    renderChannel();

    expect(screen.getByText('Decrypted server post')).toBeInTheDocument();
    expect(screen.getByText('Decrypted server post body')).toBeInTheDocument();
    expect(screen.queryByText('Local post')).not.toBeInTheDocument();
    expect(screen.queryByTestId('paid-channel-paywall')).not.toBeInTheDocument();
  });

  it('shows a loading state while the ciphertext is fetched', () => {
    feedState.posts = [];
    feedState.loading = true;

    renderChannel();

    expect(screen.getByText('Loading posts...')).toBeInTheDocument();
  });

  it('shows the key/fetch error with a retry that refetches', () => {
    feedState.posts = [];
    feedState.error = 'could not open the key envelope';

    renderChannel();

    expect(screen.getByText('Could not load posts')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(feedState.refresh).toHaveBeenCalledTimes(1);
  });

  it('keeps local posts for a free channel', () => {
    renderChannel({ ...channel, access: 'free' });

    expect(screen.getByText('Local post')).toBeInTheDocument();
    expect(screen.queryByText('Decrypted server post')).not.toBeInTheDocument();
  });

  it('keeps local posts for the owner of the channel', () => {
    renderChannel({ ...channel, isOwned: true });

    expect(screen.getByText('Local post')).toBeInTheDocument();
    expect(screen.queryByText('Decrypted server post')).not.toBeInTheDocument();
  });
});
