import React from 'react';
import { IconShieldCheck as ShieldCheck, IconX as X, IconUsers as Users, IconClock as Clock } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';
import type { SocialPrivacySettings, PrivacyScope } from '../../../../lib/social/socialPrivacy';

interface MetadataSectionProps {
  state: SocialPrivacySettings;
  updatePrivacySetting: (key: keyof SocialPrivacySettings, value: PrivacyScope | ((prev: PrivacyScope) => PrivacyScope)) => void;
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
        onClick={() => updatePrivacySetting('lastSeen', (v: PrivacyScope) => v === 'everyone' ? 'nobody' : 'everyone')}
        badge={state.lastSeen === 'everyone' ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
        testId="settings-metadata-minimization"
      />
      <Typography.Caption className="leading-relaxed text-[var(--nova-text-muted)] px-1">
        Minimize metadata exposure in communications
      </Typography.Caption>

      <div className="space-y-2">
        <Typography.Label as="p" className="px-1">Presence Sharing</Typography.Label>
        <SettingsTile
          icon={<span className="w-4 h-4">👥</span>}
          label="Share Last Seen"
          onClick={() => updatePrivacySetting('lastSeen', (v: PrivacyScope) => v === 'everyone' ? 'nobody' : 'everyone')}
          badge={state.lastSeen === 'everyone' ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
          testId="settings-presence-sharing"
        />
        <SettingsTile
          icon={<span className="w-4 h-4">🔒</span>}
          label="Share Profile Photo"
          onClick={() => updatePrivacySetting('profilePhoto', (v: PrivacyScope) => v === 'everyone' ? 'nobody' : 'everyone')}
          badge={state.profilePhoto === 'everyone' ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
          testId="settings-presence-hashing"
        />
        <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Profile photo visibility</Typography.Caption>
        <SettingsTile
          icon={<span className="w-4 h-4">⏱️</span>}
          label="Share Calls"
          onClick={() => updatePrivacySetting('calls', (v: PrivacyScope) => v === 'everyone' ? 'nobody' : 'everyone')}
          badge={state.calls === 'everyone' ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
          testId="settings-presence-ttl"
        />
        <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Call privacy settings</Typography.Caption>
      </div>
    </div>
  </SettingsSection>
);

export default MetadataSection;