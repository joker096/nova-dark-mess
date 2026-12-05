import React from 'react';
import { UserCircle, Plus, X } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, Typography, Button } from '../../settingsPrimitives';
import type { TFunction } from 'i18next';

interface BlockedContactsSectionProps {
  onManageBlocked: () => void;
  t: TFunction<'translation', undefined>;
}

export const BlockedContactsSection: React.FC<BlockedContactsSectionProps> = ({
  onManageBlocked,
  t,
}) => (
  <SettingsSection
    title="Blocked Contacts"
    icon={<span className="w-3.5 h-3.5">🛑</span>}
    description="Manage blocked contacts"
  >
    <div className="px-1 py-2 space-y-2">
      <SettingsTile
        icon={<span className="w-4 h-4">🛑</span>}
        label="Manage Blocked Contacts"
        description="View and manage your blocked contacts"
        onClick={() => {}}
        badge={<span className="w-4 h-4">🛑</span>}
        testId="settings-blocked-contacts"
      />
    </div>
  </SettingsSection>
);

export default BlockedContactsSection;