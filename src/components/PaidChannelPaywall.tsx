import React from 'react';
import { IconLock as Lock, IconRefresh as Refresh, IconClock as Clock, IconCreditCard as CreditCard } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import type { ChannelPricePlan } from '../types/messenger';
import type { ChannelAccessStatus } from '../lib/channels/paidAccess';

interface PaidChannelPaywallProps {
  plans: ChannelPricePlan[];
  status: ChannelAccessStatus | 'none';
  expiresAt: number | null;
  busy: boolean;
  error: string | null;
  onRequest: () => void;
  onRefresh: () => void;
  onCheckout?: (planId: string) => void;
}

function formatPrice(plan: ChannelPricePlan, language: string): string {
  if (plan.price <= 0) return '';
  try {
    return new Intl.NumberFormat(language, {
      style: 'currency',
      currency: plan.currency,
      maximumFractionDigits: 2,
    }).format(plan.price);
  } catch {
    return `${plan.price} ${plan.currency}`;
  }
}

/**
 * Paywall for a paid channel (docs/paid-channel-key-delivery.md §13).
 * Shows payment buttons for paid plans, "Request access" for free plans.
 */
export const PaidChannelPaywall: React.FC<PaidChannelPaywallProps> = ({
  plans,
  status,
  expiresAt,
  busy,
  error,
  onRequest,
  onRefresh,
  onCheckout,
}) => {
  const { t, language } = useLanguage();
  const pending = status === 'pending_grant';
  const expired = status === 'expired';
  const revoked = status === 'revoked';

  const title = revoked
    ? t('channel.paid.revokedTitle', 'Access revoked')
    : expired
      ? t('channel.paid.expiredTitle', 'Subscription expired')
      : pending
        ? t('channel.paid.pendingTitle', 'Waiting for the author')
        : t('channel.paid.title', 'Paid channel');

  const body = revoked
    ? t('channel.paid.revokedBody', 'The author revoked access to this channel.')
    : expired
      ? t('channel.paid.expiredBody', 'Renew access to read new posts.')
      : pending
        ? t(
            'channel.paid.pendingBody',
            'Your request was sent. The author needs to grant the access key.',
          )
        : t(
            'channel.paid.subtitle',
            'Subscribe to unlock the full feed and future posts.',
          );

  const paidPlans = plans.filter((p) => p.price > 0);
  const freePlans = plans.filter((p) => p.price <= 0);

  return (
    <section
      aria-label={title}
      data-testid="paid-channel-paywall"
      className="rounded-2xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-surface-raised)]/95 p-4 text-[var(--nova-text-primary)] shadow-lg shadow-black/40"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
          <Lock className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--nova-text-secondary)]">{body}</p>

          {!pending && !revoked && plans.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {plans.map((plan) => (
                <li
                  key={plan.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 py-1.5 text-xs"
                >
                  <span className="text-[var(--nova-text-secondary)]">
                    {t('channel.paid.planDays', { count: plan.days, defaultValue: '{{count}} days' })}

                  </span>
                  <span className="font-semibold">
                    {formatPrice(plan, language) || t('channel.paid.freePlan', 'Free')}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {pending && (
            <p className="mt-2 flex items-center gap-1.5 nova-caption text-[var(--nova-text-muted)]">
              <Clock className="h-3 w-3" />
              {t(
                'channel.paid.pendingHint',
                'Access is usually granted within 24 hours. You can close this screen.',
              )}
            </p>
          )}

          {status === 'active' && expiresAt && (
            <p className="mt-2 nova-caption text-[var(--nova-text-muted)]">
              {t('channel.paid.activeUntil', {
                date: new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(
                  new Date(expiresAt),
                ),
                defaultValue: 'Access until {{date}}',
              })}
            </p>
          )}

          {error && (
            <p role="status" className="mt-2 nova-caption font-medium text-[var(--nova-danger)]">
              {error}
            </p>
          )}

          {!revoked && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {pending ? (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-2xl bg-[var(--nova-accent-color)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nova-on-accent)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
                >
                  <Refresh className="h-3.5 w-3.5" />
                  {busy
                    ? t('channel.paid.checking', 'Checking...')
                    : t('channel.paid.check', 'Check again')}
                </button>
              ) : paidPlans.length > 0 && onCheckout ? (
                <>
                  {paidPlans.map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => onCheckout(plan.id)}
                      disabled={busy}
                      className="flex items-center gap-1.5 rounded-2xl bg-[var(--nova-accent-color)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nova-on-accent)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {busy
                        ? t('channel.paid.processing', 'Processing...')
                        : t('channel.paid.subscribe', { plan: formatPrice(plan, language), defaultValue: 'Subscribe {{plan}}' })}
                    </button>
                  ))}
                  {freePlans.length > 0 && (
                    <button
                      type="button"
                      onClick={onRequest}
                      disabled={busy}
                      className="rounded-2xl border border-[var(--nova-border-subtle)] bg-transparent px-3.5 py-1.5 text-xs font-semibold text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] active:scale-95 disabled:opacity-60"
                    >
                      {busy
                        ? t('channel.paid.requesting', 'Sending request...')
                        : expired
                          ? t('channel.paid.renew', 'Renew access')
                          : t('channel.paid.request', 'Request access (free)')}
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={onRequest}
                  disabled={busy}
                  className="rounded-2xl bg-[var(--nova-accent-color)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nova-on-accent)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
                >
                  {busy
                    ? t('channel.paid.requesting', 'Sending request...')
                    : expired
                      ? t('channel.paid.renew', 'Renew access')
                      : t('channel.paid.request', 'Request access')}
                </button>
              )}
              {onCheckout ? (
                <span className="nova-caption text-[var(--nova-text-muted)]">
                  {t('channel.paid.paymentNote', 'Payment is processed securely via PaymentO. Access is granted after payment confirmation.')}
                </span>
              ) : (
                <span className="nova-caption text-[var(--nova-text-muted)]">
                  {t('channel.paid.manualNote', 'Access is granted by the author; no payment is taken yet.')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
