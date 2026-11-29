import React, { useState } from 'react';
import { IconGift as Gift, IconX as X, IconLoader2 as Loader2, IconLock as Lock } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { GIFT_PLANS } from '../../lib/gifts';
import type { GiftPlanId } from '../../types/messenger';
import { Typography } from '../../lib/ui';

interface GiftPickerModalProps {
  isOpen: boolean;
  busy: boolean;
  error?: string | null;
  onSelect: (plan: GiftPlanId) => void;
  onClose: () => void;
}

export const GiftPickerModal: React.FC<GiftPickerModalProps> = ({
  isOpen,
  busy,
  error,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, busy ? () => undefined : onClose);
  const [selected, setSelected] = useState<GiftPlanId>('premium');

  if (!isOpen) return null;

  return (
    <div
      onClick={() => {
        if (!busy) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-3 backdrop-blur-md animate-in fade-in duration-200 sm:items-center"
    >
      <div
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-picker-title"
        data-testid="gift-picker"
        className="w-full max-w-sm space-y-4 rounded-3xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] p-4 text-[var(--nova-text-primary)] shadow-2xl animate-in slide-in-from-bottom-3 duration-250"
      >
        <div className="flex items-center justify-between border-b border-[var(--nova-border-color)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-white">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <Typography.Title size="sm" as="h3" id="gift-picker-title" className="leading-tight">
                {t('gift.pickTitle')}
              </Typography.Title>
              <p className="text-[10px] text-[var(--nova-text-muted)]">{t('gift.pickSubtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t('common.close')}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2" role="radiogroup" aria-label={t('gift.pickTitle')}>
          {GIFT_PLANS.map((plan) => {
            const active = selected === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`gift-plan-${plan.id}`}
                onClick={() => setSelected(plan.id)}
                disabled={busy}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition ${
                  active
                    ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15'
                    : 'border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] hover:border-[var(--nova-border-strong)]'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div>
                  <div className="text-xs font-bold">{t('gift.days', { days: plan.days })}</div>
                  <div className="text-[10px] text-[var(--nova-text-muted)]">
                    {t('gift.premiumNote')}
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold">
                  ${plan.priceUsd.toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>

        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-[var(--nova-text-muted)]">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" />
          {t('gift.encryptedNote')}
        </p>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={() => onSelect(selected)}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--nova-accent-color)] py-2.5 text-xs font-semibold text-white shadow-lg shadow-[var(--nova-accent-color)]/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
          {busy ? t('gift.paying') : t('gift.buy')}
        </button>
      </div>
    </div>
  );
};
