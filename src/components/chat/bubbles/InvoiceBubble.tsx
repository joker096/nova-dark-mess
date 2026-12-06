import React from 'react';
import { IconLock as Lock } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface InvoiceBubbleProps {
  invoice: {
    title: string;
    description: string;
    totalAmount: number;
    currency: string;
    payload: string;
    botName: string;
  };
  onPay: () => void;
  disabled?: boolean;
  t: TFunction<'translation', undefined>;
}

export const InvoiceBubble: React.FC<InvoiceBubbleProps> = ({
  invoice,
  onPay,
  disabled,
  t,
}) => {
  return (
    <div className="flex flex-col gap-3 p-3 bg-[var(--nova-surface-raised)]/50 rounded-2xl border border-[var(--nova-border-subtle)]">
      <div className="flex items-center gap-3 mb-2">
        <div className={`${TOUCH_TARGET.base} rounded-xl bg-orange-500/10 flex items-center justify-center`}>
          <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-[var(--nova-text-primary)]">{invoice.title}</div>
          <div className="text-xs text-[var(--nova-text-tertiary)]">{invoice.description}</div>
        </div>
      </div>
      <div className="flex items-center justify-between p-2 bg-[var(--nova-overlay-weak)] rounded-lg border border-[var(--nova-border-subtle)]/50 mb-3">
        <span className="text-xs text-[var(--nova-text-secondary)]">{t('invoice.amount', 'Amount')}</span>
        <span className="text-sm font-bold text-[var(--nova-text-primary)]">
          {(invoice.totalAmount / 100).toFixed(2)} {invoice.currency}
        </span>
      </div>
      <button
        type="button"
        onClick={onPay}
        disabled={disabled}
        className="w-full py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] font-semibold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {t('invoice.pay', 'Pay')}
      </button>
    </div>
  );
};