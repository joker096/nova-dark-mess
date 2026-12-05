import React, { useState } from 'react';
import { useChannelSubscribers } from '../../hooks/useChannelSubscribers';
import { useLanguage } from '../../context/LanguageContext';
import type { TFunction } from 'i18next';

interface SubscriberManagementPanelProps {
  channelId: string;
  t: TFunction<'translation', undefined>;
}

export const SubscriberManagementPanel: React.FC<SubscriberManagementPanelProps> = ({ channelId, t }) => {
  const { subscribers, currentEpoch, loading, error, revokeSubscriber, rotateEpoch, refresh } = useChannelSubscribers(channelId);
  const [revokingFp, setRevokingFp] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  const handleRevoke = async (fp: string, rotate = true) => {
    setRevokingFp(fp);
    try {
      await revokeSubscriber(fp, rotate);
    } finally {
      setRevokingFp(null);
    }
  };

  const handleRotateEpoch = async () => {
    setRotating(true);
    try {
      await rotateEpoch();
    } finally {
      setRotating(false);
    }
  };

  const formatStatus = (status: string) => {
    switch (status) {
      case 'active': return t('channel.paid.statusActive', 'Active');
      case 'expired': return t('channel.paid.statusExpired', 'Expired');
      case 'revoked': return t('channel.paid.statusRevoked', 'Revoked');
      case 'pending_grant': return t('channel.paid.statusPending', 'Pending');
      default: return status;
    }
  };

  if (loading && subscribers.length === 0) {
    return (
      <div className="mx-auto mb-3 w-full max-w-5xl rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 nova-caption text-[var(--nova-text-secondary)]">
        {t('channel.paid.loadingSubscribers', 'Loading subscribers...')}
      </div>
    );
  }

  if (error === 'Authentication required') {
    return (
      <div className="mx-auto mb-3 w-full max-w-5xl rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 nova-caption text-[var(--nova-warning)]">
        {t('channel.paid.authRequired', 'Please authenticate to manage subscribers')}
      </div>
    );
  }

  return (
    <div
      data-testid="channel-subscriber-management"
      className="mx-auto mb-3 w-full max-w-5xl rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 nova-caption text-[var(--nova-text-secondary)] shadow-md shadow-black/40"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-2">
        <span className="font-semibold">
          {t('channel.paid.subscriberManagement', 'Subscriber Management')}
        </span>
        <span className="text-[var(--nova-text-muted)]">
          {t('channel.paid.currentEpoch', { epoch: currentEpoch, defaultValue: 'Epoch {{epoch}}' })}
        </span>
        <button
          type="button"
          onClick={handleRotateEpoch}
          disabled={rotating || loading}
          className="ml-auto rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30 px-3 py-1 nova-caption font-semibold text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/20 disabled:opacity-50 transition"
        >
          {rotating ? t('channel.paid.rotating', 'Rotating...') : t('channel.paid.rotateEpoch', 'Rotate Epoch')}
        </button>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="rounded-xl bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] px-3 py-1 nova-caption font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-strong)] disabled:opacity-50 transition"
        >
          {t('common.refresh', 'Refresh')}
        </button>
      </div>

      {error && (
        <p className="mb-2 text-[var(--nova-danger)]">{error}</p>
      )}

      {subscribers.length === 0 && !loading && (
        <p className="text-center text-[var(--nova-text-muted)]">
          {t('channel.paid.noSubscribers', 'No subscribers yet')}
        </p>
      )}

      <div className="max-h-[300px] overflow-y-auto">
        <table className="w-full text-left nova-caption">
          <thead>
            <tr className="border-b border-[var(--nova-border-subtle)]">
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberFingerprint', 'Subscriber')}
              </th>
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberStatus', 'Status')}
              </th>
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberExpires', 'Expires')}
              </th>
              <th className="pb-1 pr-3 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.subscriberEpoch', 'Epoch')}
              </th>
              <th className="pb-1 font-semibold text-[var(--nova-text-muted)]">
                {t('channel.paid.actions', 'Actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((sub) => (
              <tr key={sub.fp} className="border-b border-[var(--nova-border-subtle)]/50 last:border-0">
                <td className="py-1.5 pr-3 font-mono nova-caption text-[var(--nova-text-primary)]">
                  {sub.fp.slice(0, 12)}…
                </td>
                <td className="py-1.5 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full nova-caption font-medium ${
                      sub.status === 'active' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' :
                      sub.status === 'expired' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' :
                      sub.status === 'revoked' ? 'bg-red-500/15 text-red-400 border border-red-500/30' :
                      'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                    }`}
                  >
                    {formatStatus(sub.status)}
                  </span>
                </td>
                <td className="py-1.5 pr-3 text-[var(--nova-text-secondary)]">
                  {sub.expiresAt > 0 ? new Date(sub.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : t('channel.paid.never', 'Never')}
                </td>
                <td className="py-1.5 pr-3 text-[var(--nova-text-secondary)]">
                  {sub.epoch !== null ? `#${sub.epoch}` : t('channel.paid.noEpoch', '—')}
                </td>
                <td className="py-1.5">
                  {sub.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(sub.fp, true)}
                      disabled={revokingFp === sub.fp || loading}
                      className="rounded-lg bg-red-600/20 border border-red-600/30 px-2 py-0.5 nova-caption font-medium text-red-400 hover:bg-red-600/30 disabled:opacity-50 transition"
                      data-testid={`revoke-${sub.fp}`}
                    >
                      {revokingFp === sub.fp ? t('channel.paid.revoking', 'Revoking...') : t('channel.paid.revoke', 'Revoke')}
                    </button>
                  )}
                  {sub.status !== 'active' && (
                    <span className="nova-caption text-[var(--nova-text-muted)]">
                      {t('channel.paid.noAction', '—')}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};