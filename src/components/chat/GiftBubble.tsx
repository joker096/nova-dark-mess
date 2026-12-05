import React from 'react';
import { IconGift as Gift, IconCheck as Check, IconClock as Clock, IconLock as Lock, IconCalendar as Calendar } from '@tabler/icons-react';
import { GiftData } from '../../types/messenger';
import { maskGiftCode } from '../../lib/gifts';
import { useLanguage } from '../../context/LanguageContext';

interface GiftBubbleProps {
  gift: GiftData;
  isMine: boolean;
  busy?: boolean;
  onOpen?: () => void;
}

const OCCASION_ICONS: Record<string, React.ReactNode> = {
  birthday: <span className="text-lg">🎂</span>,
  holiday: <span className="text-lg">🎄</span>,
  anniversary: <span className="text-lg">💍</span>,
  congrats: <span className="text-lg">🎉</span>,
  'just-because': <span className="text-lg">🎁</span>,
};

/**
 * A Premium gift inside the transcript. The raw NOVA-GIFT code never leaves the
 * encrypted payload or this card: the sender only sees a masked tail, and the
 * code is erased from the message as soon as the recipient activates it.
 */
export const GiftBubble: React.FC<GiftBubbleProps> = React.memo(({ gift, isMine, busy, onOpen }) => {
  const { t } = useLanguage();
  const claimed = gift.status === 'claimed';

  return (
    <div
      data-testid="gift-bubble"
      data-gift-status={gift.status}
      className="w-[270px] max-w-full rounded-2xl border border-[var(--nova-border-subtle)] bg-gradient-to-br from-amber-500/15 via-rose-500/5 to-violet-500/15 p-3 text-[var(--nova-text-primary)] shadow-lg shadow-black/25"
    >
      <div className="flex items-center gap-2">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/40">
          <Gift className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold leading-tight">{t('gift.title')}</div>
          <div className="flex items-center gap-1.5 nova-caption text-[var(--nova-text-secondary)]/90">
            {t('gift.days', { days: gift.days })}
            {gift.occasion && (
              <>
                <span className="text-[var(--nova-text-muted)]">·</span>
                <span className="flex items-center gap-1">
                  {OCCASION_ICONS[gift.occasion]}
                  {t(`gift.occasion.${gift.occasion === 'just-because' ? 'justBecause' : gift.occasion}`, { defaultValue: gift.occasion })}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {gift.note && (
        <p className="mt-2 break-words nova-caption text-[var(--nova-text-secondary)]/90">
          {gift.note}
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--nova-border-subtle)] pt-2">
        <span className="flex items-center gap-1 font-mono nova-caption text-[var(--nova-text-muted)]">
          <Lock className="h-2.5 w-2.5" />
          {claimed ? t('gift.claimed') : maskGiftCode(gift.code)}
        </span>

        {claimed ? (
          <span className="flex items-center gap-1 nova-caption font-semibold text-emerald-400">
            <Check className="h-3 w-3" />
            {t('gift.claimed')}
          </span>
        ) : isMine ? (
          <span className="flex items-center gap-1 nova-caption text-[var(--nova-text-muted)]">
            <Clock className="h-2.5 w-2.5" />
            {t('gift.awaiting')}
          </span>
        ) : (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onOpen?.();
            }}
            disabled={busy || !gift.code}
            className="rounded-lg bg-[var(--nova-accent-color,#ff4e18)] px-2.5 py-1 nova-caption font-bold text-[var(--nova-text-primary)] shadow shadow-[var(--nova-accent-color,#ff4e18)]/30 transition-all hover:bg-[var(--nova-accent-color,#ff5d2b)] hover:shadow-[var(--nova-accent-color,#ff4e18)]/50 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busy ? t('gift.opening') : t('gift.open')}
          </button>
        )}
      </div>
    </div>
  );
});
