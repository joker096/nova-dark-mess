import React from 'react';
import { IconBrain as Brain, IconLock as Lock, IconAlertCircle as AlertCircle } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography, NovaButton } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface PlausibleDeniabilitySectionProps {
  t: TFunction<'translation', undefined>;
}

export const PlausibleDeniabilitySection: React.FC<PlausibleDeniabilitySectionProps> = ({
  t,
}) => (
  <SettingsSection
    title="Plausible Deniability"
    icon={<span className="w-3.5 h-3.5">🧠</span>}
    description="Decoy vault for plausible deniability"
  >
    <div className="space-y-2 px-1">
      <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Coming soon - decoy vault for plausible deniability</Typography.Caption>
      <button
        type="button"
        disabled
        className="w-full py-2 px-4 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-muted)] text-sm font-medium cursor-not-allowed flex items-center justify-center gap-2"
      >
        <span className="w-4 h-4">🧠</span>
        <span>Setup Decoy Vault</span>
      </button>
    </div>
  </SettingsSection>
);

export default PlausibleDeniabilitySection;