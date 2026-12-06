import React from 'react';
import { SettingsSheet, PrivacyScopeSelector } from '../settingsPrimitives';
import { getSocialPrivacy, setSocialPrivacy } from '../../../lib/social/socialPrivacy';
import type { TFunction } from 'i18next';

interface PresenceSheetProps {
  open: boolean;
  onClose: () => void;
  t: TFunction<'translation', undefined>;
}

export const PresenceSheet: React.FC<PresenceSheetProps> = ({
  open,
  onClose,
  t,
}) => {
  if (!open) return null;

  const privacy = getSocialPrivacy();

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.presence')}
      description={t('settings.presenceDesc')}
      testId="settings-presence-sheet"
    >
      <div className="space-y-3">
        <div>
          <p className="font-semibold text-[var(--nova-text-primary)] mb-2">{t('settings.lastSeen')}</p>
          <PrivacyScopeSelector
            value={privacy.lastSeen}
            onChange={(value) => setSocialPrivacy('lastSeen', value)}
            t={t}
          />
        </div>
        <div>
          <p className="font-semibold text-[var(--nova-text-primary)] mb-2">{t('settings.status')}</p>
          <PrivacyScopeSelector
            value={privacy.status}
            onChange={(value) => setSocialPrivacy('status', value)}
            t={t}
          />
        </div>
        <div>
          <p className="font-semibold text-[var(--nova-text-primary)] mb-2">{t('settings.profilePhoto')}</p>
          <PrivacyScopeSelector
            value={privacy.profilePhoto}
            onChange={(value) => setSocialPrivacy('profilePhoto', value)}
            t={t}
          />
        </div>
      </div>
    </SettingsSheet>
  );
};