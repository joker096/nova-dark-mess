import React from 'react';
import { IconX as X, IconEye as Eye, IconUsers as Users, IconMessageCircle as MessageCircle, IconHeart as Heart, IconShare2 as Share2, IconTrendingUp as TrendingUp, IconTrendingDown as TrendingDown, IconCurrencyDollar as DollarSign, IconClick as MousePointerClick, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconMessageShare as MessageShare, IconPlayerPlay as Play } from '@tabler/icons-react';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { formatCount } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import { StatCard } from './StatCard';
import type { TFunction } from 'i18next';

interface ChannelStatsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  channel: any;
  channelPosts: any[];
  totalViews: number;
  totalReactions: number;
  totalComments: number;
  totalForwards: number;
  viewsTrend: { value: string; positive: boolean };
  subscribersTrend: { value: string; positive: boolean };
  postsTrend: { value: string; positive: boolean };
  reactionsTrend: { value: string; positive: boolean };
  commentsTrend: { value: string; positive: boolean };
  forwardsTrend: { value: string; positive: boolean };
  growthData: Array<{ label: string; value: number }>;
  topPosts: any[];
  statsPeriod: '7d' | '30d' | 'all';
  setStatsPeriod: (period: '7d' | '30d' | 'all') => void;
  adStatsLoading: boolean;
  adStats: any;
  mediaItems: Array<{ type: 'image' | 'video'; url: string; thumbnail?: string; alt: string }>;
  onSetPostAnalyticsOpen: (post: any) => void;
  onExportStats: () => void;
  t: TFunction<'translation', undefined>;
}

export const ChannelStatsPanel: React.FC<ChannelStatsPanelProps> = ({
  isOpen,
  onClose,
  channel,
  channelPosts,
  totalViews,
  totalReactions,
  totalComments,
  totalForwards,
  viewsTrend,
  subscribersTrend,
  postsTrend,
  reactionsTrend,
  commentsTrend,
  forwardsTrend,
  growthData,
  topPosts,
  statsPeriod,
  setStatsPeriod,
  adStatsLoading,
  adStats,
  mediaItems,
  onSetPostAnalyticsOpen,
  onExportStats,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-3xl bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-xl shadow-lg p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('channel.statistics', 'Statistics')}</h2>
          <button onClick={onClose} aria-label={t('a11y.closeStatistics')} className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-w-[44px] min-h-[44px]`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="nova-caption text-[var(--nova-text-tertiary)]">{t('channel.statsPeriod', 'Period:')}</span>
          {(['7d', '30d', 'all'] as const).map((period) => (
            <button
              key={period}
              className={`px-4 py-2 rounded-lg nova-caption font-medium transition min-h-[44px] flex items-center ${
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label={t('channel.statsViews', 'Views')} value={formatCount(totalViews)} icon={<Eye className="w-5 h-5" />} color="text-blue-400" trend={viewsTrend} t={t} />
          <StatCard label={t('channel.statsSubscribers', 'Subscribers')} value={formatCount(channel?.subscribers ?? 0)} icon={<Users className="w-5 h-5" />} color="text-green-400" trend={subscribersTrend} t={t} />
          <StatCard label={t('channel.statsPosts', 'Posts')} value={formatCount(channelPosts.length)} icon={<MessageCircle className="w-5 h-5" />} color="text-purple-400" trend={postsTrend} t={t} />
          <StatCard label={t('channel.statsReactions', 'Reactions')} value={formatCount(totalReactions)} icon={<Heart className="w-5 h-5" />} color="text-red-400" trend={reactionsTrend} t={t} />
          <StatCard label={t('channel.statsComments', 'Comments')} value={formatCount(totalComments)} icon={<MessageShare className="w-5 h-5" />} color="text-yellow-400" trend={commentsTrend} t={t} />
          <StatCard label={t('channel.statsForwards', 'Forwards')} value={formatCount(totalForwards)} icon={<Share2 className="w-5 h-5" />} color="text-cyan-400" trend={forwardsTrend} t={t} />
        </div>

        <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
          <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.statsGrowth', 'Growth')}</h3>
          <div className="h-32 flex items-end justify-between gap-1">
            {growthData.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-[var(--nova-accent-color)]/50 rounded-t transition-all duration-300 hover:bg-[var(--nova-accent-color)] cursor-pointer"
                  style={{ height: `${Math.max(20, day.value * 60)}%` }}
                  title={`${day.label}: ${formatCount(day.value)}`}
                />
                <span className="nova-caption text-[var(--nova-text-tertiary)]">{day.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
          <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.statsTopPosts', 'Top posts by engagement')}</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {topPosts.slice(0, 5).map((post) => (
              <div key={post.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
                <div className="w-10 h-10 rounded-lg bg-[var(--nova-surface-raised)] flex items-center justify-center text-[var(--nova-text-tertiary)] shrink-0">
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[var(--nova-text-primary)] truncate">{post.title}</p>
                    <p className="nova-caption text-[var(--nova-text-tertiary)]">
                      {formatCount(post.views ?? 0)} views · {formatCount(post.reactions?.reduce((acc: number, r: { count: number }) => acc + r.count, 0) ?? 0)} reactions
                    </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSetPostAnalyticsOpen(post)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] nova-caption font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition min-h-[44px] flex items-center"
                >
                  {t('channel.viewAnalytics', 'View analytics')}
                </button>
              </div>
            ))}
          </div>
        </div>

        {!channel.isOwned ? null : (
          <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)] flex items-center gap-2">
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
                <StatCard label={t('channel.statsAdImpressions', 'Impressions')} value={formatCount(adStats.impressions)} icon={<Eye className="w-5 h-5" />} color="text-blue-400" t={t} />
                <StatCard label={t('channel.statsAdClicks', 'Clicks')} value={formatCount(adStats.clicks)} icon={<MousePointerClick className="w-5 h-5" />} color="text-green-400" t={t} />
                <StatCard label={t('channel.statsAdCTR', 'CTR')} value={`${adStats.ctr}%`} icon={<TrendingUp className="w-5 h-5" />} color="text-purple-400" t={t} />
                <StatCard label={t('channel.statsAdRevenue', 'Revenue')} value={`${(adStats.revenueCents / 100).toFixed(2)}`} icon={<DollarSign className="w-5 h-5" />} color="text-amber-400" t={t} />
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
                <p className="nova-caption text-[var(--nova-text-tertiary)] mt-1">{t('channel.statsPayoutNote', '50% revenue share. Actual payout may vary.')}</p>
              </div>
              </>
            ) : (
              <div className="text-center py-4 text-[var(--nova-text-tertiary)]">
                <p className="text-sm">{t('channel.statsNoAdData', 'No ad data available for this period')}</p>
                <p className="nova-caption mt-1">{t('channel.statsAdDataNote', 'Ad revenue appears when advertisers run campaigns in your channel.')}</p>
              </div>
            )}
          </div>
        )}

        <div className="border-t border-[var(--nova-border)] pt-4 space-y-3">
          <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.statsMedia', 'Media Gallery')}</h3>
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
                      <Play className="w-6 h-6 text-[var(--nova-text-primary)]" />
                    </div>
                  </>
                )}
                <div className="absolute bottom-1 right-1 p-1 bg-black/50 rounded nova-caption text-[var(--nova-text-primary)]">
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
          <button onClick={onClose} className="flex-1 px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-surface-hover)]">
            {t('common.close')}
          </button>
          <button
            className="flex-1 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold hover:opacity-90 min-h-[44px] min-w-[44px]"
            onClick={onExportStats}
          >
            {t('channel.statsExport', 'Export')}
          </button>
        </div>
      </div>
    </div>
  );
};