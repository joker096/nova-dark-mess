import React, { useState, useRef, useEffect } from 'react';
import {
  IconShare2 as Share2,
  IconCopy as Copy,
  IconBookmark as Bookmark,
  IconLanguage as Language,
  IconFlag as Flag,
  IconMessageShare as MessageShare,
  IconMessageCircle as MessageCircle,
  IconHeart as Heart,
  IconEye as Eye,
  IconClick as MousePointerClick,
  IconTrendingUp as TrendingUp,
  IconTrendingDown as TrendingDown,
  IconCurrencyDollar as DollarSign,
  IconChartBar as BarChart3,
  IconZoomIn as ZoomIn,
  IconZoomOut as ZoomOut,
  IconDownload as Download,
  IconClick as Click,
  IconPlayerPlay as Play,
  IconTrash as TrashX,
  IconPhotoVideo as PhotoVideo,
  IconPhoto as Photo,
  IconVideo as Video,
  IconLayoutGrid as Grid,
  IconLayoutGrid as GridAlt,
  IconChevronLeft as ChevronLeft,
  IconChevronRight as ChevronRight,
  IconChevronDown as ChevronDown,
  IconChevronUp as ChevronUp,
  IconBell as Bell,
  IconBellOff as BellOff,
  IconClock as Clock,
  IconCopy as Copy2,
  IconCheck as Check,
  IconRadio as Radio,
  IconMoodPlus as SmilePlus,
  IconPencil as PenSquare,
  IconX as X,
  IconEye as Eye2,
  IconEyeOff as EyeOff,
  IconLock as Lock,
  IconBookmark as Bookmark2,
  IconCalendar as Calendar,
  IconPin as Pin,
  IconMapPinOff as PinOff,
  IconUsers as Users,
  IconHeart as Heart2,
  IconZoomIn as ZoomIn2,
  IconZoomOut as ZoomOut2,
  IconDownload as Download2,
  IconMessageShare as MessageShare2,
  IconTrendingUp as TrendingUp2,
  IconTrendingDown as TrendingDown2,
  IconCurrencyDollar as DollarSign2,
  IconChartBar as BarChart3_2,
  IconSelector as ChevronsUpDown,
  IconDotsVertical as MoreVertical,
  IconClick as MousePointerClick2,
  IconPlayerPlay as Play2,
  IconTrash as TrashX2,
  IconPhotoVideo as PhotoVideo2,
  IconPhoto as Photo2,
  IconVideo as Video2,
  IconLayoutGrid as Grid2,
  IconLayoutGrid as GridAlt2,
} from '@tabler/icons-react';
import { NovaIconButton, NovaMenu, NovaReactionPill, NovaReactionPicker, NovaSearchField, Avatar, Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { TOUCH_TARGET, ICON_SIZE } from '../../lib/ui/designTokens';
import { isSubscribed, setSubscribed, isNotificationsEnabled, setNotificationsEnabledForChannel } from '../../lib/social/channelSubscriptions';
import { buildDeepLink } from '../../lib/network/deepLinks';
import { formatCount } from '../../lib/ui';
import type {
  ChannelDraft,
  ChannelInfo,
  ChannelPost,
  ChannelPostDraft,
} from '../../types/messenger';
import type { AdCampaign } from '../../lib/ads/types';
import { DoodleBackground } from '../DoodleBackground';
import type { WallpaperId } from '../../data/wallpapers';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import { usePremium } from '../../hooks/usePremium';
import { useChannelAccess } from '../../hooks/useChannelAccess';
import { useChannelFeed } from '../../hooks/useChannelFeed';
import { useGrantDaemonStatus } from '../../hooks/useChannelGrantDaemon';
import { useChannelSubscribers } from '../../hooks/useChannelSubscribers';
import { PaidChannelPaywall } from '../PaidChannelPaywall';

import { ChannelSwitcherModal } from '../ChannelSwitcherModal';
import { ChannelCreateModal } from '../ChannelCreateModal';
import { ChannelPostComposerModal } from '../ChannelPostComposerModal';
import { PostCommentsSheet } from '../PostCommentsSheet';
import { ReportSheet } from '../ReportSheet';
import { SponsoredPostCard } from '../SponsoredPostCard';
import { fetchAd, recordImpression, fetchAdStats, type AdStats } from '../../lib/ads/adClient';
import { getDemoCampaign } from '../../lib/ads/demoCampaign';
import { LazyMedia } from '../LazyMedia';
import {
  AD_PREFS_CHANGED_EVENT,
  isAdDismissed,
  isAdvertiserBlocked,
} from '../../lib/ads/localAds';
import type { ReportTarget } from '../../types/moderation';
import { PollBubble } from '../chat/PollBubble';
import { StickerMedia } from '../chat/StickerMedia';
import {
  createDefaultChannel,
  dayKey,
  isPostScheduled,
  startOfDay,
  KYIV_CHANNEL_ID,
} from '../../lib/social/store';

import { StatCard } from './StatCard';

interface ChannelPostCardProps {
  post: ChannelPost;
  channel: ChannelInfo;
  channelPosts: ChannelPost[];
  sourcePosts: ChannelPost[];
  expandedPostIds: Set<string>;
  setExpandedPostIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  commentingPostId: string | null;
  setCommentingPostId: React.Dispatch<React.SetStateAction<string | null>>;
  commentDraft: string;
  setCommentDraft: React.Dispatch<React.SetStateAction<string>>;
  commentTriggerRef: React.RefObject<HTMLElement | null>;
  postMenuId: string | null;
  setPostMenuId: React.Dispatch<React.SetStateAction<string | null>>;
  reportTarget: { type: string; id: string; channelId: string; title: string } | null;
  setReportTarget: React.Dispatch<React.SetStateAction<{ type: string; id: string; channelId: string; title: string } | null>>;
  lightbox: { images: string[]; index: number } | null;
  setLightbox: React.Dispatch<React.SetStateAction<{ images: string[]; index: number } | null>>;
  mediaScale: number;
  setMediaScale: React.Dispatch<React.SetStateAction<number>>;
  mediaPosition: { x: number; y: number };
  setMediaPosition: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  mediaGalleryOpen: boolean;
  setMediaGalleryOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mediaGalleryFilter: 'all' | 'photos' | 'videos';
  setMediaGalleryFilter: React.Dispatch<React.SetStateAction<'all' | 'photos' | 'videos'>>;
  mediaItems: Array<{ type: 'image' | 'video'; url: string; thumbnail?: string; alt: string }>;
  onVotePoll: (pollId: string, optionId: string) => void;
  onToggleReaction: (postId: string, emoji: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onDeletePost: (postId: string) => void;
  onEditPost: (postId: string, draft: ChannelPostDraft) => void;
  onPinPost: (postId: string) => void;
  onUnpinPost: (postId: string) => void;
  onSharePost: (postId: string) => void;
  showToast: (message: string) => void;
  handlePinPost: (postId: string) => void;
  handleUnpinPost: (postId: string) => void;
  handleChannelPollVote: (pollId: string, optionId: string) => void;
  POST_REACTIONS: string[];
  t: (key: string, params?: any) => string;
  theme: any;
  isVideoMediaUrl: (url: string) => boolean;
}

export const ChannelPostCard: React.FC<ChannelPostCardProps> = ({
  post,
  channel,
  channelPosts,
  sourcePosts,
  expandedPostIds,
  setExpandedPostIds,
  commentingPostId,
  setCommentingPostId,
  commentDraft,
  setCommentDraft,
  commentTriggerRef,
  postMenuId,
  setPostMenuId,
  reportTarget,
  setReportTarget,
  lightbox,
  setLightbox,
  mediaScale,
  setMediaScale,
  mediaPosition,
  setMediaPosition,
  mediaGalleryOpen,
  setMediaGalleryOpen,
  mediaGalleryFilter,
  setMediaGalleryFilter,
  mediaItems,
  onVotePoll,
  onToggleReaction,
  onAddComment,
  onDeletePost,
  onEditPost,
  onPinPost,
  onUnpinPost,
  onSharePost,
  showToast,
  handlePinPost,
  handleUnpinPost,
  handleChannelPollVote,
  POST_REACTIONS,
  t,
  theme,
  isVideoMediaUrl,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <React.Fragment key={post.id}>
      <div
        className="relative flex items-start gap-2.5 p-4 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 shadow-lg shadow-black/40 transition hover:shadow-xl hover:shadow-black/60"
        data-testid={`channel-post-${post.id}`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
              <Radio className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm text-[var(--nova-text-primary)] truncate">{post.title}</span>
                {post.isPinned && (
                  <Pin className="w-3 h-3 text-amber-400" />
                )}
              </div>
              <div className="flex items-center gap-1.5 nova-caption text-[var(--nova-text-muted)]">
                <span>{post.time}</span>
                {post.views !== undefined && (
                  <span className="flex items-center gap-0.5">
                    <Eye className="w-2.5 h-2.5" />
                    {formatCount(post.views)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-end">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setPostMenuId(postMenuId === post.id ? null : post.id);
              }}
              className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={t('common.moreOptions', 'More options')}
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {postMenuId === post.id && (
              <div
                className="absolute right-0 top-7 z-20 w-40 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] p-1 shadow-lg shadow-black/40 animate-in fade-in zoom-in-95"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    showToast(t('channel.linkCopied'));
                    setPostMenuId(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                >
                  <Copy className="h-4 h-4" />
                  {t('channel.copyLink', 'Copy link')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSharePost(post.id);
                    setPostMenuId(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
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
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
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
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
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
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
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
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-red-400 transition hover:bg-red-500/10 min-h-[44px]"
                >
                  <Flag className="h-4 w-4" />
                  {t('channel.report', 'Report')}
                </button>
                {channel.isOwned && typeof onEditPost === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      onEditPost(post.id, { title: post.title, text: post.text, image: post.image, sticker: post.sticker, poll: post.poll });
                      setPostMenuId(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    {t('channel.editPost', 'Edit post')}
                  </button>
                )}
                {channel.isOwned && typeof onDeletePost === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeletePost(post.id);
                      setPostMenuId(null);
                      showToast(t('channel.postDeleted'));
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-red-400 transition hover:bg-red-500/10 min-h-[44px]"
                  >
                    <TrashX className="h-4 w-4" />
                    {t('channel.deletePost')}
                  </button>
                )}
                {channel.isOwned && typeof onPinPost === 'function' && typeof onUnpinPost === 'function' && (
                  <>
                    {!post.isPinned && (
                      <button
                        type="button"
                        onClick={() => handlePinPost(post.id)}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
                      >
                        <Pin className="h-4 w-4" />
                        {t('channel.pinPost', 'Pin post')}
                      </button>
                    )}
                    {post.isPinned && (
                      <button
                        type="button"
                        onClick={() => handleUnpinPost(post.id)}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-3 nova-caption text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] min-h-[44px]"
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

          {/* Media */}
          {post.image && (
            <div className="mt-3 relative rounded-xl overflow-hidden">
              <LazyMedia
                src={post.image}
                alt={post.title}
                className="w-full aspect-video object-cover"
              />
            </div>
          )}
          {post.images && post.images.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {post.images.slice(0, 4).map((img, idx) => (
                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden">
                  <LazyMedia
                    src={img}
                    alt={`${post.title} ${idx + 1}`}
                    className="w-full h-full object-cover"
                    eager
                  />
                </div>
              ))}
              {post.images.length > 4 && (
                <div className="relative aspect-square rounded-xl overflow-hidden bg-[var(--nova-surface-high)] flex items-center justify-center text-[var(--nova-text-muted)]">
                  +{post.images.length - 4}
                </div>
              )}
            </div>
          )}
          {post.video && (
            <div className="mt-3 relative rounded-xl overflow-hidden">
              <video
                src={post.video}
                poster={post.videoThumbnail}
                className="w-full aspect-video object-cover"
                playsInline
                controls
              />
            </div>
          )}

          {/* Body Text */}
          {post.text && (
            <div className="mt-3">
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
                  className="mt-1 nova-caption font-semibold text-[var(--nova-accent-color)] hover:underline"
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
            <div className="mt-3 flex justify-start pt-1">
              <StickerMedia
                sticker={post.sticker}
                className="h-20 w-20 object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                emojiClassName="text-3xl"
              />
            </div>
          )}

          {/* Interactive Poll in Channel Post */}
          {post.poll && (
            <div className="mt-3 pt-2 pb-1">
              <PollBubble
                poll={post.poll}
                onVote={handleChannelPollVote}
                onRetractVote={(pollId) => handleChannelPollVote(pollId, '')}
              />
            </div>
          )}

          {/* Reactions and engagement actions */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1">
            {post.reactions.map((reaction) => (
              <NovaReactionPill
                key={reaction.emoji}
                emoji={reaction.emoji}
                count={reaction.count}
                selected={reaction.userReacted}
                onClick={() => onToggleReaction(post.id, reaction.emoji)}
              />
            ))}

            {onToggleReaction && (
              <NovaReactionPicker
                label={t('common.react')}
                emojis={POST_REACTIONS}
                selectedEmojis={post.reactions
                  .filter((r) => r.userReacted)
                  .map((r) => r.emoji)}
                onSelect={(emoji) => onToggleReaction(post.id, emoji)}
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
              <span className="flex items-center gap-1 nova-caption font-medium text-[var(--nova-accent-color)]">
                <Check className="h-3 w-3" />
                {t('channel.youReacted')}
              </span>
            )}

            <div className="ml-auto flex items-center gap-1.5">
              {typeof post.views === 'number' && (
                <span className="flex items-center gap-1 px-1 nova-caption tabular-nums text-[var(--nova-text-muted)]">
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
                className="flex items-center gap-1.5 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] px-2.5 py-1 nova-caption font-medium text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] active:scale-95"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[var(--nova-text-muted)]" />
                <span>{t('channel.commentsCount', { count: post.commentsCount })}</span>
              </button>
              <NovaIconButton
                label={t('channel.sharePost')}
                icon={<Share2 />}
                size={32}
                className="border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] text-[var(--nova-text-muted)] hover:bg-[var(--nova-surface-high)] hover:text-[var(--nova-text-primary)]"
                onClick={() => onSharePost(post.id)}
              />
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );
};