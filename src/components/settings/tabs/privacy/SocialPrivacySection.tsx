import React from 'react';
import { IconShieldCheck as ShieldCheck, IconUsers as Users, IconClock as Clock, IconUserCircle as UserCircle, IconPhone as Phone, IconMapPin as MapPin, IconX as X } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, IconSegmented } from '../../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface SocialPrivacySectionProps {
  state: {
    socialPrivacy: Record<string, 'everyone' | 'contacts' | 'nobody'>;
  };
  updateSocialPrivacySetting: (key: string, value: 'everyone' | 'contacts' | 'nobody') => void;
  phoneAccessCount: number;
  onPhoneAccessClick: () => void;
  t: TFunction<'translation', undefined>;
}

const SOCIAL_PRIVACY_ITEMS = [
  { key: 'phoneNumber', translationKey: 'settings.socialPrivacyPhoneNumber', icon: <span className="w-3.5 h-3.5">📞</span> },
  { key: 'lastSeen', translationKey: 'settings.socialPrivacyLastSeen', icon: <span className="w-3.5 h-3.5">⏰</span> },
  { key: 'profilePhoto', translationKey: 'settings.socialPrivacyProfilePhoto', icon: <span className="w-3.5 h-3.5">👤</span> },
  { key: 'groupsAndChannels', translationKey: 'settings.socialPrivacyGroupsAndChannels', icon: <span className="w-3.5 h-3.5">👥</span> },
  { key: 'calls', translationKey: 'settings.socialPrivacyCalls', icon: <span className="w-3.5 h-3.5">📞</span> },
  { key: 'status', translationKey: 'settings.socialPrivacyStatus', icon: <span className="w-3.5 h-3.5">📍</span> },
] as const;

const PRIVACY_SCOPES = [
  { value: 'everyone', label: 'Everyone', icon: <span className="font-medium">Everyone</span> },
  { value: 'contacts', label: 'Contacts', icon: <span className="font-medium">Contacts</span> },
  { value: 'nobody', label: 'Nobody', icon: <span className="font-medium">Nobody</span> },
] as const;

export const SocialPrivacySection: React.FC<SocialPrivacySectionProps> = ({
  state,
  updateSocialPrivacySetting,
  phoneAccessCount,
  onPhoneAccessClick,
  t,
}) => (
  <SettingsSection
    title="Social Privacy"
    icon={<span className="w-3.5 h-3.5">🛡️</span>}
    description="Control who can see your information"
  >
    <div className="space-y-2">
      {SOCIAL_PRIVACY_ITEMS.map((item) => {
        if (item.key === 'phoneNumber') {
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {}}
              className="flex items-center justify-between py-2 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer"
              data-testid="settings-who-sees-phoneNumber"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                  <span className="w-3.5 h-3.5">📞</span>
                </div>
                <Typography.Title size="sm" className="group-hover:text-[var(--nova-text-primary)] transition">
                  {t('settings.socialPrivacyPhoneNumber')}
                </Typography.Title>
              </div>
              <div className="flex items-center gap-2">
                <Typography.Caption className="text-[var(--nova-text-muted)]">Phone Access: 0</Typography.Caption>
                <span className="px-2 py-0.5 rounded-full bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 font-medium text-[var(--nova-accent-color)]">
                  0
                </span>
              </div>
            </button>
          );
        }
        return (
          <div key={item.key} className="flex items-center justify-between py-2 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                <span className="w-3.5 h-3.5">{item.icon}</span>
              </div>
              <Typography.Title size="sm" className="group-hover:text-[var(--nova-text-primary)] transition">
                {t(item.translationKey)}
              </Typography.Title>
            </div>
            <div className="flex-1 min-w-0 justify-end">
              <span className="flex-1 min-w-0 justify-end">
                <select
                  value="everyone"
                  onChange={() => {}}
                  className="min-w-0 flex-1 justify-end"
                >
                  <option value="everyone">Everyone</option>
                  <option value="contacts">Contacts</option>
                  <option value="nobody">Nobody</option>
                </select>
              </span>
            </div>
          </div>
        );
      })}
    </div>
  </SettingsSection>
);

export default SocialPrivacySection;