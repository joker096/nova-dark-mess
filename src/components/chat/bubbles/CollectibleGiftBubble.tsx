import React from 'react';
import { IconGift as Gift } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import type { TFunction } from 'i18next';

interface CollectibleGiftBubbleProps {
  gift: {
    id: string;
    seriesId: string;
    serialNumber: string;
    code: string;
    plan: string;
    claimedBy?: 'me' | 'other';
    claimedAt?: number;
    createdAt: number;
    signature: string;
    edition: number;
    issuedAt: number;
  };
  series: {
    id: string;
    name: string;
    description: string;
    icon: string;
    occasion: string;
    rarity: string;
    totalSupply: number;
    claimedCount: number;
    creatorFingerprint: string;
    creatorPublicKey: string;
    signature: string;
    plan: string;
    createdAt: number;
    edition: number;
  };
  isMine: boolean;
  onOpen?: () => void;
  t: TFunction<'translation', undefined>;
}

export const CollectibleGiftBubble: React.FC<CollectibleGiftBubbleProps> = ({
  gift,
  series,
  isMine,
  onOpen,
  t,
}) => {
  const rarityColors: Record<string, string> = {
    common: 'text-gray-400',
    uncommon: 'text-green-400',
    rare: 'text-blue-400',
    epic: 'text-purple-400',
    legendary: 'text-amber-400',
  };

  const occasionIcons: Record<string, React.ReactNode> = {
    birthday: <span>🎂</span>,
    holiday: <span>🎄</span>,
    anniversary: <span>💍</span>,
    congrats: <span>🎉</span>,
    'just-because': <span>✨</span>,
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 p-3 bg-[var(--nova-surface-raised)]/50 rounded-2xl border border-[var(--nova-border-subtle)]">
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-400/20 to-amber-500/10 flex items-center justify-center shrink-0">
          {series.icon ? (
            <LazyMedia src={series.icon} alt="" className="w-8 h-8" />
          ) : (
            <Gift className="w-7 h-7 text-amber-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-[var(--nova-text-primary)] truncate">{series.name}</span>
            <span className={`nova-caption font-semibold px-2 py-0.5 rounded-full ${rarityColors[series.rarity] || 'text-gray-400'} bg-[var(--nova-overlay-weak)]`}>
              {t(`collectibleGift.rarity.${series.rarity}`, { defaultValue: series.rarity })}
            </span>
          </div>
          <p className="nova-caption text-[var(--nova-text-muted)] truncate mt-0.5">{series.description}</p>
          <div className="flex items-center gap-2 mt-1 nova-caption text-[var(--nova-text-secondary)]">
            <span>{occasionIcons[series.occasion] || <span>🎁</span>} {t(`collectibleGift.occasion.${series.occasion}`, { defaultValue: series.occasion })}</span>
            <span>· #{gift.serialNumber} / {series.totalSupply || '?'}</span>
            <span>· #{gift.edition || 1}</span>
          </div>
        </div>
      </div>

      {gift.claimedBy && (
        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-emerald-300">
          <Gift className="w-4 h-4" />
          <span className="text-xs font-medium">
            {gift.claimedBy === 'me'
              ? t('collectibleGift.claimedByYou')
              : t('collectibleGift.claimedByOther')}
            {gift.claimedAt && (
              <span className="ml-1 nova-caption opacity-70">
                {' '}—{' '}
                {new Date(gift.claimedAt).toLocaleString()}
              </span>
            )}
          </span>
        </div>
      )}

      {!gift.claimedBy && gift.code && onOpen && (
        <button
          onClick={onOpen}
          className="w-full py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] font-semibold text-sm hover:opacity-90 transition"
        >
          {t('collectibleGift.claim', { defaultValue: 'Claim Gift' })}
        </button>
      )}
    </div>
  );
};