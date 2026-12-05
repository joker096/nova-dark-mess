import React from 'react';
import { SettingsSheet, PrivacyScopeSelector } from '../settingsPrimitives';
import type { TFunction } from 'i18next';
import type { PrivacyScope } from '../../../lib/social/socialPrivacy';
import { getSocialPrivacy, setSocialPrivacy } from '../../../lib/social/socialPrivacy';

interface WhoSeesSheetProps {
  open: boolean;
  onClose: () => void;
  field: string;
  t: TFunction<'translation', undefined>;
}

export const WhoSeesSheet: React.FC<WhoSeesSheetProps> = ({
  open,
  onClose,
  field,
  t,
}) => {
  if (!open || !field) return null;

  const privacy = getSocialPrivacy();
  const currentValue = privacy[field as keyof typeof privacy] as PrivacyScope;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t(`settings.whoSees${field.charAt(0).toUpperCase() + field.slice(1)}`, { defaultValue: `Who sees ${field}` })}
      testId={`settings-who-sees-${field}-sheet`}
    >
      <PrivacyScopeSelector
        value={currentValue}
        onChange={(value) => {
          setSocialPrivacy(field, value);
          onClose();
        }}
      />
    </SettingsSheet>
  );
};