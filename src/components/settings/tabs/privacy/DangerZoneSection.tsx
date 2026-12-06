import React from 'react';
import { IconTrash as Trash, IconAlertTriangle as AlertTriangle, IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography, NovaButton } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface DangerZoneSectionProps {
  onDeleteAccount: () => void;
  t: TFunction<'translation', undefined>;
}

export const DangerZoneSection: React.FC<DangerZoneSectionProps> = ({
  onDeleteAccount,
  t,
}) => (
  <SettingsSection
    title="Danger Zone"
    icon={<span className="w-3.5 h-3.5">⚠️</span>}
    description="Irreversible actions that cannot be undone"
  >
    <div className="px-1 py-2 space-y-2">
      <button
        type="button"
        onClick={() => {}}
        className="w-full py-3 px-4 rounded-xl border border-red-400/30 bg-red-400/10 text-red-300 text-sm font-medium hover:bg-red-400/20 transition cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
      >
        <span className="w-4 h-4">🗑️</span>
        <span>Delete Account</span>
      </button>
      <Typography.Caption className="text-red-300 px-1">This action cannot be undone. All your data will be permanently deleted.</Typography.Caption>
    </div>
  </SettingsSection>
);

export default DangerZoneSection;