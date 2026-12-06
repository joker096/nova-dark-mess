import React from 'react';
import { IconGift as Gift } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface GiftBubbleProps {
  gift: {
    code: string;
    plan: string;
    days: number;
    occasion: string;
    status: 'unclaimed' | 'claimed';
    note?: string;
  };
  isMine: boolean;
  busy?: boolean;
  onOpen?: () => void;
  t: TFunction<'translation', undefined>;
}

export const GiftBubble: React.FC<GiftBubbleProps> = ({
  gift,
  isMine,
  busy,
  onOpen,
  t,
}) => {
  const planLabels: Record<string, string> = {
    'premium-monthly': '1 Month Premium',
    'premium-yearly': '1 Year Premium',
    'premium-lifetime': 'Lifetime Premium',
  };

  const occasionIcons: Record<string, string> = {
    birthday: '🎂',
    holiday: '🎄',
    anniversary: '💍',
    congrats: '🎉',
    'just-because': '✨',
  };

  const planLabel = planLabels[gift.plan] || gift.plan;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-amber-500/10 to-amber-400/5 rounded-2xl border border-amber-400/30">
        <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
          <Gift className="w-6 h-6 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-[var(--nova-text-primary)]">
              {occasionIcons[gift.occasion] || '🎁'} {t('gift.menu', 'Gift')}
            </span>
            <span className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-400/30">
              {planLabel}
            </span>
          </div>
          <p className="nova-caption text-[var(--nova-text-secondary)] mt-0.5">
            {t('gift.duration', { days: gift.days })}
          </p>
          {gift.note && (
            <p className="nova-caption text-[var(--nova-text-muted)] mt-1 italic">
              "{gift.note}"
            </p>
          )}
        </div>
      </div>

      {gift.status === 'claimed' && (
        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-emerald-300">
          <Gift className="w-4 h-4" />
          <span className="text-xs font-medium">
            {isMine
              ? t('gift.claimedByYou')
              : t('gift.claimedByOther')}
          </span>
        </div>
      )}

      {gift.status === 'unclaimed' && !isMine && onOpen && (
        <button
          onClick={onOpen}
          disabled={busy}
          className="w-full py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {busy ? t('gift.opening') : t('gift.claim', { defaultValue: 'Claim Gift' })}
        </button>
      )}
    </div>
  );
};