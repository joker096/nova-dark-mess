/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChannelScreen } from './ChannelScreen';
import type { ChannelInfo, ChannelPost } from '../types/messenger';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: unknown) => {
      if (typeof options === 'string') return options;
      if (options && typeof options === 'object') {
        const values = options as Record<string, unknown>;
        const template = 'defaultValue' in values ? String(values.defaultValue) : key;
        return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name] ?? ''));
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
  status: 'none' as 'none' | 'pending_grant' | 'active' | 'expired' | 'revoked',
  busy: false,
  error: null as string | null,
  expiresAt: null as number | null,
  requestAccess: vi.fn(async () => undefined),
  requestCheckout: vi.fn(async () => undefined),
  refresh: vi.fn(async () => undefined),
  unlockEpoch: vi.fn(async () => null),
}));

vi.mock('../hooks/useChannelAccess', () => ({
  useChannelAccess: () => ({
    status: accessState.status,
    expiresAt: accessState.expiresAt,
    epoch: null,
    token: accessState.status === 'active' ? 'CH1.payload.sig' : null,
    hasAccess: accessState.status === 'active',
    busy: accessState.busy,
    error: accessState.error,
    requestAccess: accessState.requestAccess,
    requestCheckout: accessState.requestCheckout,
    refresh: accessState.refresh,
    unlockEpoch: accessState.unlockEpoch,
  }),
}));

const grantHolder = vi.hoisted(() => ({
  value: {
    running: false,
    lastRunAt: null as number | null,
    lastGranted: 0 as number,
    lastError: null as string | null,
    entries: [] as Array<{
      channelId: string;
      result?: {
        channelId: string;
        epoch: number | null;
        skipped: boolean;
        pending: number;
        targets: number;
        granted: number;
        failed: unknown[];
        rejected: unknown[];
      };
      error?: string;
    }>,
  },
}));

vi.mock('../hooks/useChannelGrantDaemon', () => ({
  useGrantDaemonStatus: () => grantHolder.value,
}));

const feedPostsHolder = vi.hoisted(() => ({ value: [] as ChannelPost[] }));

vi.mock('../hooks/useChannelFeed', () => ({
  useChannelFeed: () => ({
    posts: feedPostsHolder.value,
    loading: false,
    error: null,
    unreadable: 0,
    refresh: vi.fn(),
  }),
}));

const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);

const paidChannel: ChannelInfo = {
  id: 'paid-channel',
  name: 'Subscriber channel',
  subscribers: 500,
  createdAt: NOW - 30 * 24 * 60 * 60 * 1000,
  isOwned: false,
  visibility: 'public',
  access: 'paid',
  pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
};

const posts: ChannelPost[] = [
  {
    id: 'post-1',
    time: '12:00',
    dateKey: 28,
    title: 'Free preview title',
    text: 'Free preview body',
    commentsCount: 0,
    reactions: [],
    channelId: paidChannel.id,
    createdAt: NOW,
  },
  {
    id: 'post-2',
    time: '11:00',
    dateKey: 28,
    title: 'Locked title',
    text: 'Locked body',
    commentsCount: 0,
    reactions: [],
    channelId: paidChannel.id,
    createdAt: NOW - 60_000,
  },
  {
    id: 'post-3',
    time: '10:00',
    dateKey: 28,
    title: 'Another locked title',
    text: 'Another locked body',
    commentsCount: 0,
    reactions: [],
    channelId: paidChannel.id,
    createdAt: NOW - 120_000,
  },
];

function renderChannel(channel: ChannelInfo = paidChannel) {
  feedPostsHolder.value = accessState.status === 'active' ? posts : [];
  return render(
    <ChannelScreen
      onBack={() => {}}
      channelId={channel.id}
      channels={[channel]}
      posts={posts}
      now={NOW}
    />,
  );
}

describe('ChannelScreen paid channel paywall', () => {
  beforeEach(() => {
    localStorage.clear();
    accessState.status = 'none';
    accessState.busy = false;
    accessState.error = null;
    accessState.expiresAt = null;
    accessState.requestAccess.mockClear();
    accessState.refresh.mockClear();
    feedPostsHolder.value = [];
    grantHolder.value = {
      running: false,
      lastRunAt: null,
      lastGranted: 0,
      lastError: null,
      entries: [],
    };
  });

  it('locks everything but the newest post and shows the paywall', () => {
    renderChannel();

    expect(screen.getByTestId('paid-channel-paywall')).toBeInTheDocument();
    expect(screen.getByText('Paid channel')).toBeInTheDocument();
    expect(screen.getByText('Subscriber channel')).toBeInTheDocument();
    expect(screen.getByText('Free preview title')).toBeInTheDocument();
    expect(screen.getByText('Free preview body')).toBeInTheDocument();
    expect(screen.queryByText('Locked title')).not.toBeInTheDocument();
    expect(screen.queryByText('Locked body')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('locked-channel-post')).toHaveLength(2);
    expect(screen.getAllByText('This post is for subscribers')).toHaveLength(2);
  });

  it('unlocks the whole feed for an active subscriber', () => {
    accessState.status = 'active';
    accessState.expiresAt = NOW + 86_400_000;

    renderChannel();

    expect(screen.queryByTestId('paid-channel-paywall')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId('locked-channel-post')).toHaveLength(0);
    expect(screen.getByText('Locked title')).toBeInTheDocument();
    expect(screen.getByText('Another locked body')).toBeInTheDocument();
  });

  it('shows the pending state and re-checks the entitlement', () => {
    accessState.status = 'pending_grant';
    renderChannel();

    expect(screen.getByText('Waiting for the author')).toBeInTheDocument();
    const check = screen.getByRole('button', { name: 'Check again' });
    fireEvent.click(check);
    expect(accessState.refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Request access' })).not.toBeInTheDocument();
    expect(screen.getAllByTestId('locked-channel-post')).toHaveLength(2);
  });

  it('offers a renewal after expiry', () => {
    accessState.status = 'expired';
    renderChannel();

    expect(screen.getByText('Subscription expired')).toBeInTheDocument();
    const renew = screen.getByRole('button', { name: 'Renew access' });
    fireEvent.click(renew);
    expect(accessState.requestAccess).toHaveBeenCalledTimes(1);
  });

  it('requests access from the empty state and surfaces hook errors', () => {
    accessState.error = 'network: unreachable';
    renderChannel();

    fireEvent.click(screen.getByRole('button', { name: 'Request access' }));
    expect(accessState.requestAccess).toHaveBeenCalledTimes(1);
    expect(screen.getByText('network: unreachable')).toBeInTheDocument();
  });

  it('shows a revoked channel without actionable buttons', () => {
    accessState.status = 'revoked';
    renderChannel();

    expect(screen.getByText('Access revoked')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request access' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check again' })).not.toBeInTheDocument();
  });

  it('never shows the paywall to the channel owner', () => {
    renderChannel({ ...paidChannel, isOwned: true });

    expect(screen.queryByTestId('paid-channel-paywall')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId('locked-channel-post')).toHaveLength(0);
    expect(screen.getByText('Locked title')).toBeInTheDocument();
  });

  it('shows the owner the awaiting-key count and grant daemon status', () => {
    grantHolder.value = {
      running: false,
      lastRunAt: new Date(2026, 10, 28, 12, 5, 0).getTime(),
      lastGranted: 1,
      lastError: null,
      entries: [
        {
          channelId: paidChannel.id,
          result: {
            channelId: paidChannel.id,
            epoch: 1,
            skipped: false,
            pending: 2,
            targets: 3,
            granted: 1,
            failed: [],
            rejected: [],
          },
        },
      ],
    };
    renderChannel({ ...paidChannel, isOwned: true });

    expect(screen.getByTestId('channel-grant-pending')).toHaveTextContent('2 awaiting key');
    expect(screen.getByTestId('channel-grant-daemon')).toHaveTextContent('Daemon active');
    expect(screen.getByText('1 granted')).toBeInTheDocument();
    expect(screen.getByText('Checked at 12:05 PM')).toBeInTheDocument();
  });

  it('does not show the grant panel to subscribers', () => {
    renderChannel();

    expect(screen.queryByTestId('channel-grant-status')).not.toBeInTheDocument();
  });

  it('leaves free channels untouched', () => {
    renderChannel({ ...paidChannel, access: 'free', pricePlans: [] });

    expect(screen.queryByTestId('paid-channel-paywall')).not.toBeInTheDocument();
    expect(screen.getByText('Locked title')).toBeInTheDocument();
  });
});
