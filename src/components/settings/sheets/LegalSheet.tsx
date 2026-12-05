import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { LegalModal } from '../../LegalModal';
import type { TFunction } from 'i18next';

interface LegalSheetProps {
  open: boolean;
  onClose: () => void;
  document: 'terms' | 'privacy';
  t: TFunction<'translation', undefined>;
}

export const LegalSheet: React.FC<LegalSheetProps> = ({
  open,
  onClose,
  document,
  t,
}) => {
  if (!open) return null;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={document === 'terms' ? t('settings.termsOfService') : t('settings.privacyPolicy')}
      testId={`settings-legal-${document}-sheet`}
    >
      <LegalModal
        isOpen={open}
        onClose={onClose}
        document={document}
      />
    </SettingsSheet>
  );
};