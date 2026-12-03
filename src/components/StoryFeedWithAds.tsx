import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { Story } from '../types/messenger';
import type { AdCampaign } from '../lib/ads/types';
import { ADS_ENABLED } from '../lib/features';
import { StoryViewer } from './StoryViewer';
import { StoryAdCard } from './StoryAdCard';
import {
  injectStoryAds,
  recordStoryAdImpression,
  recordStoryAdView,
  recordStoryAdClick,
  type StoryFeedItem,
} from '../lib/ads/storyAds';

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

  const currentItem = feedItems[currentIndex];

  if (!currentItem) {
    onClose();
    return null;
  }

  // Render current item (story or ad)
  const renderCurrentItem = () => {
    if (currentItem.type === 'story') {
      return (
        <StoryViewer
          stories={stories}
          initialIndex={stories.findIndex((s) => s.id === currentItem.story.id)}
          onClose={onClose}
          onViewed={handleStoryViewed}
          onDelete={onDelete}
          onToggleReaction={onToggleReaction}
          now={now}
        />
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
      <StoryViewer
        stories={stories}
        initialIndex={initialIndex}
        onClose={onClose}
        onViewed={onViewed}
        onDelete={onDelete}
        onToggleReaction={onToggleReaction}
        now={now}
      />
    );
  }

  return <>{renderCurrentItem()}</>;
};