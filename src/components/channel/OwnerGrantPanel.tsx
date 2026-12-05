import React from 'react';
import { useGrantDaemonStatus } from '../../hooks/useChannelGrantDaemon';
import { useLanguage } from '../../context/LanguageContext';
import type { TFunction } from 'i18next';

interface OwnerGrantPanelProps {
  channelId: string;
  t: TFunction<'translation', undefined>;
}

export const OwnerGrantPanel: React.FC<OwnerGrantPanelProps> = ({ channelId, t }) => {
  const status = useGrantDaemonStatus();
  const entry = status.entries.find((item) => item.channelId === channelId);
  const pending = entry?.result?.pending ?? 0;
  const granted = entry?.result?.granted ?? 0;
  const checkedAt = status.lastRunAt
    ? new Date(status.lastRunAt).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      data-testid="channel-grant-status"
      className="mx-auto mb-3 w-full max-w-5xl rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/95 px-3 py-2 nova-caption text-[var(--nova-text-secondary)] shadow-md shadow-black/40"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span data-testid="channel-grant-pending" className="font-semibold">
          {t('channel.paid.grantPending', {
            count: pending,
            defaultValue: '{{count}} awaiting key',
          })}
        </span>
        <span data-testid="channel-grant-daemon">
          {status.lastRunAt
            ? t('channel.paid.grantDaemonRunning', 'Daemon active')
            : t('channel.paid.grantDaemonIdle', 'Daemon idle')}
        </span>
        <span>
          {t('channel.paid.grantGranted', {
            count: granted,
            defaultValue: '{{count}} granted',
          })}
        </span>
        {checkedAt && (
          <span className="text-[var(--nova-text-muted)]">
            {t('channel.paid.grantCheckedAt', {
              time: checkedAt,
              defaultValue: 'Checked at {{time}}',
            })}
          </span>
        )}
      </div>
      {status.lastError && (
        <p className="mt-1 text-[var(--nova-danger)]">{status.lastError}</p>
      )}
    </div>
  );
};