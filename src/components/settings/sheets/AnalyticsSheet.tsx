import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { localAnalytics } from '../../../lib/analytics/localAnalytics';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface AnalyticsSheetProps {
  open: boolean;
  onClose: () => void;
  t: TFunction<'translation', undefined>;
}

export const AnalyticsSheet: React.FC<AnalyticsSheetProps> = ({
  open,
  onClose,
  t,
}) => {
  if (!open) return null;

  const analyticsCounts = localAnalytics.getEventCountsByType();
  const analyticsMessageCount =
    (analyticsCounts.message_send ?? 0) +
    (analyticsCounts.message_receive ?? 0) +
    (analyticsCounts.voice_message_send ?? 0) +
    (analyticsCounts.voice_message_receive ?? 0);
  const analyticsActiveChats = Object.keys(localAnalytics.getMessagesByChat()).length;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.analytics')}
      description={t('settings.analyticsDesc')}
      testId="settings-analytics-sheet"
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
            <p className="text-2xl font-bold text-[var(--nova-text-primary)]">{analyticsMessageCount}</p>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.messagesTotal')}</Typography.Caption>
          </div>
          <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
            <p className="text-2xl font-bold text-[var(--nova-text-primary)]">{analyticsActiveChats}</p>
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.activeChats')}</Typography.Caption>
          </div>
        </div>

        <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
          {t('settings.eventsByType')}
        </Typography.Overline>
        <div className="space-y-2">
          {Object.entries(analyticsCounts)
            .sort(([, a], [, b]) => b - a)
            .map(([event, count]) => (
              <div
                key={event}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <Typography.Caption className="font-medium text-[var(--nova-text-secondary)] capitalize">{event.replace(/_/g, ' ')}</Typography.Caption>
                <Typography.Caption className="font-mono tabular-nums text-[var(--nova-text-primary)]">{count}</Typography.Caption>
              </div>
            ))}
        </div>
      </div>
    </SettingsSheet>
  );
};