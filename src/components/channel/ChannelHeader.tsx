import React from 'react';
import {
  IconArrowLeft as ArrowLeft,
  IconSearch as Search,
  IconShare2 as Share2,
  IconVolume2 as Volume2,
  IconVolumeOff as VolumeX,
  IconPlus as Plus,
  IconChevronLeft as ChevronLeft,
  IconChevronRight as ChevronRight,
  IconChevronDown as ChevronDown,
  IconChevronUp as ChevronUp,
  IconBell as Bell,
  IconBellOff as BellOff,
  IconClock as Clock,
  IconCopy as Copy,
  IconCheck as Check,
  IconRadio as Radio,
  IconMoodPlus as SmilePlus,
  IconPencil as PenSquare,
  IconX as X,
  IconEye as Eye,
  IconEyeOff as EyeOff,
  IconLock as Lock,
  IconBookmark as Bookmark,
  IconLanguage as Language,
  IconFlag as Flag,
  IconCalendar as Calendar,
  IconPin as Pin,
  IconMapPinOff as PinOff,
  IconUsers as Users,
  IconHeart as Heart,
  IconZoomIn as ZoomIn,
  IconZoomOut as ZoomOut,
  IconDownload as Download,
  IconMessageShare as MessageShare,
  IconMessageCircle as MessageCircle,
  IconTrendingUp as TrendingUp,
  IconTrendingDown as TrendingDown,
  IconCurrencyDollar as DollarSign,
  IconChartBar as BarChart3,
  IconSelector as ChevronsUpDown,
  IconDotsVertical as MoreVertical,
  IconClick as MousePointerClick,
  IconPlayerPlay as Play,
  IconTrash as TrashX,
  IconPhotoVideo as PhotoVideo,
  IconPhoto as Photo,
  IconVideo as Video,
  IconLayoutGrid as Grid,
  IconLayoutGrid as GridAlt,
} from '@tabler/icons-react';
import { NovaIconButton, NovaMenu, NovaSearchField, Avatar, Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { TOUCH_TARGET, ICON_SIZE } from '../../lib/ui/designTokens';
import { isSubscribed, setSubscribed, isNotificationsEnabled, setNotificationsEnabledForChannel } from '../../lib/social/channelSubscriptions';
import { buildDeepLink } from '../../lib/network/deepLinks';
import { formatCount } from '../../lib/ui';
import { useLanguage } from '../../context/LanguageContext';

interface ChannelHeaderProps {
  channel: any;
  channelId: string;
  headerCollapsed: boolean;
  onToggleHeader: () => void;
  onBack: () => void;
  onSelectChannel: (channelId: string) => void;
  onCreateChannel: (draft: any) => any;
  onDeleteChannel: (channelId: string) => void;
  onDeleteChannels: (channelIds: string[]) => void;
  onOpenStats: () => void;
  onManageAdmins: () => void;
  onToggleReaction: (postId: string, emoji: string) => void;
  availableChannels: any[];
  setSwitcherOpen: (open: boolean) => void;
  setCreateChannelOpen: (open: boolean) => void;
  setPostComposerOpen: (open: boolean) => void;
  setEditingPost: (post: any) => void;
  setPostMenuId: (id: string | null) => void;
  setReportTarget: (target: any) => void;
  setLightbox: (lightbox: any) => void;
  setMediaScale: (scale: number) => void;
  setMediaPosition: (position: any) => void,
  setMediaGalleryOpen: (open: boolean) => void,
  setMediaGalleryFilter: (filter: any) => void,
  t: (key: string, params?: any) => string,
  theme: any,
  subscribed: boolean,
  notificationsEnabled: boolean,
  toggleSubscription: () => void,
  toggleNotifications: () => void,
  showToast: (message: string) => void,
  channelFeed: any,
  channelAccess: any,
  paidChannel: boolean,
  feedLocked: boolean,
  subscriberFeed: boolean,
  postCreatedAt: (post: any) => number,
  dayKey: (date: number) => number,
  startOfDay: (date: number) => number,
  KYIV_CHANNEL_ID: string,
  selectedDay: number,
  setSelectedDay: (day: number) => void,
  focusDate: number,
  setFocusDate: (date: number) => void,
  isMonthPickerOpen: boolean,
  setIsMonthPickerOpen: (open: boolean) => void,
  dateScrubberRef: React.RefObject<HTMLDivElement>,
  channelPosts: any[],
  postCreatedAtFn: (post: any) => number,
  now: number,
}

export const ChannelHeader: React.FC<ChannelHeaderProps> = ({
  channel,
  channelId,
  headerCollapsed,
  onToggleHeader,
  onBack,
  onSelectChannel,
  onCreateChannel,
  onDeleteChannel,
  onDeleteChannels,
  onOpenStats,
  onManageAdmins,
  onToggleReaction,
  availableChannels,
  setSwitcherOpen,
  setCreateChannelOpen,
  setPostComposerOpen,
  setEditingPost,
  setPostMenuId,
  setReportTarget,
  setLightbox,
  setMediaScale,
  setMediaPosition,
  setMediaGalleryOpen,
  setMediaGalleryFilter,
  t,
  theme,
  subscribed,
  notificationsEnabled,
  toggleSubscription,
  toggleNotifications,
  showToast,
  channelFeed,
  channelAccess,
  paidChannel,
  feedLocked,
  subscriberFeed,
  postCreatedAt,
  dayKey,
  startOfDay,
  KYIV_CHANNEL_ID,
  selectedDay,
  setSelectedDay,
  focusDate,
  setFocusDate,
  isMonthPickerOpen,
  setIsMonthPickerOpen,
  dateScrubberRef,
  channelPosts,
  postCreatedAtFn,
  now,
}) => {
  const { t: tLang } = useLanguage();

  if (!channel) return null;

  const renderHeader = () => (
    <div className={`sticky top-0 z-20 transition-all duration-300 ${headerCollapsed ? 'h-16' : 'h-auto'}`}>
      <div className="flex items-center justify-between px-3 sm:px-4 h-16 shrink-0 bg-[var(--nova-canvas)]/90 backdrop-blur-xl border-b border-[var(--nova-border-subtle)]/60">
        <NovaIconButton
          label={t('common.back')}
          icon={<ArrowLeft />}
          size={36}
          variant="ghost"
          onClick={onBack}
        />
        <div className="flex-1 flex items-center justify-center min-w-0">
          <h1 className="truncate text-base font-semibold text-[var(--nova-text-primary)] tracking-tight">
            {channel.name}
          </h1>
        </div>
        <div className="flex items-center gap-0.5">
          <NovaIconButton
            label={t('channel.search', 'Search')}
            icon={<Search />}
            size={36}
            variant="ghost"
            onClick={() => { /* open search */ }}
          />
          <NovaIconButton
            label={t('channel.switcher', 'Switch channel')}
            icon={<Grid />}
            size={36}
            variant="ghost"
            onClick={() => setSwitcherOpen(true)}
          />
          <NovaIconButton
            label={t('channel.settings', 'Settings')}
            icon={<MoreVertical />}
            size={36}
            variant="ghost"
            onClick={() => { /* open settings */ }}
          />
        </div>
      </div>
      {!headerCollapsed && (
        <div className="px-3 sm:px-4 pb-3 pt-1 border-b border-[var(--nova-border-subtle)]/60 bg-[var(--nova-canvas)]/90 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Avatar
                src={channel.avatar}
                name={channel.name}
                size={40}
                forceInitials={!!channel.isChannel}
                border
              />
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[var(--nova-text-primary)] truncate">{channel.name}</p>
                <p className="nova-caption text-[var(--nova-text-muted)]">
                  {channel.subscribers !== undefined ? formatCount(channel.subscribers) + ' ' + t('channel.subscribers', 'subscribers') : ''}
                  {channel.views !== undefined ? ' · ' + formatCount(channel.views) + ' ' + t('channel.views', 'views') : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <NovaIconButton
                label={subscribed ? t('channel.unsubscribe') : t('channel.subscribe')}
                icon={<Bell />}
                size={36}
                variant={subscribed ? 'solid' : 'ghost'}
                className={subscribed ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)]' : ''}
                onClick={toggleSubscription}
              />
              <NovaIconButton
                label={notificationsEnabled ? t('channel.notificationsOn') : t('channel.notificationsOff')}
                icon={notificationsEnabled ? <Bell /> : <BellOff />}
                size={36}
                variant={notificationsEnabled ? 'solid' : 'ghost'}
                className={notificationsEnabled ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)]' : ''}
                onClick={toggleNotifications}
              />
              <NovaIconButton
                label={t('channel.shareChannel', 'Share')}
                icon={<Share2 />}
                size={36}
                variant="ghost"
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({ title: channel.name, url: buildDeepLink({ type: 'channel', id: channel.id }) });
                  } else {
                    navigator.clipboard.writeText(buildDeepLink({ type: 'channel', id: channel.id }));
                    showToast(t('channel.linkCopied'));
                  }
                }}
              />
              <NovaIconButton
                label={t('channel.stats', 'Statistics')}
                icon={<BarChart3 />}
                size={36}
                variant="ghost"
                onClick={onOpenStats}
              />
              {channel.isOwned && (
                <NovaIconButton
                  label={t('channel.manageAdmins', 'Manage admins')}
                  icon={<Users />}
                  size={36}
                  variant="ghost"
                  onClick={onManageAdmins}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return renderHeader();
};