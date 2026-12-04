import React, { useEffect, useRef, useState } from 'react';
import { IconX as X, IconArrowUpRight as ArrowUpRight, IconInfoCircle as Info, IconEyeOff as EyeOff } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { Typography } from '../lib/ui';
import type { AdCampaign } from '../lib/ads/types';
import { getStoryAdErid, storyAdRequiresErid, STORY_AD_AUTO_ADVANCE_MS, DEFAULT_STORY_AD_CTA } from '../lib/ads/storyAds';
import { ADS_ENABLED } from '../lib/features';

interface StoryAdCardProps {
  campaign: AdCampaign;
  onClose: () => void;
  onClick: () => void;
  onView: () => void;
  autoAdvance?: boolean;
}

export const StoryAdCard: React.FC<StoryAdCardProps> = ({
  campaign,
  onClose,
  onClick,
  onView,
  autoAdvance = true,
}) => {
  const { t } = useLanguage();
  const [viewed, setViewed] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const viewTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ADS_ENABLED) return;
    const startTime = Date.now();
    viewTimerRef.current = window.setTimeout(() => {
      if (!viewed) {
        setViewed(true);
        onView();
      }
    }, 1000); // Count as viewed after 1 second

    return () => {
      if (viewTimerRef.current) window.clearTimeout(viewTimerRef.current);
    };
  }, [viewed, onView]);

  useEffect(() => {
    if (autoAdvance && !viewed) {
      const timer = window.setTimeout(() => {
        onClose(); // Auto-advance to next story
      }, STORY_AD_AUTO_ADVANCE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [autoAdvance, viewed, onClose]);

  const erid = getStoryAdErid(campaign);

  if (!ADS_ENABLED) return null;

  return (
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 z-[90] bg-black relative flex flex-col"
        role="article"
        aria-label={`${t('ads.label')}: ${campaign.headline}`}
        onClick={onClick}
      >
        {/* Background media */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          {campaign.imageUrl ? (
            <img
              src={campaign.imageUrl}
              alt=""
              className="w-full h-full object-cover"
              loading="eager"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br" style={{ background: campaign.accent }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        </div>

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
              <span className="text-white font-bold text-sm">{campaign.advertiserName.charAt(0)}</span>
            </div>
            <div>
              <p className="text-white font-semibold text-sm">{campaign.advertiserName}</p>
              <p className="text-white/70 text-xs">{campaign.category}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {storyAdRequiresErid() && erid && (
              <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur text-white/90 nova-caption font-medium">
                ЕРИД: {erid}
              </span>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowWhy(true); }}
              className="p-2 rounded-full bg-white/20 backdrop-blur text-white/90 hover:bg-white/30 transition"
              aria-label={t('ads.whyThisAd')}
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onClose(); }}
              className="p-2 rounded-full bg-white/20 backdrop-blur text-white/90 hover:bg-white/30 transition"
              aria-label={t('common.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <Typography.Title size="lg" as="h2" className="text-white mb-2 leading-tight">
            {campaign.headline}
          </Typography.Title>
          <p className="text-white/80 text-base leading-relaxed max-w-md mb-6">
            {campaign.body}
          </p>

          {/* CTA Button */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className="w-full max-w-xs mx-auto px-6 py-3.5 rounded-full bg-white text-black font-semibold text-base shadow-xl hover:bg-white/90 active:scale-[0.98] transition-all"
          >
            <span className="flex items-center justify-center gap-2">
              {campaign.ctaLabel || DEFAULT_STORY_AD_CTA}
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </button>

          {/* Ad label */}
          <div className="mt-4 flex items-center justify-center gap-1.5 text-white/50 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur font-medium">
              {t('ads.label')}
            </span>
            {erid && storyAdRequiresErid() && (
              <span className="px-2 py-0.5 rounded-full bg-white/10 backdrop-blur font-mono nova-caption">
                ЕРИД: {erid}
              </span>
            )}
          </div>
        </div>

        {/* Swipe hint */}
        <div className="relative z-10 absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 text-white/50 text-xs animate-bounce">
          <span>Свайпните для продолжения</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V4" /></svg>
        </div>
      </div>

      {/* Why this ad sheet */}
      {showWhy && (
        <div
          className="fixed inset-0 z-[99] flex items-end justify-center bg-black/80 backdrop-blur p-4"
          onClick={() => setShowWhy(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0b0c10] border border-white/10 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <Typography.Title size="sm" className="text-white">{t('ads.whyTitle')}</Typography.Title>
              <button
                type="button"
                onClick={() => setShowWhy(false)}
                className="p-2 rounded-full bg-white/10 text-white/70 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-white/70 text-sm">
              <p>{t('ads.whyBody')}</p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">✓ {t('ads.whyPoint1')}</li>
                <li className="flex items-start gap-2">✓ {t('ads.whyPoint2')}</li>
                <li className="flex items-start gap-2">✓ {t('ads.whyPoint3')}</li>
              </ul>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                {t('ads.whyContext', { advertiser: campaign.advertiserName })}
              </div>
              {erid && (
                <div className="p-3 rounded-xl bg-[#ff4e18]/20 border border-[#ff4e18]/30">
                  <p className="font-medium text-[#ff4e18] mb-1">{t('ads.erid.erid')}</p>
                  <p className="font-mono text-xs text-white/80">{erid}</p>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => { setShowWhy(false); onClose(); }}
                className="w-full py-2.5 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition"
              >
                {t('ads.hideAd')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};