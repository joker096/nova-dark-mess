import React from 'react';
import { DeviceMobile, X, Refresh } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, Typography } from '../../settingsPrimitives';
import type { TFunction } from 'i18next';

interface ActiveSessionsSectionProps {
  onManageSessions: () => void;
  t: TFunction<'translation', undefined>;
}

export const ActiveSessionsSection: React.FC<ActiveSessionsSectionProps> = ({
  onManageSessions,
  t,
}) => (
  <SettingsSection
    title="Active Sessions"
    icon={<span className="w-3.5 h-3.5">📱</span>}
    description="Manage your active sessions across devices"
  >
    <div className="px-1 py-2 space-y-2">
      <SettingsTile
        icon={<span className="w-4 h-4">📱</span>}
        label="Manage Active Sessions"
        description="View and manage all active sessions"
        onClick={() => {}}
        badge={<span className="w-4 h-4">📱</span>}
        testId="settings-active-sessions"
      />
      <Typography.Caption className="text-[var(--nova-text-muted)] px-1">View and manage all active sessions across your devices</Typography.Caption>
    </div>
  </SettingsSection>
);

export default ActiveSessionsSection;