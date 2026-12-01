import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { IconArrowLeft as ArrowLeft, IconSearch as Search, IconShare2 as Share2, IconVolume2 as Volume2, IconVolumeOff as VolumeX, IconPlus as Plus, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconBell as Bell, IconBellOff as BellOff, IconClock as Clock, IconCopy as Copy, IconCheck as Check, IconRadio as Radio, IconMoodPlus as SmilePlus, IconPencil as PenSquare, IconX as X, IconEye as Eye, IconEyeOff as EyeOff, IconLock as Lock, IconBookmark as Bookmark, IconLanguage as Language, IconFlag as Flag, IconCalendar as Calendar, IconPin as Pin, IconMapPinOff as PinOff, IconUsers as Users, IconHeart as Heart, IconZoomIn as ZoomIn, IconZoomOut as ZoomOut, IconDownload as Download, IconMessageShare as MessageShare, IconMessageCircle as MessageCircle, IconTrendingUp as TrendingUp, IconTrendingDown as TrendingDown, IconCurrencyDollar as DollarSign, IconChartBar as BarChart3, IconSelector as ChevronsUpDown, IconDotsVertical as MoreVertical, IconClick as MousePointerClick, IconPlayerPlay as Play, IconTrash as TrashX, IconPhotoVideo as PhotoVideo, IconPhoto as Photo, IconVideo as Video, IconLayoutGrid as Grid, IconLayoutGrid as GridAlt } from '@tabler/icons-react';
import { MOCK_CHANNEL_POSTS } from '../data/mockMessengerData';
import { NovaIconButton, NovaMenu, NovaReactionPill, NovaReactionPicker, Avatar, Typography } from '../lib/ui';
import { isSubscribed, setSubscribed, isNotificationsEnabled, setNotificationsEnabledForChannel } from '../lib/social/channelSubscriptions';
import { buildDeepLink } from '../lib/network/deepLinks';
import { formatCount } from '../lib/ui';
import type {
  ChannelDraft,
  ChannelInfo,
  ChannelPost,
  ChannelPostDraft} from '../types/messenger';
import type { AdCampaign } from '../lib/ads/types';
import { DoodleBackground } from './DoodleBackground';
import type { WallpaperId } from '../data/wallpapers';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { usePremium } from '../hooks/usePremium';
import { useChannelAccess } from '../hooks/useChannelAccess';
import { useChannelFeed } from '../hooks/useChannelFeed';
import { useGrantDaemonStatus } from '../hooks/useChannelGrantDaemon';
import { useChannelSubscribers } from '../hooks/useChannelSubscribers';
import { PaidChannelPaywall } from './PaidChannelPaywall';

import { ChannelSwitcherModal } from './ChannelSwitcherModal';
import { ChannelCreateModal } from './ChannelCreateModal';
import { ChannelPostComposerModal } from './ChannelPostComposerModal';
import { PostCommentsSheet } from './PostCommentsSheet';
import { ReportSheet } from './ReportSheet';
import { SponsoredPostCard } from './SponsoredPostCard';
import { fetchAd, recordImpression, fetchAdStats, type AdStats } from '../lib/ads/adClient';
import { getDemoCampaign } from '../lib/ads/demoCampaign';
import { LazyMedia } from './LazyMedia';
import {
  AD_PREFS_CHANGED_EVENT,
  isAdDismissed,
  isAdvertiserBlocked} from '../lib/ads/localAds';
import type { ReportTarget } from '../types/moderation';
import { PollBubble } from './chat/PollBubble';
import { StickerMedia } from './chat/StickerMedia';
import {
  createDefaultChannel,
  dayKey,
  isPostScheduled,
  startOfDay,
  KYIV_CHANNEL_ID} from '../lib/social/store';

interface ChannelScreenProps {
  onBack: () => void;
  channelId?: string;
  channels?: ChannelInfo[];
  posts?: ChannelPost[];
  now?: number;
  onCreateChannel?: (draft: ChannelDraft) => ChannelInfo | void;
  onSelectChannel?: (channelId: string) => void;
  onDeleteChannel?: (channelId: string) => void;
  onDeleteChannels?: (channelIds: string[]) => void;
  onCreatePost?: (channelId: string, draft: ChannelPostDraft) => ChannelPost | void;
  onDeletePost?: (postId: string) => void;
  onEditPost?: (postId: string, draft: ChannelPostDraft) => void;
  onAddComment?: (postId: string, text: string) => void;
  onToggleReaction?: (postId: string, emoji: string) => void;
  onToggleSound?: (channelId: string, enabled: boolean) => void;
  onToggleSubscriberPrivacy?: (channelId: string, hidden: boolean) => void;
  onVotePoll?: (pollId: string, optionId: string) => void;
  /** Deep link target: opens the comments of this post on mount. */
  initialCommentsPostId?: string | null;
  /** Fired once the deep-link comments open, so the app can drop the target. */
  onInitialCommentsHandled?: () => void;
  /** Pin/unpin a post in the channel. */
  onPinPost?: (postId: string) => void;
  onUnpinPost?: (postId: string) => void;
  /** Open channel statistics panel. */
  onOpenStats?: () => void;
  /** Open admin management panel. */
  onManageAdmins?: () => void;
  /** Add an admin to the channel. */
  onAddAdmin?: (adminId: string, isOwner?: boolean) => void;
  /** Remove an admin from the channel. */
  onRemoveAdmin?: (adminId: string) => void;
  /** Toggle admin role for a member. */
  onToggleAdmin?: (memberId: string, makeAdmin: boolean) => void;
  /** Set the linked discussion group for the channel. */
  onSetDiscussionGroup?: (discussionGroupId: string | undefined) => void;
}

const POST_REACTIONS = ['❤️', '👍', '🔥', '😂', '😱', '👏', '🥰', '🎉', '😍', '😎', '🙏', '💯', '🤔', '😢', '😡', '🎊', '🍻', '🎁', '👀', '💪'];
const MONTHS = [
  { value: 0, label: 'January' },
  { value: 1, label: 'February' },
  { value: 2, label: 'March' },
  { value: 3, label: 'April' },
  { value: 4, label: 'May' },
  { value: 5, label: 'June' },
  { value: 6, label: 'July' },
  { value: 7, label: 'August' },
  { value: 8, label: 'September' },
  { value: 9, label: 'October' },
  { value: 10, label: 'November' },
  { value: 11, label: 'December' },
];
const HEADER_AUTO_COLLAPSE_OFFSET = 64;
const HEADER_SCROLL_DELTA = 12;
const HEADER_MANUAL_GRACE_MS = 700;

/** Latest grant-daemon pass for one owned paid channel. */
const OwnerGrantPanel: React.FC<{ channelId: string }> = ({ channelId }) => {
  const { t } = useLanguage();
  const status = useGrantDaemonStatus();
  const entry = status.entries.find((item) => item.channelId === channelId);
  const pending = entry?.result?.pending ?? 0;
  const granted = entry?.result?.granted ?? 0;
  const checkedAt = status.lastRunAt
    ? new Date(status.lastRunAt).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      data-testid="channel-grant-status"
      className="mx-auto mb-3 w-full max-w-[840px] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 text-[11px] text-[var(--nova-text-secondary)] shadow-md shadow-black/40"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span data-testid="channel-grant-pending" className="font-semibold">
          {t('channel.paid.grantPending', {
            count: pending,
            defaultValue: '{{count}} awaiting key',
          })}
        </span>
        <span data-testid="channel-grant-daemon">
          {status.lastRunAt
            ? t('channel.paid.grantDaemonRunning', 'Daemon active')
            : t('channel.paid.grantDaemonIdle', 'Daemon idle')}
        </span>
        <span>
          {t('channel.paid.grantGranted', {
            count: granted,
            defaultValue: '{{count}} granted',
          })}
        </span>
        {checkedAt && (
          <span className="text-[var(--nova-text-muted)]">
            {t('channel.paid.grantCheckedAt', {
              time: checkedAt,
              defaultValue: 'Checked at {{time}}',
            })}
          </span>
        )}
      </div>
      {status.lastError && (
        <p className="mt-1 text-[var(--nova-danger)]">{status.lastError}</p>
      )}
    </div>
  );
};

const SubscriberManagementPanel: React.FC<{ channelId: string }> = ({ channelId }) => {
  const { t } = useLanguage();

  if (!channelId) {
    return (
      <div className="mx-auto mb-3 w-full max-w-[840px] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 text-[11px] text-[var(--nova-text-secondary)]">
        {t('channel.paid.channelIdRequired', 'Channel ID is required')}
      </div>
    );
  }

  const { subscribers, currentEpoch, loading, error, revokeSubscriber, rotateEpoch, refresh } = useChannelSubscribers(channelId);
  const [revokingFp, setRevokingFp] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  const handleRevoke = async (fp: string, rotate = true) => {
    setRevokingFp(fp);
    try {
      await revokeSubscriber(fp, rotate);
    } finally {
      setRevokingFp(null);
    }
  };

  const handleRotateEpoch = async () => {
    setRotating(true);
    try {
      await rotateEpoch();
    } finally {
      setRotating(false);
    }
  };

  const formatStatus = (status: string) => {
    switch (status) {
      case 'active': return t('channel.paid.statusActive', 'Active');
      case 'expired': return t('channel.paid.statusExpired', 'Expired');
      case 'revoked': return t('channel.paid.statusRevoked', 'Revoked');
      case 'pending_grant': return t('channel.paid.statusPending', 'Pending');
      default: return status;
    }
  };

  if (loading && subscribers.length === 0) {
    return (
      <div className="mx-auto mb-3 w-full max-w-[840px] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 text-[11px] text-[var(--nova-text-secondary)]">
        {t('channel.paid.loadingSubscribers', 'Loading subscribers...')}
      </div>
    );
  }

  // Show distinct auth error
  if (error === 'Authentication required') {
    return (
      <div className="mx-auto mb-3 w-full max-w-[840px] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 text-[11px] text-[var(--nova-warning)]">
        {t('channel.paid.authRequired', 'Please authenticate to manage subscribers')}
      </div>
    );
  }

  return (
    <div
      data-testid="channel-subscriber-management"
      className="mx-auto mb-3 w-full max-w-[840px] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 text-[11px] text-[var(--nova-text-secondary)] shadow-md shadow-black/40"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-2">
        <span className="font-semibold">
          {t('channel.paid.subscriberManagement', 'Subscriber Management')}
        </span>
        <span className="text-[var(--nova-text-muted)]">
          {t('channel.paid.currentEpoch', { epoch: currentEpoch, defaultValue: 'Epoch {{epoch}}' })}
        </span>
        <button
          type="button"
          onClick={handleRotateEpoch}
          disabled={rotating || loading}
          className="ml-auto rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30 px-3 py-1 text-[11px] font-semibold text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/20 disabled:opacity-50 transition"
        >
          {rotating ? t('channel.paid.rotating', 'Rotating...') : t('channel.paid.rotateEpoch', 'Rotate Epoch')}
        </button>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="rounded-xl bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-strong)] disabled:opacity-50 transition"
        >
          {t('common.refresh', 'Refresh')}
        </button>
      </div>

      {error && (
        <p className="mb-2 text-[var(--nova-danger)]">{error}</p>
      )}

      {subscribers.length === 0 && !loading && (
        <p className="text-center text-[var(--nova-text-muted)]">
          {t('channel.paid.noSubscribers', 'No subscribers yet')}
        </p>
      )}

      <div className="max-h-[300px] overflow-y-auto">
        <table className="w-full text-left text-[11px]">
          <thead>
            <tr className="border-b border-[var(--nova-border-subtle)]">
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberFingerprint', 'Subscriber')}
              </th>
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberStatus', 'Status')}
              </th>
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberExpires', 'Expires')}
              </th>
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberEpoch', 'Epoch')}
              </th>
              <th className="pb-1 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.actions', 'Actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((sub) => (
              <tr key={sub.fp} className="border-b border-[var(--nova-border-subtle)]/50 last:border-0">
                <td className="py-1.5 pr-3 font-mono text-[10px] text-[var(--nova-text-primary)]">
                  {sub.fp.slice(0, 12)}…
                </td>
                <td className="py-1.5 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      sub.status === 'active' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' :
                      sub.status === 'expired' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' :
                      sub.status === 'revoked' ? 'bg-red-500/15 text-red-400 border border-red-500/30' :
                      'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                    }`}
                  >
                    {formatStatus(sub.status)}
                  </span>
                </td>
                <td className="py-1.5 pr-3 text-[var(--nova-text-secondary)]">
                  {sub.expiresAt > 0 ? new Date(sub.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : t('channel.paid.never', 'Never')}
                </td>
                <td className="py-1.5 pr-3 text-[var(--nova-text-secondary)]">
                  {sub.epoch !== null ? `#${sub.epoch}` : t('channel.paid.noEpoch', '—')}
                </td>
                <td className="py-1.5">
                  {sub.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(sub.fp, true)}
                      disabled={revokingFp === sub.fp || loading}
                      className="rounded-lg bg-red-600/20 border border-red-600/30 px-2 py-0.5 text-[10px] font-medium text-red-400 hover:bg-red-600/30 disabled:opacity-50 transition"
                      data-testid={`revoke-${sub.fp}`}
                    >
                      {revokingFp === sub.fp ? t('channel.paid.revoking', 'Revoking...') : t('channel.paid.revoke', 'Revoke')}
                    </button>
                  )}
                  {sub.status !== 'active' && (
                    <span className="text-[10px] text-[var(--nova-text-muted)]">
                      {t('channel.paid.noAction', '—')}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ChannelScreen: React.FC<ChannelScreenProps> = ({
  onBack,
  channelId,
  channels,
  posts,
  now = Date.now(),
  onCreateChannel,
  onSelectChannel,
  onDeleteChannel,
  onDeleteChannels,
  onCreatePost,
  onDeletePost,
  onEditPost,
  onAddComment,
  onToggleReaction,
  onToggleSound,
  onToggleSubscriberPrivacy,
  onVotePoll,
  initialCommentsPostId,
  onInitialCommentsHandled,
  onPinPost,
  onUnpinPost,
  onOpenStats,
  onManageAdmins,
  onAddAdmin,
  onRemoveAdmin: _onRemoveAdmin,
  onToggleAdmin,
  onSetDiscussionGroup,
}) => {
  const { t, language } = useLanguage();
  const { state: settingsState } = useSettings();
  const { checkout, canUse } = usePremium();
  const fallbackChannels = useMemo(() => [createDefaultChannel()], []);
  const availableChannels = channels ?? fallbackChannels;
  const channel = availableChannels.find((item) => item.id === channelId) ?? availableChannels[0];

  // Paid-channel access (docs/paid-channel-key-delivery.md §13). Owners keep
  // seeing their own feed; subscribers need an active entitlement.
  const paidChannel = channel?.access === 'paid' && channel?.isOwned !== true;
  const channelAccess = useChannelAccess(paidChannel ? channel?.id : undefined);
  const feedLocked = paidChannel && channelAccess.status !== 'active';
  const subscriberFeed = paidChannel && channelAccess.status === 'active';
  const channelFeed = useChannelFeed({
    channelId: channel?.id,
    enabled: Boolean(paidChannel),
    status: channelAccess.status,
    token: channelAccess.token,
    unlockEpoch: channelAccess.unlockEpoch,
  });

  const [localPosts, setLocalPosts] = useState<ChannelPost[] | null>(null);
  const sourcePosts = useMemo(() => {
    if (subscriberFeed) return channelFeed.posts;
    if (localPosts !== null) return localPosts;
    if (posts !== undefined) return posts;
    return channel?.id === KYIV_CHANNEL_ID ? MOCK_CHANNEL_POSTS : [];
  }, [subscriberFeed, channelFeed.posts, localPosts, posts, channel?.id]);

  const handleChannelPollVote = (pollId: string, optionId: string) => {
    // Votes go through the store when it is wired up, so they land in
    // localStorage along with the post instead of dying on reload.
    if (onVotePoll) {
      onVotePoll(pollId, optionId);
      return;
    }

    const updateTarget = (prevList: ChannelPost[]) =>
      prevList.map((p) => {
        if (!p.poll || p.poll.id !== pollId) return p;
        const curPoll = p.poll;
        const updatedOptions = curPoll.options.map((opt) => {
          if (opt.id === optionId) {
            const nowVoted = !opt.votedByMe;
            return {
              ...opt,
              votedByMe: nowVoted,
              votes: nowVoted ? opt.votes + 1 : Math.max(0, opt.votes - 1),
            };
          }
          if (!curPoll.allowsMultiple && opt.votedByMe) {
            return {
              ...opt,
              votedByMe: false,
              votes: Math.max(0, opt.votes - 1),
            };
          }
          return opt;
        });
        const total = updatedOptions.reduce((s, o) => s + o.votes, 0);
        return {
          ...p,
          poll: {
            ...curPoll,
            options: updatedOptions,
            totalVotes: total,
          },
        };
      });

    setLocalPosts((prev) => {
      const base = prev ?? (posts ?? (channel?.id === KYIV_CHANNEL_ID ? MOCK_CHANNEL_POSTS : []));
      return updateTarget(base);
    });
  };

  const postCreatedAt = (post: ChannelPost): number => {
    if (typeof post.createdAt === 'number') return post.createdAt;
    const date = startOfDay(now);
    if (post.dateKey !== new Date(now).getDate()) {
      date.setDate(date.getDate() - 1);
    }
    const timeParts = post.time.split(':');
    const hours = Number(timeParts[0] ?? '0');
    const minutes = Number(timeParts[1] ?? '0');
    date.setHours(hours, minutes, 0, 0);
    return date.getTime();
  };

  const channelPosts = useMemo(
    () =>
      sourcePosts.filter(
        (post) => (post.channelId ?? KYIV_CHANNEL_ID) === channel?.id,
      ),
    [sourcePosts, channel?.id],
  );

  // Enhanced Statistics computed values
  const totalViews = channelPosts.reduce((acc, post) => acc + (post.views ?? 0), 0);
  const totalReactions = channelPosts.reduce((acc, post) => acc + (post.reactions?.reduce((r, re) => r + re.count, 0) ?? 0), 0);
  const totalComments = channelPosts.reduce((acc, post) => acc + (post.commentsCount ?? 0), 0);
  const totalForwards = channelPosts.reduce((acc, post) => acc + (post.forwardedFrom ? 1 : 0), 0); // Mock: count forwarded posts

  // Mock trends (in real app, would compare with previous period)
  const viewsTrend = { value: '+12.5%', positive: true };
  const subscribersTrend = { value: '+8.2%', positive: true };
  const postsTrend = { value: '+3', positive: true };
  const reactionsTrend = { value: '+15.3%', positive: true };
  const commentsTrend = { value: '+22.1%', positive: true };
  const forwardsTrend = { value: '+5.7%', positive: true };

  // Mock growth data for chart
  const growthData = [
    { label: 'Mon', value: Math.floor(Math.random() * 100) + 50 },
    { label: 'Tue', value: Math.floor(Math.random() * 100) + 60 },
    { label: 'Wed', value: Math.floor(Math.random() * 100) + 70 },
    { label: 'Thu', value: Math.floor(Math.random() * 100) + 65 },
    { label: 'Fri', value: Math.floor(Math.random() * 100) + 80 },
    { label: 'Sat', value: Math.floor(Math.random() * 100) + 75 },
    { label: 'Sun', value: Math.floor(Math.random() * 100) + 90 },
  ];

  // Top posts by engagement
  const topPosts = channelPosts
    .map((post) => ({
      ...post,
      engagement: (post.reactions?.reduce((acc, r) => acc + r.count, 0) ?? 0) + (post.views ?? 0) / 100 + (post.commentsCount ?? 0) * 2,
    }))
    .sort((a, b) => b.engagement - a.engagement);

  // Media items from posts
  const mediaItems = useMemo(() => {
    const items: Array<{ type: 'image' | 'video'; url: string; thumbnail?: string; alt: string }> = [];
    channelPosts.forEach((post) => {
      if (post.image) {
        items.push({ type: 'image', url: post.image, alt: post.title || 'Image' });
      }
      if (post.images) {
        post.images.forEach((img, idx) => {
          items.push({ type: 'image', url: img, alt: `${post.title || 'Image'} ${idx + 1}` });
        });
      }
    });
    return items;
  }, [channelPosts]);

  const latestDay = useMemo(() => {
    const days = channelPosts.map((post) => dayKey(postCreatedAt(post)));
    return days.length > 0 ? Math.max(...days) : dayKey(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelPosts, now]);

  const [selectedDay, setSelectedDay] = useState<number>(latestDay);
  const [focusDate, setFocusDate] = useState<number>(dayKey(startOfDay(now)));
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const dateScrubberRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = dateScrubberRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (e.deltaX === 0 && e.deltaY !== 0) {
        e.preventDefault();
        el.scrollBy({ left: e.deltaY, behavior: 'smooth' });
      }
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  const [localSoundEnabled, setLocalSoundEnabled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'all' | 'photos' | 'videos' | 'links' | 'files'>('all');
  const [searchDateFrom, setSearchDateFrom] = useState('');
  const [searchDateTo, setSearchDateTo] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [subscribed, setSubscribedState] = useState(() => channelId ? isSubscribed(channelId) : false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => channelId ? isNotificationsEnabled(channelId) : false);

  // The channel can change without unmounting this screen.
  useEffect(() => {
    if (channelId) {
      setSubscribedState(isSubscribed(channelId));
      setNotificationsEnabled(isNotificationsEnabled(channelId));
    }
  }, [channelId]);

  const toggleSubscription = () => {
    if (!channelId) return;
    const next = !subscribed;
    setSubscribedState(next);
    setSubscribed(channelId, next);
    showToast(next ? t('channel.subscribed') : t('channel.unsubscribed'));
  };

  const toggleNotifications = () => {
    if (!channelId) return;
    const next = !notificationsEnabled;
    setNotificationsEnabled(next);
    setNotificationsEnabledForChannel(channelId, next);
    showToast(next ? t('channel.notificationsEnabled') : t('channel.notificationsDisabled'));
  };
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [postComposerOpen, setPostComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<ChannelPost | null>(null);
  const [commentingPostId, setCommentingPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const commentTriggerRef = useRef<HTMLElement | null>(null);
  const [postMenuId, setPostMenuId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [adDismissed, setAdDismissed] = useState(false);
  const [, refreshAdPrefs] = useReducer((tick: number) => tick + 1, 0);

  // Settings can reset hidden ads and blocked advertisers without remounting
  // the feed. Clearing the in-session flag and forcing a render lets the slot
  // be evaluated again.
  useEffect(() => {
    const refresh = () => {
      setAdDismissed(false);
      refreshAdPrefs();
    };
    window.addEventListener(AD_PREFS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(AD_PREFS_CHANGED_EVENT, refresh);
  }, []);
  const [expandedPostIds, setExpandedPostIds] = useState<Set<string>>(new Set());
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const [statsPanelOpen, setStatsPanelOpen] = useState(false);
  const [adminsPanelOpen, setAdminsPanelOpen] = useState(false);
  const [postAnalyticsOpen, setPostAnalyticsOpen] = useState<ChannelPost | null>(null);
  const [statsPeriod, setStatsPeriod] = useState<'7d' | '30d' | 'all'>('30d');

  // A deep link can point at one post's comments; jump to its day and open it.
  useEffect(() => {
    if (!initialCommentsPostId) return;
    const target = channelPosts.find((post) => post.id === initialCommentsPostId);
    if (!target) return;
    const key = dayKey(postCreatedAt(target));
    setSelectedDay(key);
    setFocusDate(key);
    setSearchQuery('');
    setSearchOpen(false);
    setCommentingPostId(target.id);
    onInitialCommentsHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCommentsPostId, channelPosts]);

  const [headerCollapsed, setHeaderCollapsed] = useState(false);

  const commentingPost = useMemo(
    () =>
      commentingPostId
        ? sourcePosts.find((post) => post.id === commentingPostId) ?? null
        : null,
    [commentingPostId, sourcePosts],
  );
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);
  const [mediaScale, setMediaScale] = useState(1);
  const [mediaPosition, setMediaPosition] = useState({ x: 0, y: 0 });
  const [mediaGalleryOpen, setMediaGalleryOpen] = useState(false);
  const [mediaGalleryFilter, setMediaGalleryFilter] = useState<'all' | 'photos' | 'videos'>('all');
  const toastTimer = useRef<number | null>(null);
  const postsScrollRef = useRef<HTMLDivElement | null>(null);
  const dayHeaderRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const lastScrollTopRef = useRef(0);
  const lastManualToggleRef = useRef(0);
  const manualCollapsedRef = useRef(false);
  const scrollDirectionRef = useRef<'up' | 'down' | null>(null);
  const scrollAccumulatorRef = useRef(0);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const mediaTouchStartRef = useRef<{ x: number; y: number; distance: number; scale: number } | null>(null);

  // Helper to detect video URLs (same as ChatScreen)
  const isVideoMediaUrl = (url: string) => /\.(mp4|webm|mov|mkv|m4v|3gp)(\?.*)?$/i.test(url);

  // Current lightbox image for type-safe access in JSX
  const currentImage = lightbox?.images[lightbox?.index ?? 0];

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!lightbox) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
      if (event.key === 'ArrowRight') {
        setLightbox((current) =>
          current && current.index < current.images.length - 1
            ? { ...current, index: current.index + 1 }
            : current,
        );
      }
      if (event.key === 'ArrowLeft') {
        setLightbox((current) =>
          current && current.index > 0 ? { ...current, index: current.index - 1 } : current,
        );
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [lightbox]);

  useEffect(() => {
    if (!postMenuId) return undefined;
    const closeMenu = () => setPostMenuId(null);
    document.addEventListener('click', closeMenu);
    document.addEventListener('touchstart', closeMenu, { passive: true });
    return () => {
      document.removeEventListener('click', closeMenu);
      document.removeEventListener('touchstart', closeMenu);
    };
  }, [postMenuId]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchFilter('all');
    setSearchDateFrom('');
    setSearchDateTo('');
  };

  useEffect(() => {
    const scrollNode = postsScrollRef.current;
    if (scrollNode) {
      scrollNode.scrollTop = 0;
    }
    lastScrollTopRef.current = 0;
    manualCollapsedRef.current = false;
    scrollDirectionRef.current = null;
    scrollAccumulatorRef.current = 0;
    try {
      const collapsed =
        localStorage.getItem(`nova.channel.headerCollapsed.${channel?.id ?? ''}`) === '1';
      setHeaderCollapsed(collapsed);
    } catch {
      setHeaderCollapsed(false);
    }
  }, [channel?.id]);

  const toggleHeader = () => {
    const nextCollapsed = !headerCollapsed;
    lastManualToggleRef.current = Date.now();
    manualCollapsedRef.current = nextCollapsed;
    scrollDirectionRef.current = null;
    scrollAccumulatorRef.current = 0;
    setHeaderCollapsed(nextCollapsed);
    try {
      localStorage.setItem(
        `nova.channel.headerCollapsed.${channel?.id ?? ''}`,
        nextCollapsed ? '1' : '0',
      );
    } catch {
      // ignore storage errors
    }
    setPostMenuId(null);
  };

  const handlePostsScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = event.currentTarget.scrollTop;
    setShowJumpToLatest(scrollTop > 300);
    const delta = scrollTop - lastScrollTopRef.current;
    lastScrollTopRef.current = scrollTop;

    if (Date.now() - lastManualToggleRef.current < HEADER_MANUAL_GRACE_MS) {
      return;
    }

    if (delta === 0) {
      return;
    }

    const direction = delta > 0 ? 'down' : 'up';
    if (direction !== scrollDirectionRef.current) {
      scrollDirectionRef.current = direction;
      scrollAccumulatorRef.current = 0;
    }
    scrollAccumulatorRef.current += Math.abs(delta);

    if (scrollTop <= 8) {
      scrollAccumulatorRef.current = 0;
      if (!manualCollapsedRef.current) {
        setHeaderCollapsed(false);
        try {
          localStorage.setItem(`nova.channel.headerCollapsed.${channel?.id ?? ''}`, '0');
        } catch {
          // ignore storage errors
        }
      }
      return;
    }

    if (
      scrollDirectionRef.current === 'down' &&
      scrollAccumulatorRef.current >= HEADER_SCROLL_DELTA &&
      scrollTop > HEADER_AUTO_COLLAPSE_OFFSET
    ) {
      scrollAccumulatorRef.current = 0;
      setHeaderCollapsed(true);
      try {
        localStorage.setItem(`nova.channel.headerCollapsed.${channel?.id ?? ''}`, '1');
      } catch {
        // ignore storage errors
      }
    } else if (
      scrollDirectionRef.current === 'up' &&
      scrollAccumulatorRef.current >= HEADER_SCROLL_DELTA &&
      !manualCollapsedRef.current
    ) {
      scrollAccumulatorRef.current = 0;
      setHeaderCollapsed(false);
      try {
        localStorage.setItem(`nova.channel.headerCollapsed.${channel?.id ?? ''}`, '0');
      } catch {
        // ignore storage errors
      }
    }
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2200);
  };

  const handleSharePost = async (postId: string) => {
    if (!channel) return;
    // A nova:// link reopens the channel on that post with its comments.
    const url = buildDeepLink({
      type: 'channel',
      id: channel.id,
      postId,
      comments: true,
    });
    try {
      await navigator.clipboard?.writeText(url);
      showToast(t('channel.linkCopied'));
    } catch {
      // Clipboard unavailable in this browser context.
    }
  };

  const handleShareChannel = async () => {
    if (!channel) return;
    const url =
      channel.visibility === 'private' && channel.inviteCode
        ? `${window.location.origin}/join/${channel.inviteCode}`
        : `${window.location.origin}/channel/${channel.id}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: channel.name,
          text: channel.description ?? '',
          url,
        });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard?.writeText(url);
      showToast(t('channel.linkCopied'));
    } catch {
      // Clipboard unavailable in this browser context.
    }
  };

  const handlePinPost = (postId: string) => {
    if (!channel) return;
    onPinPost?.(postId);
    showToast(t('channel.postPinned'));
    setPostMenuId(null);
  };

  const handleUnpinPost = (postId: string) => {
    if (!channel) return;
    onUnpinPost?.(postId);
    showToast(t('channel.postUnpinned'));
    setPostMenuId(null);
  };

  const openStats = () => {
    onOpenStats?.();
    setStatsPanelOpen(true);
  };

  const openAdmins = () => {
    onManageAdmins?.();
    setAdminsPanelOpen(true);
  };

  const openDiscussionGroup = () => {
    if (channel?.discussionGroupId) {
      window.dispatchEvent(
        new CustomEvent('nova:open-chat', { detail: { chatId: channel.discussionGroupId } })
      );
    }
  };

  const weekDays = useMemo(() => {
    const focus = new Date(focusDate);
    const year = focus.getFullYear();
    const month = focus.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const days: Date[] = [];
    for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d));
    }
    return days;
  }, [focusDate]);

  useEffect(() => {
    if (!dateScrubberRef.current) return;
    const index = weekDays.findIndex((d) => dayKey(d) === selectedDay);
    if (index === -1) return;
    const container = dateScrubberRef.current;
    const target = container.children[index];
    if (!target) return;
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const offset = targetRect.left - containerRect.left - containerRect.width / 2 + targetRect.width / 2;
    if (typeof container.scrollBy === 'function') {
      container.scrollBy({ left: offset, behavior: 'smooth' });
    }
  }, [selectedDay, weekDays]);

  const dayPostCounts = useMemo(() => {
    const counts = new Map<number, number>();
    channelPosts.forEach((post) => {
      const key = dayKey(postCreatedAt(post));
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return counts;
  }, [channelPosts]);

  const monthPostCounts = useMemo(() => {
    const counts = new Map<string, number>();
    channelPosts.forEach((post) => {
      const date = new Date(postCreatedAt(post));
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return counts;
  }, [channelPosts]);

  const feedPosts = useMemo(
    () =>
      channelPosts
        .filter((post) => Boolean(channel?.isOwned) || !isPostScheduled(post, now))
        .slice()
        .sort((a, b) => postCreatedAt(b) - postCreatedAt(a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [channelPosts, channel?.isOwned, now],
  );

  const query = searchQuery.trim().toLowerCase();
  const matchesSearchFilter = (post: ChannelPost) => {
    if (searchFilter === 'photos') return Boolean(post.image);
    if (searchFilter === 'videos') return false;
    if (searchFilter === 'links')
      return /https?:\/\//i.test(`${post.title} ${post.text}`);
    if (searchFilter === 'files') return false;
    return true;
  };
  const displayPosts = query
    ? channelPosts
        .filter((post) => Boolean(channel?.isOwned) || !isPostScheduled(post, now))
        .filter(matchesSearchFilter)
        .filter((post) => {
          const created = postCreatedAt(post);
          if (searchDateFrom) {
            const from = new Date(`${searchDateFrom}T00:00:00`).getTime();
            if (created < from) return false;
          }
          if (searchDateTo) {
            const to = new Date(`${searchDateTo}T00:00:00`);
            to.setDate(to.getDate() + 1);
            if (created >= to.getTime()) return false;
          }
          return true;
        })
        .filter(
          (post) =>
            post.title.toLowerCase().includes(query) ||
            post.text.toLowerCase().includes(query),
        )
        .slice()
        .sort((a, b) => postCreatedAt(b) - postCreatedAt(a))
    : feedPosts;

  const [adCampaign, setAdCampaign] = useState<AdCampaign | null>(null);
  const [adStats, setAdStats] = useState<AdStats | null>(null);
  const [adStatsLoading, setAdStatsLoading] = useState(false);

  // Fetch a real ad from the ad server for this channel. Falls back to the
  // demo campaign when the server is unavailable or has no ad for the channel.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function loadAd() {
      if (!channel || channel.isOwned || channel.visibility === 'private') return;
      try {
        const ad = await fetchAd(channel.id);
        if (!cancelled) setAdCampaign(ad ?? null);
      } catch {
        /* ad fetch is best-effort; falls back to demo campaign */
      }
    }

    // Stagger the fetch so it doesn't block the initial paint.
    timer = setTimeout(loadAd, 800);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [channel, language]);

  // Fetch ad stats when stats panel opens or period changes
  useEffect(() => {
    // Ad revenue belongs to the channel owner and is shown only in the owner's
    // stats panel; other channels must not query (or leak) it at all.
    if (!statsPanelOpen || !channel || !channel.isOwned) return;
    let cancelled = false;
    setAdStatsLoading(true);
    
    async function loadAdStats() {
      if (!channel) return;
      try {
        const now = Date.now();
        let fromMs: number | undefined;
        if (statsPeriod === '7d') fromMs = now - 7 * 24 * 60 * 60 * 1000;
        else if (statsPeriod === '30d') fromMs = now - 30 * 24 * 60 * 60 * 1000;
        
        const stats = await fetchAdStats(channel.id, fromMs);
        if (!cancelled) {
          setAdStats(stats);
          setAdStatsLoading(false);
        }
      } catch {
        if (!cancelled) {
          setAdStats(null);
          setAdStatsLoading(false);
        }
      }
    }
    
    loadAdStats();
    return () => { cancelled = true; };
  }, [statsPanelOpen, statsPeriod, channel]);

  const campaign = adCampaign ?? getDemoCampaign(language);

  const showSponsoredCard =
    !query &&
    !canUse('ads_free') &&
    channel &&
    !channel.isOwned &&
    channel.visibility !== 'private' &&
    displayPosts.length >= 5 &&
    !adDismissed &&
    !isAdDismissed(campaign.id) &&
    !isAdvertiserBlocked(campaign.advertiserId);

  // Record server-side impression when a real (non-demo) ad becomes visible.
  useEffect(() => {
    if (!adCampaign || !channel) return;
    recordImpression(adCampaign.id, adCampaign.id, channel.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adCampaign, channel]);

  useEffect(() => {
    const root = postsScrollRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length === 0) return;
        const first = visible[0];
        if (!first) return;
        const key = Number(first.target.getAttribute('data-day-key'));
        if (!Number.isNaN(key)) setSelectedDay(key);
      },
      { root, rootMargin: '0px 0px -85% 0px', threshold: 0 },
    );
    dayHeaderRefs.current.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [displayPosts]);


  const monthLabel = new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(focusDate));

  const dateLabel = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(selectedDay));

  const shiftMonth = (offset: number) => {
    const next = new Date(focusDate);
    next.setMonth(next.getMonth() + offset);
    const key = dayKey(startOfDay(next));
    setFocusDate(key);
    setSelectedDay(key);
  };

  const focus = new Date(focusDate);
  const focusMonth = focus.getMonth();
  const focusYear = focus.getFullYear();

  const setFocusYear = (year: number) => {
    setFocusDate(dayKey(new Date(year, focusMonth, 1)));
    setSelectedDay(dayKey(new Date(year, focusMonth, 1)));
  };

  const handleJumpToMonth = () => {
    if (!canUse('date_picker')) {
      checkout();
      return;
    }
    setIsMonthPickerOpen((open) => !open);
  };

  const goToday = () => {
    const today = dayKey(now);
    setSelectedDay(today);
    setFocusDate(today);
  };

  const handleSelectChannel = (id: string) => {
    onSelectChannel?.(id);
  };

  const handleCreateChannel = (draft: ChannelDraft) => {
    const created = onCreateChannel?.(draft);
    if (created && 'id' in created) {
      onSelectChannel?.(created.id);
      setSelectedDay(dayKey(now));
      setFocusDate(dayKey(now));
    }
    showToast(t('channel.channelCreated'));
  };

  const handlePublishPost = (draft: ChannelPostDraft) => {
    if (!channel) return;
    if (editingPost) {
      onEditPost?.(editingPost.id, draft);
      setEditingPost(null);
      showToast(t('channel.postUpdated', 'Post updated'));
      return;
    }
    onCreatePost?.(channel.id, draft);
    const target = draft.scheduledFor ?? Date.now();
    setSelectedDay(dayKey(target));
    setFocusDate(dayKey(target));
    if (draft.scheduledFor) {
      showToast(
        t('channel.postScheduled', {
          date: new Intl.DateTimeFormat(language, {
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(new Date(draft.scheduledFor)),
        }),
      );
    } else {
      showToast(t('channel.postPublished'));
    }
  };

  const handleToggleReaction = (postId: string, emoji: string) => {
    onToggleReaction?.(postId, emoji);
    if (!onToggleReaction) {
      showToast(t('channel.reactionAdded'));
    }
  };

  // Double-tap detection → quick ❤️ reaction (Telegram-style)
  const handlePostDoubleTap = (postId: string) => {
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev.id === postId && now - prev.time < 320) {
      handleToggleReaction(postId, '❤️');
      lastTapRef.current = { id: '', time: 0 };
    } else {
      lastTapRef.current = { id: postId, time: now };
    }
  };

  const soundEnabled = onToggleSound
    ? Boolean(channel?.soundEnabled)
    : localSoundEnabled;

  const toggleSound = () => {
    if (!channel) return;
    const next = !soundEnabled;
    setLocalSoundEnabled(next);
    onToggleSound?.(channel.id, next);
    showToast(next ? t('channel.soundOn') : t('channel.soundOff'));
  };

  if (!channel) {
    return (
      <div className="relative flex h-full flex-col overflow-hidden bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] select-none" data-theme-preserve="dark">
        <DoodleBackground
          wallpaperId={(settingsState?.app.wallpaperId as WallpaperId) ?? 'neon-nebula'}
          intensity={settingsState?.app.wallpaperIntensity ?? 70}
        />
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] text-[var(--nova-accent-color)]">
            <Radio className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-[var(--nova-text-primary)]">{t('channel.noChannels')}</p>
          <p className="mt-1 max-w-[260px] text-xs text-[var(--nova-text-muted)]">
            {t('channel.noChannelsSubtitle')}
          </p>
          <button
            type="button"
            onClick={() => setCreateChannelOpen(true)}
            className="mt-4 flex items-center gap-1.5 rounded-2xl bg-[var(--nova-accent-color)] px-4 py-2 text-xs font-semibold text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('channel.createChannel')}
          </button>
        </div>

        <ChannelCreateModal
          isOpen={createChannelOpen}
          onClose={() => setCreateChannelOpen(false)}
          onCreate={handleCreateChannel}
        />
      </div>
    );
  }

  const subscribersLabel = new Intl.NumberFormat(language, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(channel.subscribers);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] select-none" data-theme-preserve="dark">
      {/* Inline Header (Telegram-style) */}
      <header className="shrink-0 relative z-20 bg-[var(--nova-surface)]/92 backdrop-blur-xl border-b border-[var(--nova-border-subtle)] px-3 sm:px-4 py-2">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Back + Channel Info */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <NovaIconButton
              label={t('common.back')}
              icon={<ArrowLeft />}
              size={36}
              variant="ghost"
              className="lg:hidden shrink-0"
              onClick={onBack}
            />

            {searchOpen ? (
              <>
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)]/50 px-3 py-1.5 relative focus-within:border-[var(--nova-accent-color)] transition">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 shrink-0 text-[var(--nova-text-muted)] pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') closeSearch();
                    }}
                    placeholder={t('channel.searchFeedPlaceholder')}
                    aria-label={t('channel.searchFeedPlaceholder')}
                    className="min-w-0 flex-1 bg-transparent text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none pl-10"
                  />
                  {searchQuery && (
                    <NovaIconButton
                      label={t('common.reset')}
                      icon={<X />}
                      size={32}
                      variant="ghost"
                      className="shrink-0"
                      onClick={() => setSearchQuery('')}
                    />
                  )}
                </div>
                <NovaIconButton
                  label={t('common.close')}
                  icon={<X />}
                  size={36}
                  variant="ghost"
                  onClick={closeSearch}
                />
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setSwitcherOpen(true)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                  aria-label={t('channel.switchChannel')}
                  title={t('channel.switchChannel')}
                >
                  <Avatar src={channel.avatar} name={channel.name} size="sm" channelType="default" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 truncate text-[14px] font-bold tracking-tight text-[var(--nova-text-primary)]">
                      {channel.visibility === 'private' && (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--nova-accent-color)]" />
                      )}
                      <span className="truncate">{channel.name}</span>
                    </span>
                    <span className="block truncate text-[10.5px] text-[var(--nova-text-muted)]">
                      {channel.hideSubscriberCount
                        ? t('channel.subscribersHidden', 'Subscribers hidden')
                        : t('channel.subscribersCompact', {
                            value: subscribersLabel,
                            count: channel.subscribers,
                          })}
                    </span>
                    {channel.description && (
                      <span className="block truncate text-[10.5px] text-[var(--nova-text-muted)] mt-0.5">
                        {channel.description}
                      </span>
                    )}
                  </span>
                </button>

                <NovaIconButton
                  label={t('common.search')}
                  icon={<Search />}
                  size={36}
                  variant="ghost"
                  onClick={() => setSearchOpen(true)}
                />

                {/* Subscribe/Notifications button - like Telegram */}
                <NovaIconButton
                  label={!subscribed
                    ? t('channel.subscribe')
                    : notificationsEnabled
                    ? t('channel.disableNotifications')
                    : t('channel.enableNotifications')}
                  icon={!subscribed ? <Bell /> : notificationsEnabled ? <Bell /> : <BellOff />}
                  size={36}
                  variant="ghost"
                  className={`transition active:scale-95 cursor-pointer ${
                    !subscribed
                      ? 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                      : notificationsEnabled
                      ? 'text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/15'
                      : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-secondary)]'
                  }`}
                  onClick={subscribed ? toggleNotifications : toggleSubscription}
                  aria-pressed={subscribed && notificationsEnabled}
                />

                {/* Discussion Group link button */}
                {channel.discussionGroupId && (
                  <NovaIconButton
                    label={t('channel.openDiscussionGroup', 'Open discussion group')}
                    icon={<MessageShare />}
                    size={36}
                    variant="ghost"
                    className="text-emerald-400 hover:bg-emerald-500/10"
                    onClick={openDiscussionGroup}
                  />
                )}

                <NovaMenu
                  label={t('common.more')}
                  trigger={
                    <NovaIconButton
                      label={t('common.more')}
                      icon={<MoreVertical />}
                      size={36}
                      variant="ghost"
                    />
                  }
                  items={[
                    {
                      key: 'mediaGallery',
                      label: t('channel.mediaGallery', 'Media Gallery'),
                      icon: <PhotoVideo />,
                      onSelect: () => setMediaGalleryOpen(true),
                    },
                    {
                      key: 'share',
                      label: t('common.share'),
                      icon: <Share2 />,
                      onSelect: handleShareChannel,
                    },
                    {
                      key: 'switch',
                      label: t('channel.switchChannel'),
                      icon: <ChevronsUpDown />,
                      onSelect: () => setSwitcherOpen(true),
                    },
                    ...(onToggleSound
                      ? [
                          {
                            key: 'sound',
                            label: soundEnabled ? t('channel.soundOff') : t('channel.soundOn'),
                            icon: soundEnabled ? <VolumeX /> : <Volume2 />,
                            onSelect: toggleSound,
                          },
                        ]
                      : []),
                    {
                      key: 'calendar',
                      label: headerCollapsed
                        ? t('channel.showCalendar', 'Show calendar')
                        : t('channel.hideCalendar', 'Hide calendar'),
                      icon: <Calendar />,
                      onSelect: toggleHeader,
                      disabled: !canUse('date_picker'),
                    },
                    ...(channel.isOwned && onToggleSubscriberPrivacy
                      ? [
                          {
                            key: 'privacy',
                            label: channel.hideSubscriberCount
                              ? t('channel.showSubscriberCount')
                              : t('channel.hideSubscriberCount'),
                            icon: channel.hideSubscriberCount ? <Eye /> : <EyeOff />,
                            onSelect: () =>
                              onToggleSubscriberPrivacy(channel.id, !channel.hideSubscriberCount),
                          },
                        ]
                      : []),
                    ...(subscribed
                      ? [
                          {
                            key: 'notifications',
                            label: notificationsEnabled
                              ? t('channel.disableNotifications')
                              : t('channel.enableNotifications'),
                            icon: notificationsEnabled ? <Bell /> : <BellOff />,
                            onSelect: toggleNotifications,
                          },
                        ]
                      : []),
                    ...(channel.isOwned && onOpenStats
                      ? [
                          {
                            key: 'stats',
                            label: t('channel.statistics', 'Statistics'),
                            icon: <BarChart3 />,
                            onSelect: openStats,
                          },
                        ]
                      : []),
                    ...(channel.isOwned && onManageAdmins
                      ? [
                          {
                            key: 'admins',
                            label: t('channel.manageAdmins', 'Manage admins'),
                            icon: <Users />,
                            onSelect: openAdmins,
                          },
                        ]
                      : []),
                    ...(channel.isOwned && onSetDiscussionGroup
                      ? [
                          {
                            key: 'discussion-group',
                            label: channel.discussionGroupId
                              ? t('channel.editDiscussionGroup', 'Edit discussion group')
                              : t('channel.addDiscussionGroup', 'Add discussion group'),
                            icon: <MessageShare />,
                            onSelect: () => {
                              // Open communities panel or direct link
                              if (channel.discussionGroupId) {
                                // Open the linked discussion group
                                window.dispatchEvent(
                                  new CustomEvent('nova:open-chat', { detail: { chatId: channel.discussionGroupId } })
                                );
                              }
                            },
                          },
                        ]
                      : []),
                    {
                      key: 'unsubscribe',
                      label: subscribed ? t('channel.unsubscribe') : t('channel.subscribe'),
                      icon: <Bell />,
                      danger: subscribed,
                      separatorBefore: true,
                      onSelect: toggleSubscription,
                    },
                  ]}
                />

</>
            )}
          </div>
        </div>
        </header>

        {/* Date Scrubber / Timeline Ruler (Telegram-style: separate section below header) */}
        {!headerCollapsed && !searchOpen && (
          <div id="channel-date-scrubber" className="shrink-0 px-3 sm:px-4 pb-2 bg-[var(--nova-canvas)] border-b border-[var(--nova-border-subtle)]/50">
            <div className="mb-1 flex items-center justify-between px-1">
              <NovaIconButton
                label={t('channel.previousMonth')}
                icon={<ChevronLeft />}
                size={32}
                variant="ghost"
                onClick={() => shiftMonth(-1)}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleJumpToMonth}
                  className="flex min-h-10 items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--nova-text-muted)] transition hover:text-[var(--nova-text-primary)] px-2"
                  aria-label={t('channel.jumpToMonth')}
                  disabled={!canUse('date_picker')}
                >
                  {monthLabel}
                  {canUse('date_picker') && (
                    <ChevronDown className="h-3 w-3 text-[var(--nova-text-muted)]" />
                  )}
                  {!canUse('date_picker') && (
                    <span className="text-[8px] opacity-70">(Premium)</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  className={`min-h-10 rounded-2xl border px-3 py-1 text-[10px] font-semibold transition flex items-center justify-center ${
                    selectedDay !== dayKey(now)
                      ? 'border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]'
                      : 'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] hover:border-[var(--nova-accent-color)]/40 hover:text-[var(--nova-text-primary)]'
                  }`}
                >
                  {t('channel.today')}
                </button>
              </div>

              <NovaIconButton
                label={t('channel.nextMonth')}
                icon={<ChevronRight />}
                size={32}
                variant="ghost"
                onClick={() => shiftMonth(1)}
              />
            </div>

            {canUse('date_picker') && isMonthPickerOpen && (
              <div className="mt-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] p-2 shadow-2xl shadow-black/60">
                <div className="mb-2 flex items-center justify-between">
                  <NovaIconButton
                    label={t('channel.previousYear', 'Previous year')}
                    icon={<ChevronLeft />}
                    size={36}
                    variant="ghost"
                    onClick={() => setFocusYear(focusYear - 1)}
                  />
                  <span className="text-[11px] font-semibold text-[var(--nova-text-primary)]">{focusYear}</span>
                  <NovaIconButton
                    label={t('channel.nextYear', 'Next year')}
                    icon={<ChevronRight />}
                    size={36}
                    variant="ghost"
                    onClick={() => setFocusYear(focusYear + 1)}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1 overflow-x-auto no-scrollbar min-w-0">
                  {MONTHS.map((month) => {
                    const count = monthPostCounts.get(`${focusYear}-${month.value}`) ?? 0;
                    const intensity =
                      count >= 5 ? 'bg-[var(--nova-accent-color)]/40' : count >= 2 ? 'bg-[var(--nova-accent-color)]/25' : count >= 1 ? 'bg-[var(--nova-accent-color)]/12' : 'bg-[var(--nova-overlay-weak)]';
                    return (
                      <button
                        key={month.value}
                        type="button"
                        onClick={() => {
                          setFocusDate(dayKey(new Date(focusYear, month.value, 1)));
                          setSelectedDay(dayKey(new Date(focusYear, month.value, 1)));
                          setIsMonthPickerOpen(false);
                        }}
                        className={`rounded-lg px-2 py-2 text-[10px] font-semibold transition hover:bg-[var(--nova-overlay-medium)] min-h-[44px] flex items-center justify-center ${
                          focusMonth === month.value && focusYear === focus.getFullYear()
                            ? 'text-[var(--nova-text-primary)]'
                            : 'text-[var(--nova-text-secondary)]'
                        }`}
                      >
                        <span className="block truncate">{month.label.slice(0, 3)}</span>
                        <span className={`mt-0.5 block h-1.5 w-full rounded-full ${intensity}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div
              ref={dateScrubberRef}
              role="grid"
              aria-label={monthLabel}
              className="w-full flex items-center gap-x-1 px-1 overflow-x-scroll no-scrollbar flex-nowrap pb-2 touch-none"
            >
              {weekDays.map((date, _index) => {
                const key = dayKey(date);
                const count = dayPostCounts.get(key) ?? 0;
                const isSelected = key === selectedDay;
                const isToday = key === dayKey(now);
                const isFuture = date > new Date(now);
                const weekday = new Intl.DateTimeFormat(language, { weekday: 'short' }).format(date);
                const dots = Math.min(count, 3);
                return (
                  <button
                    key={key}
                    type="button"
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowLeft') {
                        event.preventDefault();
                        const prev = new Date(date);
                        prev.setDate(prev.getDate() - 1);
                        setSelectedDay(dayKey(prev));
                      } else if (event.key === 'ArrowRight') {
                        event.preventDefault();
                        const next = new Date(date);
                        next.setDate(next.getDate() + 1);
                        setSelectedDay(dayKey(next));
                      } else if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        if (!isFuture) setSelectedDay(key);
                      }
                    }}
                    className={`shrink-0 min-w-[44px] group relative z-10 flex flex-col items-center rounded-lg px-1.5 py-1 transition active:scale-95 ${
                      isFuture ? 'cursor-not-allowed opacity-35' : 'hover:bg-[var(--nova-overlay-weak)]'
                    } ${isSelected ? 'bg-[var(--nova-accent-color)]/20 ring-1 ring-[var(--nova-accent-color)]' : ''} ${isToday && !isSelected ? 'ring-1 ring-inset ring-[var(--nova-accent-color)]/50' : ''}`}
                  >
                    <span
                      className={`text-[9px] font-semibold uppercase tracking-wide ${
                        isSelected ? 'text-[var(--nova-text-secondary)]' : 'text-[var(--nova-text-muted)]'
                      }`}
                    >
                      {weekday}
                    </span>
                    <div
                      className={`mt-0.5 rounded-lg border px-1.5 py-0.5 text-[11px] font-semibold transition ${
                        isSelected
                          ? 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm'
                          : 'border-transparent text-[var(--nova-text-muted)] group-hover:text-[var(--nova-text-secondary)]'
                      }`}
                    >
                      {date.getDate()}
                    </div>
                    <div className="mt-0.5 flex items-center gap-0.5">
                      {Array.from({ length: dots }).map((_, index) => (
                        <span
                          key={index}
                          className={`h-1 w-1 rounded-full ${
                            isToday ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-strong)]'
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Reply Preview Bar - shows when composing a comment */}
      {commentingPost && commentDraft && (
        <div className="px-4 py-2 bg-[var(--nova-surface-raised)]/95 border-t border-b border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-between text-xs z-20 backdrop-blur-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
          <div
            onClick={() => postsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 truncate cursor-pointer group flex-1 mr-2"
            title={t('channel.replyPreviewTitle', { defaultValue: 'Replying to post' })}
          >
            <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0 border border-[var(--nova-accent-color,#ff4e18)]/30">
              <MessageCircle className="w-3.5 h-3.5" />
            </div>
            <div className="truncate flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--nova-accent-color,#ff4e18)] font-bold text-[11px] group-hover:underline">
                  {t('channel.replyingTo', { defaultValue: 'Replying to' })} {commentingPost.title || t('channel.post')}
                </span>
                <span className="text-[10px] text-[var(--nova-text-muted)]">· {t('chat.clickToJump')}</span>
              </div>
              <p className="text-[var(--nova-text-muted)] truncate text-[11px] mt-0.5 font-normal">
                {commentDraft}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setCommentingPostId(null);
              setCommentDraft('');
            }}
            className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition flex items-center gap-1 text-[11px] font-semibold cursor-pointer active:bg-[var(--nova-overlay-strong)] shrink-0 active:scale-95"
            title={t('common.cancel')}
          >
            <X className="w-3.5 h-3.5 text-[var(--nova-text-secondary)]" />
            <span>{t('common.cancel')}</span>
          </button>
        </div>
      )}

      {/* Posts Stream */}
      <div
        ref={postsScrollRef}
        onScroll={handlePostsScroll}
        data-testid="channel-posts-scroll"
        className="relative z-10 flex-1 overflow-y-auto px-3 py-1 pb-20"
      >
        <div className="sticky top-0 z-10 mb-2 flex flex-col gap-1 bg-[var(--nova-canvas)]/80 px-1 py-1 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">
              {query ? t('common.search') : dateLabel}
            </span>
          </div>
          {searchOpen && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'photos', 'videos', 'links', 'files'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSearchFilter(filter)}
                  className={`rounded-2xl border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                    searchFilter === filter
                      ? 'border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]'
                      : 'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'
                  }`}
                >
                  {t(`channel.searchFilter.${filter}`, filter)}
                </button>
              ))}
              <input
                type="date"
                value={searchDateFrom}
                onChange={(event) => setSearchDateFrom(event.target.value)}
                aria-label={t('channel.searchDateFrom', 'From date')}
                className="rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2 py-0.5 text-[10px] text-[var(--nova-text-secondary)] outline-none"
              />
              <input
                type="date"
                value={searchDateTo}
                onChange={(event) => setSearchDateTo(event.target.value)}
                aria-label={t('channel.searchDateTo', 'To date')}
                className="rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2 py-0.5 text-[10px] text-[var(--nova-text-secondary)] outline-none"
              />
            </div>
          )}
        </div>
        {feedLocked && (
          <div className="mx-auto mb-3 w-full max-w-[840px]">
            <PaidChannelPaywall
              plans={channel?.pricePlans ?? []}
              status={channelAccess.status}
              expiresAt={channelAccess.expiresAt}
              busy={channelAccess.busy}
              error={channelAccess.error}
              onRequest={() => {
                // The hook rejects when identity/network is unavailable; the
                // component surfaces `error`, so swallow the rejection here.
                void channelAccess.requestAccess().catch(() => undefined);
              }}
              onRefresh={() => {
                void channelAccess.refresh();
              }}
              onCheckout={(planId) => {
                void channelAccess.requestCheckout(planId).catch(() => undefined);
              }}
            />
          </div>
        )}
        {channel?.access === 'paid' && channel.isOwned && (
          <>
            <OwnerGrantPanel channelId={channel.id} />
            <SubscriberManagementPanel channelId={channel.id} />
          </>
        )}
        <div className="flex items-center justify-end px-1">
          <span className="text-[10px] text-[var(--nova-text-muted)]">
            {t('channel.postsCount', { count: displayPosts.length })}
          </span>
        </div>

        {subscriberFeed && channelFeed.loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-[var(--nova-text-muted)]">
            {t('channel.loadingPosts', 'Loading posts...')}
          </div>
        ) : subscriberFeed && channelFeed.error ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--nova-text-secondary)]">
              {t('channel.couldNotLoadPosts', 'Could not load posts')}
            </p>
            <p className="max-w-[260px] text-xs text-[var(--nova-text-muted)]">{channelFeed.error}</p>
            <button
              type="button"
              onClick={() => channelFeed.refresh()}
              className="mt-1 rounded-2xl bg-[var(--nova-accent-color)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nova-on-accent)]"
            >
              {t('common.retry', 'Retry')}
            </button>
          </div>
        ) : displayPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)]">
            <Radio className="h-4 w-4" />
            </div>
            <p className="text-sm font-semibold text-[var(--nova-text-secondary)]">
              {query ? t('channel.noSearchResults') : t('channel.noPosts')}
            </p>
            <p className="mt-1 max-w-[230px] text-xs text-[var(--nova-text-muted)]">
              {query
                ? t('channel.noSearchResultsSubtitle')
                : channel.isOwned
                  ? t('channel.noPostsSubtitle')
                  : t('channel.noPostsSubtitleOther')}
            </p>
            {!query && channel.isOwned && onCreatePost && (
              <button
                type="button"
                onClick={() => setPostComposerOpen(true)}
                className="mt-3 flex items-center gap-1.5 rounded-2xl bg-[var(--nova-accent-color)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('channel.newPost')}
              </button>
            )}
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[840px] space-y-4">
            {displayPosts.map((post, index) => {
              // Locked feed: the newest post stays as a free preview, the rest
              // render as placeholders so the payload never reaches the DOM.
              if (feedLocked && index > 0) {
                return (
                  <div
                    key={post.id}
                    data-testid="locked-channel-post"
                    className="rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 p-3.5 shadow-md shadow-black/50"
                  >
                    <div className="flex items-center justify-between text-[11px] font-medium text-[var(--nova-text-muted)]">
                      <span>{post.time}</span>
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                    <div className="mt-2 space-y-2" aria-hidden="true">
                      <div className="h-3 w-2/3 rounded-full bg-[var(--nova-overlay-strong)]" />
                      <div className="h-3 w-full rounded-full bg-[var(--nova-overlay-weak)]" />
                      <div className="h-3 w-4/5 rounded-full bg-[var(--nova-overlay-weak)]" />
                    </div>
                    <p className="mt-3 text-xs text-[var(--nova-text-muted)]">
                      {t('channel.paid.lockedPost', 'This post is for subscribers')}
                    </p>
                  </div>
                );
              }

              const scheduled = isPostScheduled(post, now);
              const postCardClassName = scheduled
                ? 'bg-[var(--nova-surface-raised)]/80 border border-dashed border-[var(--nova-accent-color)]/40 shadow-md shadow-black/40'
                : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] shadow-md shadow-black/50';

              const dayKeyForPost = dayKey(postCreatedAt(post));
              const prevPost = index > 0 ? displayPosts[index - 1] : null;
              const showDayHeader =
                !query &&
                (!prevPost ||
                  dayKey(postCreatedAt(prevPost)) !== dayKeyForPost);

              return (
                <React.Fragment key={post.id}>
                  {showDayHeader && (
                    <div
                      ref={(node) => {
                        if (node) dayHeaderRefs.current.set(dayKeyForPost, node);
                        else dayHeaderRefs.current.delete(dayKeyForPost);
                      }}
                      data-day-key={dayKeyForPost}
                      className="sticky top-0 z-20 -mx-3 mb-2 border-b border-[var(--nova-border-color)] bg-[var(--nova-canvas)]/90 px-3 py-1.5 backdrop-blur-sm"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-secondary)]">
                        {new Intl.DateTimeFormat(language, {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                        }).format(new Date(dayKeyForPost))}
                      </span>
                    </div>
                  )}
                  {/* Post Card - full width with time inside */}
                  <div
                    className={`space-y-2.5 rounded-2xl p-3.5 text-[var(--nova-text-primary)] ${postCardClassName}`}
                    onDoubleClick={() => handlePostDoubleTap(post.id)}
                  >
                    {/* Time inside card at top */}
                    <div className="text-right text-[11px] font-medium tabular-nums text-[var(--nova-text-muted)]">
                      {post.time}
                    </div>
                    {scheduled && (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 px-2.5 py-1 text-[10px] font-semibold text-[var(--nova-accent-color)]">
                        <Clock className="h-3 w-3" />
                        {t('channel.scheduledBadge')} ·{' '}
                        {new Intl.DateTimeFormat(language, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(post.scheduledFor ?? postCreatedAt(post)))}
                      </div>
                    )}

                    {/* Media grid if present */}
                    {(() => {
                      // Collect all media: images + video
                      const mediaItems: Array<{ type: 'image' | 'video'; src: string; thumbnail?: string; duration?: string }> = [];
                      if (post.images && post.images.length > 0) {
                        post.images.forEach((img) => mediaItems.push({ type: 'image', src: img }));
                      } else if (post.image) {
                        mediaItems.push({ type: 'image', src: post.image });
                      }
                      if (post.video) {
                        mediaItems.push({ type: 'video', src: post.video, thumbnail: post.videoThumbnail, duration: post.videoDuration });
                      }
                      if (mediaItems.length === 0) return null;

                      const openLightbox = (index: number) => {
                        setMediaScale(1);
                        setMediaPosition({ x: 0, y: 0 });
                        setLightbox({ images: mediaItems.map((m) => m.src), index });
                      };
                      const gridClass =
                        mediaItems.length === 1
                          ? 'grid-cols-1'
                          : mediaItems.length === 2
                            ? 'grid-cols-2'
                            : mediaItems.length === 3
                              ? 'grid-cols-2 grid-rows-2'
                              : 'grid-cols-2 grid-rows-2';
                      return (
                        <div className={`grid gap-2 ${gridClass}`}>
                          {mediaItems.slice(0, 4).map((media, index) => {
                            const isLastVisible =
                              index === 3 && mediaItems.length > 4;
                            const spanClass =
                              mediaItems.length === 3 && index === 0
                                ? 'row-span-2'
                                : '';
                            const isSingle = mediaItems.length === 1;
                            return (
                              <button
                                key={`${post.id}-media-${index}`}
                                type="button"
                                onClick={() => openLightbox(index)}
                                className={`group relative overflow-hidden rounded-[20px] bg-[var(--nova-surface-high)] cursor-zoom-in ${spanClass} ${
                                  isSingle
                                    ? 'aspect-[16/9] max-h-[min(560px,70vh)]'
                                    : 'aspect-square'
                                }`}
                              >
                                {media.type === 'video' ? (
                                  <video
                                    src={media.src}
                                    poster={media.thumbnail}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                    playsInline
                                    muted
                                    preload="metadata"
                                  />
                                ) : (
                                  <LazyMedia
                                    src={media.src}
                                    alt={post.title}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                    eager
                                  />
                                )}
                                {media.type === 'video' && media.duration && (
                                  <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-mono text-[var(--nova-on-accent)] backdrop-blur-sm">
                                    {media.duration}
                                  </span>
                                )}
                                {isLastVisible && (
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-bold text-[var(--nova-on-accent)]">
                                    +{mediaItems.length - 4}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                          {post.imageBadge && mediaItems.length === 1 && (
                            <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full border border-[var(--nova-border-subtle)] bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-[var(--nova-on-accent)] backdrop-blur-md">
                              {post.imageBadge}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Title & menu */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[14.5px] font-bold leading-snug text-[var(--nova-text-primary)]">
                          {post.title}
                        </h3>
                        {(post.isPinned || post.editedAt || post.forwardedFrom) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--nova-text-muted)]">
                            {post.isPinned && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2 py-0.5 font-semibold text-[var(--nova-text-secondary)]">
                                <Pin className="h-3 w-3" />
                                {t('channel.pinned', 'Pinned')}
                              </span>
                            )}
                            {post.forwardedFrom && (
                              <span className="inline-flex items-center gap-1">
                                {t('channel.forwardedFrom', 'Forwarded from')} {post.forwardedFrom}
                              </span>
                            )}
                            {post.editedAt && (
                              <span className="italic text-[var(--nova-text-muted)]">
                                {t('channel.edited', '(edited)')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setPostMenuId((current) =>
                              current === post.id ? null : post.id,
                            );
                          }}
                          className="rounded-full p-1 text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)]"
                          aria-label={t('common.more')}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {postMenuId === post.id && (
                          <div
                            className="absolute right-0 top-7 z-20 w-40 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] p-1 shadow-2xl shadow-black/60 animate-in fade-in zoom-in-95"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                showToast(t('channel.linkCopied'));
                                setPostMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                            >
                              <Copy className="h-4 h-4" />
                              {t('channel.copyLink', 'Copy link')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleSharePost(post.id);
                                setPostMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                            >
                              <Share2 className="h-4 w-4" />
                              {t('channel.sharePost')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                showToast(t('channel.postSaved', 'Saved'));
                                setPostMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                            >
                              <Bookmark className="h-4 w-4" />
                              {t('channel.savePost', 'Save')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(post.text).catch(() => undefined);
                                showToast(t('channel.textCopied', 'Text copied'));
                                setPostMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                            >
                              <Copy className="h-4 w-4" />
                              {t('channel.copyText', 'Copy text')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                showToast(t('channel.translateUnavailable', 'Translation unavailable'));
                                setPostMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                            >
                              <Language className="h-4 w-4" />
                              {t('channel.translate', 'Translate')}
                            </button>
                            <div className="my-1 h-px bg-[var(--nova-overlay-weak)]" />
                            <button
                              type="button"
                              onClick={() => {
                                setReportTarget({
                                  type: 'post',
                                  id: post.id,
                                  channelId: channel.id,
                                  title: post.title,
                                });
                                setPostMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-red-400 transition hover:bg-red-500/10 min-h-[44px]"
                            >
                              <Flag className="h-4 w-4" />
                              {t('channel.report', 'Report')}
                            </button>
                            {channel.isOwned && onEditPost && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPost(post);
                                  setPostMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                              >
                                <PenSquare className="h-3.5 w-3.5" />
                                {t('channel.editPost', 'Edit post')}
                              </button>
                            )}
                            {channel.isOwned && onDeletePost && (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeletePost(post.id);
                                  setPostMenuId(null);
                                  showToast(t('channel.postDeleted'));
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-red-400 transition hover:bg-red-500/10 min-h-[44px]"
                              >
                                <TrashX className="h-4 w-4" />
                                {t('channel.deletePost')}
                              </button>
                            )}
                            {channel.isOwned && onPinPost && onUnpinPost && (
                              <>
                                {!post.isPinned && (
                                  <button
                                    type="button"
                                    onClick={() => handlePinPost(post.id)}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                                  >
                                    <Pin className="h-4 w-4" />
                                    {t('channel.pinPost', 'Pin post')}
                                  </button>
                                )}
                                {post.isPinned && (
                                  <button
                                    type="button"
                                    onClick={() => handleUnpinPost(post.id)}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-[11px] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                                  >
                                    <PinOff className="h-4 w-4" />
                                    {t('channel.unpinPost', 'Unpin post')}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Body Text */}
                    {post.text && (
                      <div>
                        <p
                          className={`break-words text-[0.8125rem] font-normal leading-relaxed text-[var(--nova-text-secondary)] ${
                            expandedPostIds.has(post.id) ? '' : 'line-clamp-4'
                          }`}
                        >
                          {post.text}
                        </p>
                        {post.text.length > 260 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPostIds((current) => {
                                const next = new Set(current);
                                if (next.has(post.id)) next.delete(post.id);
                                else next.add(post.id);
                                return next;
                              })
                            }
                            className="mt-1 text-[11px] font-semibold text-[var(--nova-accent-color)] hover:underline"
                          >
                            {expandedPostIds.has(post.id)
                              ? t('channel.showLess', 'Show less')
                              : t('channel.readMore', 'Read more')}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Sticker in Channel Post */}
                    {post.sticker && (
                      <div className="flex justify-start pt-1">
                        <StickerMedia
                          sticker={post.sticker}
                          className="h-20 w-20 object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                          emojiClassName="text-3xl"
                        />
                      </div>
                    )}

                    {/* Interactive Poll in Channel Post */}
                    {post.poll && (
                      <div className="pt-2 pb-1">
                        <PollBubble
                          poll={post.poll}
                          onVote={handleChannelPollVote}
                          onRetractVote={(pollId) => handleChannelPollVote(pollId, '')}
                        />
                      </div>
                    )}

                    {/* Reactions on the left, engagement actions on the right:
                        reacting and commenting are different actions and used
                        to look identical in one row. */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {post.reactions.map((reaction) => (
                        <NovaReactionPill
                          key={reaction.emoji}
                          emoji={reaction.emoji}
                          count={reaction.count}
                          selected={reaction.userReacted}
                          onClick={() => handleToggleReaction(post.id, reaction.emoji)}
                        />
                      ))}

                      {onToggleReaction && (
                        <NovaReactionPicker
                          label={t('common.react')}
                          emojis={POST_REACTIONS}
                          selectedEmojis={post.reactions
                            .filter((r) => r.userReacted)
                            .map((r) => r.emoji)}
                          onSelect={(emoji) => handleToggleReaction(post.id, emoji)}
                          allowCustom={true}
                          customLabel={t('common.customReaction')}
                          trigger={
                            <NovaIconButton
                              icon={<SmilePlus className="h-3.5 w-3.5" />}
                              label={t('common.react')}
                              size={32}
                              className="border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] text-[var(--nova-text-muted)] hover:bg-[var(--nova-surface-high)] hover:text-[var(--nova-text-primary)]"
                            />
                          }
                        />
                      )}

                      {post.reactions.some((reaction) => reaction.userReacted) && (
                        <span className="flex items-center gap-1 text-[10px] font-medium text-[var(--nova-accent-color)]">
                          <Check className="h-3 w-3" />
                          {t('channel.youReacted')}
                        </span>
                      )}

                      <div className="ml-auto flex items-center gap-1.5">
                        {typeof post.views === 'number' && (
                          <span className="flex items-center gap-1 px-1 text-[11px] tabular-nums text-[var(--nova-text-muted)]">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatCount(post.views)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(event) => {
                            commentTriggerRef.current = event.currentTarget;
                            setCommentingPostId(post.id);
                          }}
                          aria-haspopup="dialog"
                          aria-expanded={commentingPostId === post.id}
                          className="flex items-center gap-1.5 rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] px-2.5 py-1 text-[11px] font-medium text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] active:scale-95"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[var(--nova-text-muted)]" />
                          <span>{t('channel.commentsCount', { count: post.commentsCount })}</span>
                        </button>
                        <NovaIconButton
                          label={t('channel.sharePost')}
                          icon={<Share2 />}
                          size={32}
                          className="border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] text-[var(--nova-text-muted)] hover:bg-[var(--nova-surface-high)] hover:text-[var(--nova-text-primary)]"
                          onClick={() => handleSharePost(post.id)}
                        />
                      </div>
                    </div>
                  </div>
                  {showSponsoredCard && index === 3 && (
                  <div
                    className="relative flex items-start gap-2.5"
                    data-testid="channel-sponsored-slot"
                  >
                    <div className="w-10 shrink-0 pt-3 text-right text-[9px] font-bold uppercase tracking-wider text-[var(--nova-accent-color)]/70">
                      {t('ads.label')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <SponsoredPostCard
                        campaign={campaign}
                        onDismissed={() => setAdDismissed(true)}
                      />
                    </div>
                  </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {reportTarget && (
        <ReportSheet target={reportTarget} onClose={() => setReportTarget(null)} />
      )}

      {/* Toast Notification */}
      {lightbox && (
        <div
          data-testid="media-lightbox"
          onClick={() => { setLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 text-[var(--nova-on-accent)] backdrop-blur-md"
        >
          <div className="absolute inset-0" onClick={() => { setLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }} />
          <div className="relative z-10 flex max-h-full max-w-full items-center gap-3" onClick={(event) => event.stopPropagation()}>
            {lightbox.images.length > 1 && (
              <button
                type="button"
                aria-label={t('a11y.previousMedia')}
                onClick={() => {
                  setLightbox((current) =>
                    current
                      ? { ...current, index: (current.index - 1 + current.images.length) % current.images.length }
                      : current,
                  );
                  setMediaScale(1);
                  setMediaPosition({ x: 0, y: 0 });
                }}
                className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {isVideoMediaUrl(currentImage!) ? (
              <video
                src={currentImage!}
                controls
                playsInline
                aria-label={`Media ${lightbox.index + 1}`}
                className="max-h-[85vh] max-w-[85vw] rounded-xl bg-black"
              />
            ) : (
              <div
                className="relative"
                onWheel={(e) => {
                  e.preventDefault();
                  if (e.ctrlKey || e.metaKey) {
                    setMediaScale((s) => Math.max(0.5, Math.min(4, s - e.deltaY * 0.005)));
                  }
                }}
                onTouchStart={(e) => {
                  const touches = e.touches;
                  if (touches.length === 2) {
                    const touch1 = touches[0];
                    const touch2 = touches[1];
                    if (!touch1 || !touch2) return;
                    const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                    mediaTouchStartRef.current = { x: (touch1.clientX + touch2.clientX) / 2, y: (touch1.clientY + touch2.clientY) / 2, distance, scale: mediaScale };
                  } else if (touches.length === 1 && mediaScale > 1) {
                    const touch = touches[0];
                    if (!touch) return;
                    mediaTouchStartRef.current = { x: touch.clientX, y: touch.clientY, distance: 0, scale: mediaScale };
                  }
                }}
                onTouchMove={(e) => {
                  if (!mediaTouchStartRef.current) return;
                  const touches = e.touches;
                  if (touches.length === 2) {
                    const touch1 = touches[0];
                    const touch2 = touches[1];
                    if (!touch1 || !touch2) return;
                    const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                    const newScale = Math.max(0.5, Math.min(4, mediaTouchStartRef.current.scale * (distance / mediaTouchStartRef.current.distance)));
                    setMediaScale(newScale);
                  } else if (touches.length === 1 && mediaScale > 1) {
                    const touch = touches[0];
                    if (!touch) return;
                    const dx = touch.clientX - mediaTouchStartRef.current.x;
                    const dy = touch.clientY - mediaTouchStartRef.current.y;
                    setMediaPosition((p) => ({ x: p.x + dx, y: p.y + dy }));
                    mediaTouchStartRef.current = { ...mediaTouchStartRef.current, x: touch.clientX, y: touch.clientY };
                  }
                }}
                onTouchEnd={() => {
                  mediaTouchStartRef.current = null;
                }}
              >
                <LazyMedia
                  src={currentImage!}
                  alt={`Media ${lightbox.index + 1}`}
                  eager
                  className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain shadow-2xl"
                  style={{
                    transform: `translate(${mediaPosition.x}px, ${mediaPosition.y}px) scale(${mediaScale})`,
                    transformOrigin: 'center center',
                    transition: mediaScale > 1 ? 'none' : 'transform 0.2s ease-out',
                  }}
                />
              </div>
            )}
            {lightbox.images.length > 1 && (
              <button
                type="button"
                aria-label={t('a11y.nextMedia')}
                onClick={() => {
                  setLightbox((current) =>
                    current
                      ? { ...current, index: (current.index + 1) % current.images.length }
                      : current,
                  );
                  setMediaScale(1);
                  setMediaPosition({ x: 0, y: 0 });
                }}
                className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 hover:bg-black/75 cursor-pointer sm:static sm:translate-y-0"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
          {lightbox.images.length > 1 && (
            <span className="absolute bottom-5 z-20 text-xs text-[var(--nova-text-secondary)]">
              {lightbox.index + 1} / {lightbox.images.length}
            </span>
          )}

          {/* Zoom controls */}
          {!isVideoMediaUrl(currentImage!) && mediaScale > 1 && (
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
              <button
                type="button"
                aria-label={t('a11y.zoomOut')}
                onClick={() => setMediaScale((s) => Math.max(1, s - 0.5))}
                className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
              >
                <ZoomOut className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={t('a11y.resetZoom')}
                onClick={() => { setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
                className="px-2 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] bg-[var(--nova-overlay-medium)] rounded-full hover:bg-[var(--nova-overlay-strong)] cursor-pointer"
              >
                100%
              </button>
              <button
                type="button"
                aria-label={t('a11y.zoomIn')}
                onClick={() => setMediaScale((s) => Math.min(4, s + 0.5))}
                className="p-1.5 text-[var(--nova-text-primary)] hover:text-[var(--nova-accent-color)] cursor-pointer"
              >
                <ZoomIn className="h-5 w-5" />
              </button>
            </div>
          )}

          {/* Share & Save actions */}
          <div className="absolute bottom-16 right-4 z-20 flex items-center gap-2">
            <button
              type="button"
              aria-label={t('common.share')}
              onClick={async () => {
                const url = currentImage!;
                if (navigator.share) {
                  await navigator.share({ title: 'Media', url });
                } else {
                  await navigator.clipboard.writeText(url);
                  showToast(t('channel.linkCopied'));
                }
              }}
              className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer"
            >
              <Share2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Save"
              onClick={async () => {
                const url = currentImage!;
                try {
                  const response = await fetch(url);
                  const blob = await response.blob();
                  const blobUrl = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = blobUrl;
                  a.download = url.split('/').pop() || 'media';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(blobUrl);
                  showToast(t('channel.savedToDevice'));
                } catch {
                  showToast(t('channel.failedToSave'));
                }
              }}
              className="p-2 bg-black/70 backdrop-blur-sm rounded-full text-[var(--nova-on-accent)] hover:text-[var(--nova-accent-color)] cursor-pointer"
            >
              <Download className="h-5 w-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => { setLightbox(null); setMediaScale(1); setMediaPosition({ x: 0, y: 0 }); }}
            className="absolute right-4 top-4 z-20 rounded-full bg-black/50 p-2 text-[var(--nova-on-accent)] hover:bg-black/75 cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Media Gallery Modal */}
      {mediaGalleryOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in"
          onClick={() => setMediaGalleryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="media-gallery-title"
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
                  <PhotoVideo className="w-5 h-5" />
                </div>
                <div>
                  <Typography.Title size="lg" as="h2" id="media-gallery-title" className="tracking-tight">
                    {t('channel.mediaGallery', { defaultValue: 'Media Gallery' })}
                  </Typography.Title>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--nova-text-muted)]">
                    {t('channel.mediaGalleryDesc', { defaultValue: 'All photos and videos from this channel' })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 border border-[var(--nova-border-subtle)] rounded-xl overflow-hidden">
                  {(['all', 'photos', 'videos'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setMediaGalleryFilter(filter)}
                      className={`px-3 py-1.5 text-sm font-medium transition min-h-[44px] flex items-center gap-1.5 ${
                        mediaGalleryFilter === filter
                          ? 'bg-[var(--nova-accent-color)] text-white'
                          : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
                      }`}
                    >
                      {filter === 'all' && <Grid className="w-3.5 h-3.5" />}
                      {filter === 'photos' && <Photo className="w-3.5 h-3.5" />}
                      {filter === 'videos' && <Video className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">
                        {t(`channel.mediaFilter.${filter}`, { defaultValue: filter.charAt(0).toUpperCase() + filter.slice(1) })}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setMediaGalleryOpen(false)}
                  className="p-2 rounded-xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={t('common.close')}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {(() => {
                const filteredItems = mediaItems
                  .filter((item) => {
                    if (mediaGalleryFilter === 'photos') return item.type === 'image';
                    if (mediaGalleryFilter === 'videos') return item.type === 'video';
                    return true;
                  })
                  .slice()
                  .reverse(); // Newest first

                if (filteredItems.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center h-[40vh] text-[var(--nova-text-muted)] text-center">
                      <PhotoVideo className="w-16 h-16 mb-4 text-[var(--nova-text-muted)]/30" />
                      <p className="text-lg font-medium">{t('channel.mediaGalleryEmpty', { defaultValue: 'No media in this channel yet' })}</p>
                      <p className="text-sm mt-1">{t('channel.mediaGalleryEmptyDesc', { defaultValue: 'Photos and videos from posts will appear here' })}</p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                    {filteredItems.map((item, index) => (
                      <button
                        key={`${item.url}-${index}`}
                        type="button"
                        onClick={() => {
                          setMediaGalleryOpen(false);
                          // Find the index in the full mediaItems array
                          const fullIndex = mediaItems.findIndex(m => m.url === item.url);
                          if (fullIndex !== -1) {
                            const openLightbox = (idx: number) => {
                              setMediaScale(1);
                              setMediaPosition({ x: 0, y: 0 });
                              setLightbox({ images: mediaItems.map((m) => m.url), index: idx });
                            };
                            openLightbox(fullIndex);
                          }
                        }}
                        className="relative aspect-square overflow-hidden rounded-xl bg-[var(--nova-surface-high)] cursor-zoom-in group"
                      >
                        {item.type === 'video' ? (
                          <video
                            src={item.url}
                            poster={item.thumbnail}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            playsInline
                            muted
                            preload="metadata"
                          />
                        ) : (
                          <LazyMedia
                            src={item.url}
                            alt={item.alt}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            eager
                          />
                        )}
                        {item.type === 'video' && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition-colors">
                            <Play className="w-10 h-10 text-white/90 drop-shadow-lg" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-[var(--nova-accent-color)]/50 bg-[var(--nova-surface-high)]/95 px-3.5 py-1.5 text-xs text-[var(--nova-text-primary)] shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      

      {showJumpToLatest && (
        <button
          type="button"
          onClick={() => postsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          className="absolute bottom-20 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30 transition hover:brightness-110 active:scale-95"
          aria-label={t('channel.jumpToLatest', 'Jump to latest')}
          title={t('channel.jumpToLatest', 'Jump to latest')}
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      )}

      <ChannelSwitcherModal
        isOpen={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        channels={availableChannels}
        activeChannelId={channel.id}
        onSelect={handleSelectChannel}
        onCreateRequest={() => {
          setSwitcherOpen(false);
          setCreateChannelOpen(true);
        }}
        onDelete={(id) => {
          onDeleteChannel?.(id);
          showToast(t('channel.channelDeleted'));
        }}
        onDeleteMany={onDeleteChannels}
      />

      <ChannelCreateModal
        isOpen={createChannelOpen}
        onClose={() => setCreateChannelOpen(false)}
        onCreate={handleCreateChannel}
      />

      <ChannelPostComposerModal
        isOpen={postComposerOpen || !!editingPost}
        onClose={() => {
          setPostComposerOpen(false);
          setEditingPost(null);
        }}
        channelName={channel.name}
        onPublish={handlePublishPost}
        initialDraft={
          editingPost
            ? {
                title: editingPost.title,
                text: editingPost.text,
                image: editingPost.image,
                poll: editingPost.poll,
                sticker: editingPost.sticker,
              }
            : null
        }
      />

      {commentingPost && (
        <PostCommentsSheet
          post={commentingPost}
          comments={commentingPost.comments ?? []}
          draft={commentDraft}
          onDraftChange={setCommentDraft}
          onAddComment={(text) => onAddComment?.(commentingPost.id, text)}
          onClose={() => {
            setCommentingPostId(null);
            setCommentDraft('');
          }}
          returnFocusTo={commentTriggerRef.current}
        />
      )}

      {/* Channel Statistics Panel */}
      {statsPanelOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setStatsPanelOpen(false)}>
          <div className="w-full max-w-3xl bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('channel.statistics', 'Statistics')}</h2>
              <button onClick={() => setStatsPanelOpen(false)} aria-label={t('a11y.closeStatistics')} className="w-11 h-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-w-[44px] min-h-[44px]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Time range selector */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[var(--nova-text-tertiary)]">{t('channel.statsPeriod', 'Period:')}</span>
              {(['7d', '30d', 'all'] as const).map((period) => (
                <button
                  key={period}
                  className={`px-4 py-2 rounded-lg text-[11px] font-medium transition min-h-[44px] flex items-center ${
                    statsPeriod === period
                      ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                      : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]'
                  }`}
                  onClick={() => setStatsPeriod(period)}
                >
                  {period === '7d' ? '7d' : period === '30d' ? '30d' : t('channel.statsAllTime', 'All time')}
                </button>
              ))}
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label={t('channel.statsViews', 'Views')} value={formatCount(totalViews)} icon={<Eye className="w-5 h-5" />} color="text-blue-400" trend={viewsTrend} />
              <StatCard label={t('channel.statsSubscribers', 'Subscribers')} value={formatCount(channel?.subscribers ?? 0)} icon={<Users className="w-5 h-5" />} color="text-green-400" trend={subscribersTrend} />
              <StatCard label={t('channel.statsPosts', 'Posts')} value={formatCount(channelPosts.length)} icon={<MessageCircle className="w-5 h-5" />} color="text-purple-400" trend={postsTrend} />
              <StatCard label={t('channel.statsReactions', 'Reactions')} value={formatCount(totalReactions)} icon={<Heart className="w-5 h-5" />} color="text-red-400" trend={reactionsTrend} />
              <StatCard label={t('channel.statsComments', 'Comments')} value={formatCount(totalComments)} icon={<MessageShare className="w-5 h-5" />} color="text-yellow-400" trend={commentsTrend} />
              <StatCard label={t('channel.statsForwards', 'Forwards')} value={formatCount(totalForwards)} icon={<Share2 className="w-5 h-5" />} color="text-cyan-400" trend={forwardsTrend} />
            </div>

            {/* Growth Chart (mock) */}
            <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.statsGrowth', 'Growth')}</h3>
              <div className="h-32 flex items-end justify-between gap-1">
                {growthData.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full bg-[var(--nova-accent-color)]/50 rounded-t transition-all duration-300 hover:bg-[var(--nova-accent-color)] cursor-pointer"
                      style={{ height: `${Math.max(20, day.value * 60)}%` }}
                      title={`${day.label}: ${formatCount(day.value)}`}
                    />
                    <span className="text-[9px] text-[var(--nova-text-tertiary)]">{day.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Posts */}
            <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.statsTopPosts', 'Top posts by engagement')}</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {topPosts.slice(0, 5).map((post) => (
                  <div key={post.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
                    <div className="w-10 h-10 rounded-lg bg-[var(--nova-surface-raised)] flex items-center justify-center text-[var(--nova-text-tertiary)] shrink-0">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[var(--nova-text-primary)] truncate">{post.title}</p>
                      <p className="text-[11px] text-[var(--nova-text-tertiary)]">
                        {formatCount(post.views ?? 0)} views · {formatCount(post.reactions?.reduce((acc, r) => acc + r.count, 0) ?? 0)} reactions
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPostAnalyticsOpen(post)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] text-[10px] font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition min-h-[44px] flex items-center"
                    >
                      {t('channel.viewAnalytics', 'View analytics')}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Ad Revenue Section (for channel owners) */}
            {!channel.isOwned ? null : (
              <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)] flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-amber-400" />
                    {t('channel.statsAdRevenue', 'Ad Revenue')}
                  </h3>
                  {adStatsLoading && (
                    <div className="w-4 h-4 border-2 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
                  )}
                </div>
                {adStats ? (
                  <>
                  <div className="grid grid-cols-2 gap-3">
                    <StatCard label={t('channel.statsAdImpressions', 'Impressions')} value={formatCount(adStats.impressions)} icon={<Eye className="w-5 h-5" />} color="text-blue-400" />
                    <StatCard label={t('channel.statsAdClicks', 'Clicks')} value={formatCount(adStats.clicks)} icon={<MousePointerClick className="w-5 h-5" />} color="text-green-400" />
                    <StatCard label={t('channel.statsAdCTR', 'CTR')} value={`${adStats.ctr}%`} icon={<TrendingUp className="w-5 h-5" />} color="text-purple-400" />
                    <StatCard label={t('channel.statsAdRevenue', 'Revenue')} value={`${(adStats.revenueCents / 100).toFixed(2)}`} icon={<DollarSign className="w-5 h-5" />} color="text-amber-400" />
                  </div>
                  <div className="pt-2 border-t border-[var(--nova-border)]">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-amber-400" />
                        <span className="font-medium text-[var(--nova-text-primary)]">{t('channel.statsEstimatedPayout', 'Estimated Payout (50%)')}</span>
                      </div>
                      <span className="text-lg font-bold text-amber-400">
                        {(adStats.estimatedPayoutCents / 100).toFixed(2)}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--nova-text-tertiary)] mt-1">{t('channel.statsPayoutNote', '50% revenue share. Actual payout may vary.')}</p>
                  </div>
                  </>
                ) : (
                  <div className="text-center py-4 text-[var(--nova-text-tertiary)]">
                    <p className="text-sm">{t('channel.statsNoAdData', 'No ad data available for this period')}</p>
                    <p className="text-[11px] mt-1">{t('channel.statsAdDataNote', 'Ad revenue appears when advertisers run campaigns in your channel.')}</p>
                  </div>
                )}
              </div>
            )}

            {/* Media Gallery Section */}
            <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.statsMedia', 'Media Gallery')}</h3>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {mediaItems.slice(0, 12).map((item, idx) => (
                  <div key={idx} className="aspect-square rounded-lg overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] relative group cursor-pointer">
                    {item.type === 'image' && (
                      <LazyMedia
                        src={item.url}
                        alt={item.alt}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    {item.type === 'video' && (
                      <>
                        <LazyMedia
                          src={item.thumbnail ?? ''}
                          alt={item.alt}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <Play className="w-8 h-8 text-[var(--nova-text-primary)]" />
                        </div>
                      </>
                    )}
                    <div className="absolute bottom-1 right-1 p-1 bg-black/50 rounded text-[9px] text-[var(--nova-text-primary)]">
                      {item.type === 'video' ? '🎥' : '🖼️'}
                    </div>
                  </div>
                ))}
                {mediaItems.length > 12 && (
                  <div className="aspect-square rounded-lg overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] flex items-center justify-center text-[var(--nova-text-muted)] text-sm cursor-pointer">
                    +{mediaItems.length - 12} {t('channel.statsMore', 'more')}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={() => setStatsPanelOpen(false)} className="flex-1 px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-surface-hover)]">
                {t('common.close')}
              </button>
              <button
                className="flex-1 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold hover:opacity-90 min-h-[44px] min-w-[44px]"
                onClick={() => {
                  // Export stats
                  showToast(t('channel.statsExported', 'Statistics exported'));
                }}
              >
                {t('channel.statsExport', 'Export')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Management Panel */}
      {adminsPanelOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setAdminsPanelOpen(false)}>
          <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('channel.manageAdmins', 'Manage admins')}</h2>
              <button onClick={() => setAdminsPanelOpen(false)} aria-label={t('a11y.closeAdmins')} className="w-11 h-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-w-[44px] min-h-[44px]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[13px] text-[var(--nova-text-secondary)]">{t('channel.adminsDesc', 'Add or remove channel administrators.')}</p>

            <div className="space-y-2">
              {(channel?.admins ?? []).map((admin) => {
                const adminId = admin.id;
                const isOwner = admin.isOwner === true || adminId === channel?.ownerFingerprint;
                return (
                <div key={adminId} className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] font-bold">
                      {adminId.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-[var(--nova-text-primary)]">{adminId}</p>
                      <p className="text-[11px] text-[var(--nova-text-tertiary)]">{t('channel.adminRole', 'Administrator')}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (onToggleAdmin && !isOwner) {
                        onToggleAdmin(adminId, false);
                        showToast(t('channel.adminDemoted'));
                      }
                    }}
                    disabled={isOwner || !onToggleAdmin}
                    className="px-3 py-2.5 rounded-lg text-[11px] font-medium transition disabled:opacity-40 disabled:cursor-not-allowed bg-red-500/20 text-red-400 hover:bg-red-500/30 min-h-[44px] flex items-center"
                  >
                    {t('channel.demote', 'Demote')}
                  </button>
                </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[var(--nova-border)]">
              <label className="block text-[11px] font-medium text-[var(--nova-text-tertiary)] mb-2">{t('channel.addAdmin', 'Add admin')}</label>
              <div className="flex gap-2">
                <input
                  id="add-admin-input"
                  type="text"
                  placeholder={t('channel.addAdminPlaceholder', 'User ID or @username')}
                  className="flex-1 px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] text-sm"
                />
                <button
                  onClick={() => {
                    const input = document.getElementById('add-admin-input') as HTMLInputElement;
                    if (input?.value?.trim() && onAddAdmin) {
                      onAddAdmin(input.value.trim());
                      input.value = '';
                      showToast(t('channel.adminAdded'));
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] text-xs font-semibold hover:opacity-90"
                >
                  {t('channel.addAdmin', 'Add')}
                </button>
              </div>
            </div>

            <button onClick={() => setAdminsPanelOpen(false)} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-surface-hover)] mt-2">
              {t('common.close')}
            </button>
          </div>
        </div>
      )}

      {/* Post Analytics Modal */}
      {postAnalyticsOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setPostAnalyticsOpen(null)}>
          <div className="w-full max-w-2xl bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-3xl shadow-[var(--shadow-2)] p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('channel.postAnalytics', 'Post Analytics')}</h2>
              <button onClick={() => setPostAnalyticsOpen(null)} aria-label={t('a11y.closePostAnalytics')} className="w-11 h-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-w-[44px] min-h-[44px]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
                <div className="w-10 h-10 rounded-lg bg-[var(--nova-surface-raised)] flex items-center justify-center text-[var(--nova-text-tertiary)]">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[var(--nova-text-primary)] truncate">{postAnalyticsOpen.title}</p>
                  <p className="text-[11px] text-[var(--nova-text-tertiary)]">
                    {t('channel.postId', 'Post ID:')} <span className="font-mono">{postAnalyticsOpen.id}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label={t('channel.statsViews', 'Views')} value={formatCount(postAnalyticsOpen.views ?? 0)} icon={<Eye className="w-5 h-5" />} color="text-blue-400" />
                <StatCard label={t('channel.statsReactions', 'Reactions')} value={formatCount(postAnalyticsOpen.reactions?.reduce((acc, r) => acc + r.count, 0) ?? 0)} icon={<Heart className="w-5 h-5" />} color="text-red-400" />
                <StatCard label={t('channel.statsComments', 'Comments')} value={formatCount(postAnalyticsOpen.commentsCount ?? 0)} icon={<MessageShare className="w-5 h-5" />} color="text-yellow-400" />
                <StatCard label={t('channel.statsForwards', 'Forwards')} value={formatCount(postAnalyticsOpen.forwardsCount ?? 0)} icon={<Share2 className="w-5 h-5" />} color="text-cyan-400" />
              </div>

              <div className="border-t border-[var(--nova-border)] pt-3 space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.postReactionBreakdown', 'Reaction breakdown')}</h3>
                <div className="flex flex-wrap gap-2">
                  {postAnalyticsOpen.reactions?.map((reaction) => (
                    <div key={reaction.emoji} className="px-3 py-1.5 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border)] text-sm">
                      <span className="text-lg">{reaction.emoji}</span>
                      <span className="ml-1 font-medium text-[var(--nova-text-primary)]">{formatCount(reaction.count)}</span>
                    </div>
                  ))}
                  {(!postAnalyticsOpen.reactions || postAnalyticsOpen.reactions.length === 0) && (
                    <span className="text-[var(--nova-text-tertiary)] text-sm">{t('channel.noReactions', 'No reactions yet')}</span>
                  )}
                </div>
              </div>

              <div className="border-t border-[var(--nova-border)] pt-3 space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.postEngagementRate', 'Engagement rate')}</h3>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-full border-4 border-[var(--nova-border)] flex items-center justify-center relative">
                    <svg className="w-24 h-24 transform -rotate-90">
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        className="text-[var(--nova-border)]"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        className="text-[var(--nova-accent-color)]"
                        strokeDasharray={`${2 * Math.PI * 40}`}
                        strokeDashoffset={`${2 * Math.PI * 40 * (1 - (postAnalyticsOpen.views ? (postAnalyticsOpen.reactions?.reduce((a, r) => a + r.count, 0) ?? 0) / postAnalyticsOpen.views : 0))}`}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 500ms ease-out' }}
                      />
                    </svg>
                    <span className="absolute text-center">
                      <span className="text-lg font-bold text-[var(--nova-text-primary)]">
                        {postAnalyticsOpen.views ? ((postAnalyticsOpen.reactions?.reduce((a, r) => a + r.count, 0) ?? 0) / postAnalyticsOpen.views * 100).toFixed(1) : '0'}%
                      </span>
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-[var(--nova-text-secondary)]">
                      {t('channel.postEngagementDesc', 'Percentage of viewers who reacted to this post')}
                    </p>
                    <div className="mt-2 h-2 bg-[var(--nova-border)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--nova-accent-color)] rounded-full transition-all duration-500"
                        style={{
                          width: `${postAnalyticsOpen.views ? Math.min(100, (postAnalyticsOpen.reactions?.reduce((a, r) => a + r.count, 0) ?? 0) / postAnalyticsOpen.views * 100) : 0}%`
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {postAnalyticsOpen.image || (postAnalyticsOpen.images && postAnalyticsOpen.images.length > 0) ? (
                <div className="border-t border-[var(--nova-border)] pt-3 space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.postMedia', 'Media')}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {postAnalyticsOpen.image && (
                      <div className="aspect-square rounded-lg overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
                        <LazyMedia src={postAnalyticsOpen.image} alt={postAnalyticsOpen.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    {postAnalyticsOpen.images?.map((img, idx) => (
                      <div key={idx} className="aspect-square rounded-lg overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
                        <LazyMedia src={img} alt={`${postAnalyticsOpen.title} ${idx + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <button onClick={() => setPostAnalyticsOpen(null)} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold hover:opacity-90 min-h-[44px]">
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// StatCard component for statistics panel
const StatCard: React.FC<{ 
  label: string; 
  value: string; 
  icon: React.ReactNode; 
  color: string; 
  trend?: { value: string; positive: boolean } 
}> = ({ label, value, icon, color, trend }) => (
  <div className="p-4 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
    <div className="flex items-center justify-between">
      <span className={color}>{icon}</span>
      <span className="text-[11px] font-medium text-[var(--nova-text-tertiary)]">{label}</span>
    </div>
    <p className="mt-2 text-2xl font-bold text-[var(--nova-text-primary)] tabular-nums">{value}</p>
    {trend && (
      <div className="mt-1.5 flex items-center gap-1">
        {trend.positive ? (
          <TrendingUp className="w-3 h-3 text-green-400" />
        ) : (
          <TrendingDown className="w-3 h-3 text-red-400" />
        )}
        <span className={`text-[10px] font-medium ${trend.positive ? 'text-green-400' : 'text-red-400'}`}>
          {trend.value}
        </span>
      </div>
    )}
  </div>
);

export default ChannelScreen;























