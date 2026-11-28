import React from 'react';
import { IconGift as Gift, IconCheck as Check, IconClock as Clock, IconLock as Lock } from '@tabler/icons-react';
import { GiftData } from '../../types/messenger';
import { maskGiftCode } from '../../lib/gifts';
import { useLanguage } from '../../context/LanguageContext';

interface GiftBubbleProps {
  gift: GiftData;
  isMine: boolean;
  busy?: boolean;
  onOpen?: () => void;
}

/**
 * A Premium gift inside the transcript. The raw NOVA-GIFT code never leaves the
 * encrypted payload or this card: the sender only sees a masked tail, and the
 * code is erased from the message as soon as the recipient activates it.
 */
export const GiftBubble: React.FC<GiftBubbleProps> = ({ gift, isMine, busy, onOpen }) => {
  const { t } = useLanguage();
  const claimed = gift.status === 'claimed';

  return (
    <div
      data-testid="gift-bubble"
      data-gift-status={gift.status}
      className="w-[260px] max-w-full rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/20 via-rose-500/10 to-violet-500/20 p-3.5 text-[var(--nova-text-primary)] shadow-lg"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-md">
          <Gift className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-bold leading-tight">{t('gift.title')}</div>
          <div className="text-[11px] text-[var(--nova-text-secondary)]">
            {t('gift.days', { days: gift.days })}
          </div>
        </div>
      </div>

      {gift.note && (
        <p className="mt-2 break-words text-[11.5px] text-[var(--nova-text-secondary)]">
          {gift.note}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--nova-text-muted)]">
          <Lock className="h-3 w-3" />
          {claimed ? t('gift.claimed') : maskGiftCode(gift.code)}
        </span>

        {claimed ? (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
            <Check className="h-3.5 w-3.5" />
            {t('gift.claimed')}
          </span>
        ) : isMine ? (
          <span className="flex items-center gap-1 text-[10.5px] text-[var(--nova-text-muted)]">
            <Clock className="h-3 w-3" />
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
            className="rounded-lg bg-gradient-to-r from-amber-400 to-rose-500 px-3 py-1.5 text-[11px] font-bold text-white shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? t('gift.opening') : t('gift.open')}
          </button>
        )}
      </div>
    </div>
  );
};
