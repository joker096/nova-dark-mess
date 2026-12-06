import React from 'react';
import { IconFingerprint as Fingerprint, IconCheck as Check, IconX as X } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface BiometricUnlockSectionProps {
  biometricEnabled: boolean;
  biometricSupported: boolean;
  onToggle: () => void;
  t: TFunction<'translation', undefined>;
}

export const BiometricUnlockSection: React.FC<BiometricUnlockSectionProps> = ({
  biometricEnabled,
  biometricSupported,
  onToggle,
  t,
}) => {
  return (
    <SettingsSection
      title={t('settings.biometricUnlock', 'Biometric Unlock')}
      icon={<span className="w-3.5 h-3.5">👆</span>}
      description={t('settings.biometricHint', 'Use biometric authentication to unlock the app')}
    >
      <div className="space-y-2 px-1">
        <button
          role="switch"
          aria-checked={false}
          onClick={() => {}}
          className="w-full flex items-center justify-between py-3 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px]"
        >
          <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">Biometric Unlock</span>
          <span className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${false ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'}`}>
            <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${false ? 'translate-x-5' : 'translate-x-0'}`} />
          </span>
        </button>
        <Typography.Body size="sm" className="text-[var(--nova-text-muted)]">
          Use biometric authentication (fingerprint, face ID) to unlock the app
        </Typography.Body>
      </div>
    </SettingsSection>
  );
};

export default BiometricUnlockSection;