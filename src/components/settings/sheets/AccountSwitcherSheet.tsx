import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { AccountSwitcher } from '../../AccountSwitcher';
import type { TFunction } from 'i18next';

interface AccountSwitcherSheetProps {
  open: boolean;
  onClose: () => void;
  t: TFunction<'translation', undefined>;
}

export const AccountSwitcherSheet: React.FC<AccountSwitcherSheetProps> = ({
  open,
  onClose,
  t,
}) => {
  if (!open) return null;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.accounts.manage')}
      testId="settings-account-switcher-sheet"
    >
      <AccountSwitcher isOpen={open} onClose={onClose} />
    </SettingsSheet>
  );
};