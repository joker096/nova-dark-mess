import React from 'react';
import { IconX as X, IconEye as Eye, IconHeart as Heart, IconMessageShare as MessageShare, IconShare2 as Share2, IconTrendingUp as TrendingUp, IconTrendingDown as TrendingDown, IconCurrencyDollar as DollarSign, IconClick as MousePointerClick, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconMessageCircle as MessageCircle } from '@tabler/icons-react';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { formatCount } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import { StatCard } from './StatCard';
import type { TFunction } from 'i18next';

interface PostAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: any;
  t: TFunction<'translation', undefined>;
}

export const PostAnalyticsModal: React.FC<PostAnalyticsModalProps> = ({
  isOpen,
  onClose,
  post,
  t,
}) => {
  if (!isOpen || !post) return null;

  const totalReactions = post.reactions?.reduce((acc: number, r: any) => acc + r.count, 0) ?? 0;
  const engagementRate = post.views ? (totalReactions / post.views * 100) : 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-2xl bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-xl shadow-lg p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('channel.postAnalytics', 'Post Analytics')}</h2>
          <button onClick={onClose} aria-label={t('a11y.closePostAnalytics')} className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-w-[44px] min-h-[44px]`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
            <div className="w-10 h-10 rounded-lg bg-[var(--nova-surface-raised)] flex items-center justify-center text-[var(--nova-text-tertiary)] shrink-0">
              <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-[var(--nova-text-primary)] truncate">{post.title}</p>
              <p className="nova-caption text-[var(--nova-text-tertiary)]">
                {t('channel.postId', 'Post ID:')} <span className="font-mono">{post.id}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label={t('channel.statsViews', 'Views')} value={formatCount(post.views ?? 0)} icon={<Eye className="w-5 h-5" />} color="text-blue-400" t={t} />
            <StatCard label={t('channel.statsReactions', 'Reactions')} value={formatCount(totalReactions)} icon={<Heart className="w-5 h-5" />} color="text-red-400" t={t} />
            <StatCard label={t('channel.statsComments', 'Comments')} value={formatCount(post.commentsCount ?? 0)} icon={<MessageShare className="w-5 h-5" />} color="text-yellow-400" t={t} />
            <StatCard label={t('channel.statsForwards', 'Forwards')} value={formatCount(post.forwardsCount ?? 0)} icon={<Share2 className="w-5 h-5" />} color="text-cyan-400" t={t} />
          </div>

          <div className="border-t border-[var(--nova-border)] pt-3 space-y-2">
            <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.postReactionBreakdown', 'Reaction breakdown')}</h3>
            <div className="flex flex-wrap gap-2">
              {post.reactions?.map((reaction: any) => (
                <div key={reaction.emoji} className="px-3 py-1.5 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border)] text-sm">
                  <span className="text-lg">{reaction.emoji}</span>
                  <span className="ml-1 font-medium text-[var(--nova-text-primary)]">{formatCount(reaction.count)}</span>
                </div>
              ))}
              {(!post.reactions || post.reactions.length === 0) && (
                <span className="text-[var(--nova-text-tertiary)] text-sm">{t('channel.noReactions', 'No reactions yet')}</span>
              )}
            </div>
          </div>

          <div className="border-t border-[var(--nova-border)] pt-3 space-y-2">
            <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.postEngagementRate', 'Engagement rate')}</h3>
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
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - engagementRate / 100)}`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 500ms ease-out' }}
                  />
                </svg>
                <span className="absolute text-center">
                  <span className="text-lg font-bold text-[var(--nova-text-primary)]">
                    {engagementRate.toFixed(1)}%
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
                    style={{ width: `${Math.min(100, engagementRate)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {post.image || (post.images && post.images.length > 0) ? (
            <div className="border-t border-[var(--nova-border)] pt-3 space-y-2">
              <h3 className="nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-tertiary)]">{t('channel.postMedia', 'Media')}</h3>
              <div className="grid grid-cols-3 gap-2">
                {post.image && (
                  <div className="aspect-square rounded-lg overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
                    <LazyMedia src={post.image} alt={post.title} className="w-full h-full object-cover" />
                  </div>
                )}
                {post.images?.map((img: string, idx: number) => (
                  <div key={idx} className="aspect-square rounded-lg overflow-hidden bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
                    <LazyMedia src={img} alt={`${post.title} ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <button onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold hover:opacity-90 min-h-[44px]">
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};