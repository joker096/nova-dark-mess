/**
 * Bot payment sheet — user pays a bot invoice with Nova Stars.
 * Supports Stars (XTR) payments with balance check and confirmation.
 */

import React, { useCallback, useState } from 'react';
import { IconChevronLeft as ChevronLeft, IconLock as Lock, IconSend as Send, IconStar as Star, IconX as X } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { spendStarsOrThrow, formatStars, starsToUsd, getStarsBalance } from '../../lib/rewards/stars';
import { Typography, NovaButton } from '../../lib/ui';

interface BotPaymentSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentComplete: (amount: number, currency: string) => void;
  invoice: {
    title: string;
    description: string;
    currency: string;
    totalAmount: number; // in smallest unit
    payload: string;
    botName: string;
  };
}

export const BotPaymentSheet: React.FC<BotPaymentSheetProps> = ({
  isOpen,
  onClose,
  onPaymentComplete,
  invoice,
}) => {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const balance = getStarsBalance();

  const displayAmount = invoice.currency === 'XTR'
    ? invoice.totalAmount / 100
    : invoice.totalAmount / 100;

  const usdValue = invoice.currency === 'XTR' ? starsToUsd(invoice.totalAmount) : null;

  const canAfford = invoice.currency === 'XTR' && balance.balance >= invoice.totalAmount;

  const handlePay = useCallback(async () => {
    if (busy) return;
    if (invoice.currency !== 'XTR') {
      setError('Only Nova Stars payments are supported yet');
      return;
    }
    if (!canAfford) {
      setError(`Insufficient Stars balance (need ${formatStars(invoice.totalAmount)})`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      spendStarsOrThrow(
        'spend_bot_payment',
        invoice.totalAmount,
        `Payment to ${invoice.botName}: ${invoice.title}`,
        { botName: invoice.botName, payload: invoice.payload, currency: invoice.currency },
      );
      onPaymentComplete(invoice.totalAmount, invoice.currency);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setBusy(false);
    }
  }, [busy, invoice, canAfford, onPaymentComplete, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--nova-surface-overlay)] backdrop-blur-sm">
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--nova-surface)] rounded-xl p-6 max-w-md w-full max-h-[85vh] overflow-y-auto border border-[var(--nova-border-subtle)] shadow-lg"
      >
        <div className="flex items-center justify-between mb-6">
          <Typography.Title size="sm" as="h2" className="font-semibold">
            {t('botPayment.payTitle', { defaultValue: 'Оплата' })}
          </Typography.Title>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-start gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6 text-[var(--nova-accent-color)]" />
          </div>
          <div className="flex-1 min-w-0">
            <Typography.Label className="font-medium text-[var(--nova-text-primary)]">
              {invoice.title}
            </Typography.Label>
            <p className="mt-1 text-xs text-[var(--nova-text-tertiary)] leading-relaxed">
              {invoice.description}
            </p>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
            <span className="text-sm text-[var(--nova-text-secondary)]">
              {t('botPayment.amount', { defaultValue: 'Сумма' })}
            </span>
            <span className="text-lg font-bold text-[var(--nova-text-primary)]">
              {displayAmount.toFixed(2)} {invoice.currency}
              {usdValue !== null && ` (≈ $${usdValue.toFixed(2)})`}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
            <span className="text-sm text-[var(--nova-text-secondary)]">
              {t('botPayment.fromBot', { defaultValue: 'Бот' })}
            </span>
            <span className="text-sm font-medium text-[var(--nova-text-primary)]">
              {invoice.botName}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
            <span className="text-sm text-[var(--nova-text-secondary)]">
              {t('botPayment.balance', { defaultValue: 'Баланс Stars' })}
            </span>
            <span className={`text-sm font-medium ${canAfford ? 'text-emerald-400' : 'text-red-400'}`}>
              {formatStars(balance.balance)}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-[var(--nova-text-error)] text-xs">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <NovaButton
            onClick={handlePay}
            disabled={busy || !canAfford || invoice.currency !== 'XTR'}
            className="flex items-center justify-center gap-2"
          >
            {busy ? (
              <>
                <Star className="w-4 h-4 animate-spin" />
                <span>{t('botPayment.processing', { defaultValue: 'Оплата...' })}</span>
              </>
            ) : canAfford ? (
              <>
                <Star className="w-4 h-4" />
                <span>{t('botPayment.payNow', { defaultValue: 'Оплатить Stars' })}</span>
              </>
            ) : (
              <>
                <Star className="w-4 h-4 opacity-50" />
                <span>{t('botPayment.insufficientFunds', { defaultValue: 'Недостаточно Stars' })}</span>
              </>
            )}
          </NovaButton>
          <NovaButton
            onClick={onClose}
            variant="ghost"
            className="flex items-center justify-center gap-2"
          >
            <span>{t('common.cancel')}</span>
          </NovaButton>
        </div>
      </div>
    </div>
  );
};

export default BotPaymentSheet;
