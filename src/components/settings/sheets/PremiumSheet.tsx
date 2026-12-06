import React from 'react';
import { IconCrown as Crown } from '@tabler/icons-react';
import { SettingsSheet } from '../settingsPrimitives';
import { CryptoCheckoutModal } from '../../CryptoCheckoutModal';
import type { TFunction } from 'i18next';

interface PremiumSheetProps {
  open: boolean;
  onClose: () => void;
  premium: boolean;
  freeDaysRemaining: () => number;
  minSubscriptionCost: number;
  onCheckout: () => void;
  t: TFunction<'translation', undefined>;
}

export const PremiumSheet: React.FC<PremiumSheetProps> = ({
  open,
  onClose,
  premium,
  freeDaysRemaining,
  minSubscriptionCost,
  onCheckout,
  t,
}) => {
  if (!open) return null;

  const premiumChipLabel = premium
    ? t('settings.premiumActive')
    : freeDaysRemaining() > 0
      ? t('settings.premiumFreeTrialShort', { days: freeDaysRemaining() })
      : t('settings.premiumUpgrade');

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.premium')}
      testId="settings-premium-sheet"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
          <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.premiumTitle')}</p>
            <p className="nova-caption text-[var(--nova-text-secondary)] mt-0.5">{t('settings.premiumDesc')}</p>
          </div>
          <span className="px-2 py-1 rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] nova-caption font-medium">{premiumChipLabel}</span>
        </div>

        {!premium && (
          <button
            type="button"
            onClick={onCheckout}
            className="w-full py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm hover:opacity-90 transition"
          >
            {t('settings.premiumUpgrade')}
          </button>
        )}

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)]">
            <p className="text-xl font-bold text-[var(--nova-text-primary)]">{t('settings.premiumFeature1')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.premiumFeature1Desc')}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)]">
            <p className="text-xl font-bold text-[var(--nova-text-primary)]">{t('settings.premiumFeature2')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.premiumFeature2Desc')}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)]">
            <p className="text-xl font-bold text-[var(--nova-text-primary)]">{t('settings.premiumFeature3')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.premiumFeature3Desc')}</p>
          </div>
        </div>

        <CryptoCheckoutModal
          isOpen={!premium}
          onClose={onClose}
          onSuccess={onClose}
        />
      </div>
    </SettingsSheet>
  );
};