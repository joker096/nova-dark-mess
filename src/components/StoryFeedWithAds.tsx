import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { IconArrowDown as ArrowDown, IconRotate as RotateCcw } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import type { Story } from '../types/messenger';
import type { AdCampaign } from '../lib/ads/types';
import { ADS_ENABLED } from '../lib/features';
const StoryViewer = React.lazy(() => import('./StoryViewer').then((m) => ({ default: m.StoryViewer })));

import { StoryAdCard } from './StoryAdCard';
import {
  injectStoryAds,
  recordStoryAdImpression,
  recordStoryAdView,
  recordStoryAdClick,
  type StoryFeedItem,
} from '../lib/ads/storyAds';
import { haptics } from '../lib/ui/haptics';

interface StoryFeedWithAdsProps {
  stories: Story[];
  campaigns: AdCampaign[];
  initialIndex: number;
  onClose: () => void;
  onViewed?: (storyId: string) => void;
  onDelete?: (storyId: string) => void;
  onToggleReaction?: (storyId: string, emoji: string) => void;
  now?: number;
}

const PULL_THRESHOLD = 60;
const MAX_PULL_DISTANCE = 80;

export const StoryFeedWithAds: React.FC<StoryFeedWithAdsProps> = ({
  stories,
  campaigns,
  initialIndex,
  onClose,
  onViewed,
  onDelete,
  onToggleReaction,
  now = Date.now(),
}) => {
  const { t } = useLanguage();
  const [feedItems, setFeedItems] = useState<import('../lib/ads/storyAds').StoryFeedItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [statusesViewedThisSession, setStatusesViewedThisSession] = useState(0);
  const [adsViewedToday, setAdsViewedToday] = useState<number>(() => {
    try {
      const today = new Date().toDateString();
      const raw = localStorage.getItem('nova_story_ads_session');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === today) return parsed.viewed;
      }
    } catch {}
    return 0;
  });

  // Pull-to-refresh state
  const [pullDistance, setPullDistance] = useState(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const pullStartYRef = useRef<number>(0);
  const isPullingRef = useRef(false);

  // Build feed with ads
  useEffect(() => {
    const items = injectStoryAds(stories, campaigns, statusesViewedThisSession, adsViewedToday);
    setFeedItems(items);
  }, [stories, campaigns, statusesViewedThisSession, adsViewedToday]);

  // Handle navigation within feed (including ads)
  const handleAdvance = useCallback(() => {
    if (currentIndex >= feedItems.length - 1) {
      onClose();
      return;
    }
    const nextItem = feedItems[currentIndex + 1];
    if (nextItem.type === 'story') {
      setStatusesViewedThisSession((prev) => prev + 1);
    }
    setCurrentIndex((prev) => prev + 1);
  }, [currentIndex, feedItems.length, onClose, adsViewedToday, setAdsViewedToday]);

  const handleGoPrev = useCallback(() => {
    if (currentIndex <= 0) return;
    const prevItem = feedItems[currentIndex - 1];
    if (prevItem.type === 'story') {
      setStatusesViewedThisSession((prev) => Math.max(0, prev - 1));
    }
    setCurrentIndex((prev) => prev - 1);
  }, [currentIndex, feedItems]);

  const handleAdClose = useCallback(() => {
    handleAdvance();
  }, [handleAdvance]);

  const handleAdClick = useCallback(() => {
    const item = feedItems[currentIndex];
    if (item.type === 'ad') {
      recordStoryAdClick(item.campaign.id);
    }
  }, [currentIndex, feedItems]);

  const handleAdView = useCallback(() => {
    const item = feedItems[currentIndex];
    if (item.type === 'ad') {
      recordStoryAdView(item.campaign.id);
      setAdsViewedToday((prev) => prev + 1);
    }
  }, [currentIndex, feedItems]);

  const handleStoryViewed = useCallback((storyId: string) => {
    onViewed?.(storyId);
  }, [onViewed]);

  // Pull-to-refresh handlers
  const handlePullStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    isPullingRef.current = true;
    pullStartYRef.current = e.touches[0].clientY;
  }, []);

  const handlePullMove = useCallback((e: React.TouchEvent) => {
    if (!isPullingRef.current || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - pullStartYRef.current;
    if (dy > 0) {
      e.preventDefault();
      setPullDistance(Math.min(dy * 0.5, MAX_PULL_DISTANCE));
      if (pullDistance > PULL_THRESHOLD && !isPullRefreshing) {
        haptics.light();
      }
    }
  }, [pullDistance, isPullRefreshing]);

  const handlePullEnd = useCallback(async () => {
    if (!isPullingRef.current) return;
    isPullingRef.current = false;
    if (pullDistance > PULL_THRESHOLD && !isPullRefreshing) {
      setIsPullRefreshing(true);
      haptics.medium();
      
      // Actual refresh logic - reload stories and campaigns
      try {
        // Trigger a re-fetch by updating a timestamp or calling a refresh callback
        // For now, we just rebuild the feed with current data
        const items = injectStoryAds(stories, campaigns, statusesViewedThisSession, adsViewedToday);
        setFeedItems(items);
      } catch (error) {
        console.warn('[StoryFeedPullToRefresh] Refresh failed:', error);
      } finally {
        setIsPullRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, isPullRefreshing, stories, campaigns, statusesViewedThisSession, adsViewedToday]);

  const currentItem = feedItems[currentIndex];

  if (!currentItem) {
    onClose();
    return null;
  }

  // Render current item (story or ad)
  const renderCurrentItem = () => {
    if (currentItem.type === 'story') {
      return (
        <Suspense fallback={null}>
          <StoryViewer
            stories={stories}
            initialIndex={stories.findIndex((s) => s.id === currentItem.story.id)}
          onClose={onClose}
          onViewed={handleStoryViewed}
          onDelete={onDelete}
          onToggleReaction={onToggleReaction}
          now={now}
        />
        </Suspense>
      );
    } else {
      return (
        <StoryAdCard
          campaign={currentItem.campaign}
          onClose={handleAdClose}
          onClick={handleAdClick}
          onView={handleAdView}
          autoAdvance={true}
        />
      );
    }
  };

  if (!ADS_ENABLED) {
    return (
      <div
        onTouchStart={handlePullStart}
        onTouchMove={handlePullMove}
        onTouchEnd={handlePullEnd}
        onTouchCancel={handlePullEnd}
      >
        {isPullRefreshing && (
          <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center h-12 bg-[var(--nova-canvas)] border-b border-[var(--nova-border-color)] animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
              <span className="text-xs text-[var(--nova-text-primary)]">{t('common.refreshing')}</span>
            </div>
          </div>
        )}
        <Suspense fallback={null}>
          <StoryViewer
            stories={stories}
            initialIndex={initialIndex}
            onClose={onClose}
            onViewed={onViewed}
            onDelete={onDelete}
            onToggleReaction={onToggleReaction}
            now={now}
          />
        </Suspense>
        {pullDistance > 0 && !isPullRefreshing && (
          <div
            className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center bg-[var(--nova-canvas)] border-b border-[var(--nova-border-color)] animate-in slide-in-from-top-2 duration-150"
            style={{ height: pullDistance }}
          >
            <div className="flex items-center gap-2">
              {pullDistance > PULL_THRESHOLD ? (
                <>
                  <RotateCcw className="w-5 h-5 text-[var(--nova-accent-color)]" />
                  <span className="text-xs text-[var(--nova-text-primary)]">{t('common.releaseToRefresh')}</span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-5 h-5" />
                  <span className="text-xs text-[var(--nova-text-muted)]">{t('common.pullToRefresh')}</span>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onTouchStart={handlePullStart}
      onTouchMove={handlePullMove}
      onTouchEnd={handlePullEnd}
      onTouchCancel={handlePullEnd}
    >
      {isPullRefreshing && (
        <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center h-12 bg-[var(--nova-canvas)] border-b border-[var(--nova-border-color)] animate-in slide-in-from-top-2 duration-150">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
            <span className="text-xs text-[var(--nova-text-primary)]">{t('common.refreshing')}</span>
          </div>
        </div>
      )}
      {renderCurrentItem()}
      {pullDistance > 0 && !isPullRefreshing && (
        <div
          className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center bg-[var(--nova-canvas)] border-b border-[var(--nova-border-color)] animate-in slide-in-from-top-2 duration-150"
          style={{ height: pullDistance }}
        >
          <div className="flex items-center gap-2">
            {pullDistance > PULL_THRESHOLD ? (
              <>
                <RotateCcw className="w-5 h-5 text-[var(--nova-accent-color)]" />
                <span className="text-xs text-[var(--nova-text-primary)]">{t('common.releaseToRefresh')}</span>
              </>
            ) : (
              <>
                <ArrowDown className="w-5 h-5" />
                <span className="text-xs text-[var(--nova-text-muted)]">{t('common.pullToRefresh')}</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};