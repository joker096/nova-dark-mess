import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  IconGift as Gift,
  IconStar as Star,
  IconAward as Award,
  IconSparkles as Sparkles,
  IconLock as Lock,
  IconCheck as Check,
  IconCopy as Copy,
  IconExternalLink as ExternalLink,
} from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import { CollectibleGift, CollectibleGiftSeries, getRarityColor, getRarityLabel, getOccasionLabel } from '../../lib/collectibleGifts';

interface CollectibleGiftBubbleProps {
  gift: CollectibleGift;
  series: CollectibleGiftSeries | undefined;
  isMine: boolean;
  onCopyCode?: (code: string) => void;
  onShare?: (gift: CollectibleGift, series: CollectibleGiftSeries) => void;
  onOpen?: () => void;
}

export const CollectibleGiftBubble: React.FC<CollectibleGiftBubbleProps> = React.memo(({
  gift,
  series,
  isMine,
  onCopyCode,
  onShare,
  onOpen,
}) => {
  const { t } = useLanguage();
  
  if (!series) {
    return (
      <div
        data-testid="collectible-gift-bubble"
        className="w-[270px] max-w-full rounded-2xl border border-[var(--nova-border-subtle)] bg-gradient-to-br from-amber-500/15 via-rose-500/5 to-violet-500/15 p-3 text-[var(--nova-text-primary)] shadow-lg shadow-black/25"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/40">
            <Gift className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight">{t('collectibleGift.gift', { defaultValue: 'Collectible Gift' })}</div>
            <div className="nova-caption text-[var(--nova-text-secondary)]/90">
              {t('collectibleGift.unknownSeries', { defaultValue: 'Unknown series' })}
            </div>
          </div>
        </div>
        <p className="mt-2 break-words nova-caption text-[var(--nova-text-secondary)]/90">
          {t('collectibleGift.seriesNotLoaded', { defaultValue: 'Series data not loaded' })}
        </p>
      </div>
    );
  }

  const isClaimed = !!gift.claimedBy;
  const isOwned = gift.claimedBy === 'me' || (typeof window !== 'undefined' && gift.claimedBy === localStorage.getItem('nova_device_id'));

  const rarityGradient = getRarityColor(series.rarity);
  const rarityLabel = getRarityLabel(series.rarity);
  const occasionLabel = t(`collectibleGift.occasion.${series.occasion === 'just-because' ? 'justBecause' : series.occasion}`, { defaultValue: getOccasionLabel(series.occasion) });

  const canClaim = !isMine && !isClaimed && onOpen;

  return (
    <div
      data-testid="collectible-gift-bubble"
      data-rarity={series.rarity}
      data-claimed={isClaimed}
      className={`w-[270px] max-w-full rounded-2xl border border-[var(--nova-border-subtle)] p-3 text-[var(--nova-text-primary)] shadow-lg shadow-black/25 relative overflow-hidden ${canClaim ? 'cursor-pointer hover:shadow-[var(--nova-accent-color)]/30 transition-shadow' : ''}`}
      style={{
        background: `linear-gradient(to bottom right, 
          hsl(from hsl(var(--nova-accent-hue, 20) 100% 50%) h s l / 0.15), 
          hsl(from hsl(var(--nova-accent-hue, 20) 100% 50%) h s l / 0.05), 
          hsl(280 50% 20% / 0.15))`,
      }}
      onClick={canClaim ? onOpen : undefined}
    >
      {/* Rarity glow border */}
      <div 
        className="absolute inset-0 rounded-2xl opacity-30 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, 
            hsl(from ${rarityGradient.replace('from-', '').replace('to-', '')} h s l / 0.4), 
            transparent 60%)`,
        }}
      />

      {/* Main Content */}
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
            <LazyMedia
              src={series.animationUrl || series.imageUrl || ''}
              alt={series.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-0.5 right-0.5">
              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full nova-caption font-semibold bg-gradient-to-r ${rarityGradient} text-white`}>
                <Star className="w-2 h-2" />
                {rarityLabel.slice(0, 3)}
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight truncate">{series.name}</div>
            <div className="flex items-center gap-1 nova-caption text-[var(--nova-text-secondary)]/90">
              <Sparkles className="h-2.5 w-2.5" />
              {occasionLabel}
            </div>
          </div>
        </div>

        {/* Series Info */}
        <div className="mb-2.5 flex items-center gap-1.5 nova-caption text-[var(--nova-text-muted)]">
          <span className="flex items-center gap-1">
            <Award className="h-2.5 w-2.5" />
            #{gift.serialNumber} / {series.totalSupply}
          </span>
          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full nova-caption font-semibold bg-gradient-to-r ${rarityGradient} text-white`}>
            <Star className="w-2.5 h-2.5" />
            {rarityLabel}
          </span>
        </div>

        {/* Gift Code / Status */}
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--nova-border-subtle)] pt-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {isClaimed ? (
              <>
                <Lock className="h-3 w-3 flex-shrink-0" />
                <span className="font-mono nova-caption truncate">
                  {isOwned ? gift.code : t('collectibleGift.claimedByOther', { defaultValue: 'Claimed' })}
                </span>
              </>
            ) : (
              <>
                <IconKey className="h-3 w-3 flex-shrink-0" />
                <span className="font-mono nova-caption truncate">
                  {isMine ? gift.code : '•••• •••• ••••'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            {isOwned && onCopyCode && (
              <button
                type="button"
                onClick={() => onCopyCode(gift.code)}
                className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                aria-label={t('common.copy', 'Copy code')}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
            {isOwned && onShare && (
              <button
                type="button"
                onClick={() => onShare(gift, series)}
                className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
                aria-label={t('common.share', 'Share')}
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Owned Badge */}
        {isOwned && (
          <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/30 px-2 py-1">
            <Check className="h-3 w-3 text-emerald-400" />
            <span className="nova-caption font-semibold text-emerald-400">
              {t('collectibleGift.owned', { defaultValue: 'In Your Collection' })}
            </span>
          </div>
        )}

        {/* Claimed by Other */}
        {isClaimed && !isOwned && (
          <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-amber-500/20 border border-amber-500/30 px-2 py-1">
            <Lock className="h-3 w-3 text-amber-300" />
            <span className="nova-caption font-medium text-amber-300">
              {t('collectibleGift.claimed', { defaultValue: 'Claimed' })}
            </span>
          </div>
        )}

        {/* Available */}
        {!isClaimed && !isMine && (
          <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 px-2 py-1">
            <IconKey className="h-3 w-3 text-[var(--nova-accent-color)]" />
            <span className="nova-caption font-semibold text-[var(--nova-accent-color)]">
              {t('collectibleGift.availableToClaim', { defaultValue: 'Available to Claim' })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
});

import { IconKey } from '@tabler/icons-react';