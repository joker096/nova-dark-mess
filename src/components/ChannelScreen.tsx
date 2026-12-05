import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { IconArrowLeft as ArrowLeft, IconSearch as Search, IconShare2 as Share2, IconVolume2 as Volume2, IconVolumeOff as VolumeX, IconPlus as Plus, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconBell as Bell, IconBellOff as BellOff, IconClock as Clock, IconCopy as Copy, IconCheck as Check, IconRadio as Radio, IconMoodPlus as SmilePlus, IconPencil as PenSquare, IconX as X, IconEye as Eye, IconEyeOff as EyeOff, IconLock as Lock, IconBookmark as Bookmark, IconLanguage as Language, IconFlag as Flag, IconCalendar as Calendar, IconPin as Pin, IconMapPinOff as PinOff, IconUsers as Users, IconHeart as Heart, IconZoomIn as ZoomIn, IconZoomOut as ZoomOut, IconDownload as Download, IconMessageShare as MessageShare, IconMessageCircle as MessageCircle, IconTrendingUp as TrendingUp, IconTrendingDown as TrendingDown, IconCurrencyDollar as DollarSign, IconChartBar as BarChart3, IconSelector as ChevronsUpDown, IconDotsVertical as MoreVertical, IconClick as MousePointerClick, IconPlayerPlay as Play, IconTrash as TrashX, IconPhotoVideo as PhotoVideo, IconPhoto as Photo, IconVideo as Video, IconLayoutGrid as Grid, IconLayoutGrid as GridAlt } from '@tabler/icons-react';
import { MOCK_CHANNEL_POSTS } from '../data/mockMessengerData';
import { NovaIconButton, NovaMenu, NovaReactionPill, NovaReactionPicker, NovaSearchField, Avatar, Typography } from '../lib/ui';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';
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

// Extracted components
import { OwnerGrantPanel } from './channel/OwnerGrantPanel';
import { SubscriberManagementPanel } from './channel/SubscriberManagementPanel';
import { ChannelHeader } from './channel/ChannelHeader';
import { ChannelStatsPanel } from './channel/ChannelStatsPanel';
import { ChannelAdminPanel } from './channel/ChannelAdminPanel';
import { ChannelPostCard } from './channel/ChannelPostCard';
import { ChannelMediaGallery } from './channel/ChannelMediaGallery';
import { ChannelLightbox } from './channel/ChannelLightbox';
import { PostAnalyticsModal } from './channel/PostAnalyticsModal';
import { StatCard } from './channel/StatCard';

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
                </td>
                <td className="py-1.5 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full nova-caption font-medium ${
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
                      className="rounded-lg bg-red-600/20 border border-red-600/30 px-2 py-0.5 nova-caption font-medium text-red-400 hover:bg-red-600/30 disabled:opacity-50 transition"
                      data-testid={`revoke-${sub.fp}`}
                    >
                      {revokingFp === sub.fp ? t('channel.paid.revoking', 'Revoking...') : t('channel.paid.revoke', 'Revoke')}
                    </button>
                  )}
                  {sub.status !== 'active' && (
                    <span className="nova-caption text-[var(--nova-text-muted)]">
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
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] text-[var(--nova-accent-color)]">
            <Radio className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-[var(--nova-text-primary)]">{t('channel.noChannels')}</p>
          <p className="mt-1 max-w-xs text-xs text-[var(--nova-text-muted)]">
            {t('channel.noChannelsSubtitle')}
          </p>
          <button
            type="button"
            onClick={() => setCreateChannelOpen(true)}
            className="mt-4 flex items-center gap-1.5 rounded-xl bg-[var(--nova-accent-color)] px-4 py-2 text-xs font-semibold text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 active:scale-95"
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
        <div className="flex items-center justify-between gap-1 sm:gap-2 flex-wrap sm:nowrap">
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
                <NovaSearchField
                  ref={searchInputRef}
                  size="sm"
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') closeSearch();
                  }}
                  placeholder={t('channel.searchFeedPlaceholder')}
                  aria-label={t('channel.searchFeedPlaceholder')}
                  className="min-w-0 flex-1"
                />
                <NovaIconButton
                  label={t('common.close')}
                  icon={<X />}
                  size={36}
                  variant="ghost"
                  className="shrink-0"
                  onClick={closeSearch}
                />
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setSwitcherOpen(true)}
                  className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 max-w-[55%] sm:max-w-[70%]"
                  aria-label={t('channel.switchChannel')}
                  title={t('channel.switchChannel')}
                >
                  <Avatar src={channel.avatar} name={channel.name} size={38} channelType="default" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 truncate text-[0.9375rem] font-semibold tracking-tight text-[var(--nova-text-primary)]">
                      {channel.visibility === 'private' && (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--nova-accent-color)]" />
                      )}
                      <span className="truncate">{channel.name}</span>
                    </span>
                    <span className="block truncate text-xs text-[var(--nova-text-muted)]">
                      {channel.hideSubscriberCount
                        ? t('channel.subscribersHidden', 'Subscribers hidden')
                        : t('channel.subscribersCompact', {
                            value: subscribersLabel,
                            count: channel.subscribers,
                          })}
                    </span>
                    {channel.description && (
                      <span className="block truncate nova-caption text-[var(--nova-text-muted)] mt-0.5">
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
                  className="shrink-0"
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
                  className={`shrink-0 transition active:scale-95 cursor-pointer ${
                    !subscribed
                      ? 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                      : notificationsEnabled
                      ? 'text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/15'
                      : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-secondary)]'
                  }`}
                  onClick={subscribed ? toggleNotifications : toggleSubscription}
                  aria-pressed={subscribed && notificationsEnabled}
                />

                {/* Discussion Group link button - hidden on narrow screens to prevent overlap */}
                {channel.discussionGroupId && (
                  <NovaIconButton
                    label={t('channel.openDiscussionGroup', 'Open discussion group')}
                    icon={<MessageShare />}
                    size={36}
                    variant="ghost"
                    className="shrink-0 hidden sm:flex text-emerald-400 hover:bg-emerald-500/10"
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
                      className="shrink-0"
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
