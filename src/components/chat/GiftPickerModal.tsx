import React, { useState } from 'react';
import { IconGift as Gift, IconX as X, IconLoader2 as Loader2, IconLock as Lock } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { GIFT_PLANS } from '../../lib/gifts';
import { getOccasionLabel } from '../../lib/collectibleGifts';
import type { GiftPlanId } from '../../types/messenger';
import { Typography } from '../../lib/ui';

type GiftOccasion = 'birthday' | 'holiday' | 'just-because' | 'anniversary' | 'congrats';

interface GiftPickerModalProps {
  isOpen: boolean;
  busy: boolean;
  error?: string | null;
  onSelect: (plan: GiftPlanId, occasion: GiftOccasion) => void;
  onClose: () => void;
}

const OCCASIONS: { value: GiftOccasion; labelKey: string; icon: string }[] = [
  { value: 'just-because', labelKey: 'gift.occasion.justBecause', icon: '🎁' },
  { value: 'birthday', labelKey: 'gift.occasion.birthday', icon: '🎂' },
  { value: 'holiday', labelKey: 'gift.occasion.holiday', icon: '🎄' },
  { value: 'anniversary', labelKey: 'gift.occasion.anniversary', icon: '💍' },
  { value: 'congrats', labelKey: 'gift.occasion.congrats', icon: '🎉' },
];

export const GiftPickerModal: React.FC<GiftPickerModalProps> = ({
  isOpen,
  busy,
  error,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, busy ? () => undefined : onClose);
  const [selectedPlan, setSelectedPlan] = useState<GiftPlanId>('premium');
  const [selectedOccasion, setSelectedOccasion] = useState<GiftOccasion>('just-because');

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
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-white">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <Typography.Title size="sm" as="h3" id="gift-picker-title" className="leading-tight">
                {t('gift.pickTitle')}
              </Typography.Title>
              <p className="nova-caption text-[var(--nova-text-muted)]">{t('gift.pickSubtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t('common.close')}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)] mb-2">
              {t('gift.selectPlan')}
            </Typography.Caption>
            <div className="space-y-2" role="radiogroup" aria-label={t('gift.selectPlan')}>
              {GIFT_PLANS.map((plan) => {
                const active = selectedPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`gift-plan-${plan.id}`}
                    onClick={() => setSelectedPlan(plan.id)}
                    disabled={busy}
                    className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition ${
                      active
                        ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15'
                        : 'border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] hover:border-[var(--nova-border-strong)]'
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    <div>
                      <div className="text-xs font-bold">{t('gift.days', { days: plan.days })}</div>
                      <div className="nova-caption text-[var(--nova-text-muted)]">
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
          </div>

          <div>
            <Typography.Caption className="text-[var(--nova-text-muted)] mb-2">
              {t('gift.selectOccasion')}
            </Typography.Caption>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('gift.selectOccasion')}>
              {OCCASIONS.map((occasion) => {
                const active = selectedOccasion === occasion.value;
                return (
                  <button
                    key={occasion.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`gift-occasion-${occasion.value}`}
                    onClick={() => setSelectedOccasion(occasion.value)}
                    disabled={busy}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-center transition ${
                      active
                        ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15'
                        : 'border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] hover:border-[var(--nova-border-strong)]'
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    <span className="text-xl">{occasion.icon}</span>
                    <span className="nova-caption font-medium">{t(occasion.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="flex items-start gap-1.5 nova-caption leading-relaxed text-[var(--nova-text-muted)]">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" />
          {t('gift.encryptedNote')}
        </p>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 nova-caption text-rose-300">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={() => onSelect(selectedPlan, selectedOccasion)}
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