import React from 'react';
import { ShieldCheck, X, Users, Clock } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, Typography } from '../../settingsPrimitives';
import type { TFunction } from 'i18next';
import type { PrivacyState } from '../../../lib/settings/types';

interface MetadataSectionProps {
  state: PrivacyState;
  updatePrivacySetting: (key: keyof PrivacyState, value: boolean | ((prev: boolean) => boolean)) => void;
  t: TFunction<'translation', undefined>;
}

export const MetadataSection: React.FC<MetadataSectionProps> = ({
  state,
  updatePrivacySetting,
  t,
}) => (
  <SettingsSection
    title="Metadata Minimization"
    icon={<span className="w-3.5 h-3.5">🛡️</span>}
  >
    <div className="space-y-2 px-1">
      <SettingsTile
        icon={<span className="w-3.5 h-3.5">🛡️</span>}
        label="Metadata Minimization"
        description="Minimize metadata exposure in communications"
        onClick={() => updatePrivacySetting('metadataMinimization', (v) => !v)}
        badge={state.metadataMinimization ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
        testId="settings-metadata-minimization"
      />
      <Typography.Caption className="leading-relaxed text-[var(--nova-text-muted)] px-1">
        Minimize metadata exposure in communications
      </Typography.Caption>

      <div className="space-y-2">
        <Typography.Label as="p" className="px-1">Presence Sharing</Typography.Label>
        <SettingsTile
          icon={<span className="w-4 h-4">👥</span>}
          label="Share Presence"
          onClick={() => updatePrivacySetting('presenceSharing', (v) => !v)}
          badge={state.presenceSharing ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
          testId="settings-presence-sharing"
        />
        {state.presenceSharing && (
          <div className="px-1 py-1 space-y-2">
            <SettingsTile
              icon={<span className="w-4 h-4">🔒</span>}
              label="Hash Presence"
              onClick={() => updatePrivacySetting('presenceHashing', (v) => !v)}
              badge={state.presenceHashing ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
              testId="settings-presence-hashing"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Hash presence information for privacy</Typography.Caption>
            <SettingsTile
              icon={<span className="w-4 h-4">⏱️</span>}
              label="Presence TTL"
              onClick={() => updatePrivacySetting('presenceTtl', (v) => (v === 'short' ? 'normal' : 'short'))}
              badge={state.presenceTtl === 'short' ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
              testId="settings-presence-ttl"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">How long presence is shared</Typography.Caption>
          </div>
        )}
      </div>
    </div>
  </SettingsSection>
);

export default MetadataSection;