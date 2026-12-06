import React from 'react';
import { IconDeviceMobileVibration as Shake, IconShieldCheck as ShieldCheck, IconLock as Lock, IconLockOpen as LockOpen, IconTrash as Trash, IconAlertCircle as AlertCircle, IconKey as Key, IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography, NovaButton } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface PanicWipeSectionProps {
  panicWipeConfig: {
    enabled: boolean;
    triggerShake: boolean;
    triggerShortcut: boolean;
    confirmDialog: boolean;
  };
  setPanicWipeConfig: (config: { enabled?: boolean; triggerShake?: boolean; triggerShortcut?: boolean; confirmDialog?: boolean }) => void;
  onTriggerWipe: () => void;
  t: TFunction<'translation', undefined>;
}

export const PanicWipeSection: React.FC<PanicWipeSectionProps> = ({
  panicWipeConfig,
  setPanicWipeConfig,
  onTriggerWipe,
  t,
}) => {
  return (
    <SettingsSection
      title={t('settings.panicWipe', 'Panic Wipe')}
      icon={<span className="w-3.5 h-3.5">🗑️</span>}
      description={t('settings.panicWipeDesc', 'Emergency data wipe configuration')}
    >
      <div className="space-y-2 px-1">
        <SettingsTile
          icon={<span className="w-4 h-4">🗑️</span>}
          label={t('settings.panicWipeEnabled', 'Panic Wipe Enabled')}
          description={t('settings.panicWipeEnabledDesc', 'Enable emergency data wipe')}
          onClick={() => {}}
          badge={<span className="w-4 h-4">✅</span>}
          testId="settings-panic-wipe-enabled"
        />

        {true && (
          <div className="px-1 py-1 space-y-2">
            <SettingsTile
              icon={<span className="w-4 h-4">🔄</span>}
              label={t('settings.panicWipeShake', 'Trigger on Shake')}
              onClick={() => {}}
              badge={<span className="w-4 h-4">✅</span>}
              testId="settings-panic-wipe-shake"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">
              {t('settings.panicWipeShakeDesc', 'Shake device to trigger wipe')}
            </Typography.Caption>
            <SettingsTile
              icon={<span className="w-4 h-4">⌨️</span>}
              label={t('settings.panicWipeShortcut', 'Shortcut Trigger')}
              onClick={() => {}}
              badge={<span className="w-4 h-4">✅</span>}
              testId="settings-panic-wipe-shortcut"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">
              {t('settings.panicWipeShortcutDesc', 'Keyboard shortcut to trigger wipe')}
            </Typography.Caption>
            <SettingsTile
              icon={<span className="w-4 h-4">👁️</span>}
              label={t('settings.panicWipeConfirm', 'Confirm Dialog')}
              onClick={() => {}}
              badge={<span className="w-4 h-4">✅</span>}
              testId="settings-panic-wipe-confirm"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">
              {t('settings.panicWipeConfirmDesc', 'Require confirmation before wipe')}
            </Typography.Caption>
            <button
              type="button"
              onClick={() => {}}
              className="w-full py-3 px-4 rounded-xl border border-red-400/30 bg-red-400/10 text-red-300 text-sm font-medium hover:bg-red-400/20 transition cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
              data-testid="settings-panic-wipe-trigger"
            >
              <span className="w-4 h-4">🗑️</span>
              <span>{t('settings.panicWipeTrigger', 'Trigger Panic Wipe Now')}</span>
            </button>
          </div>
        )}
      </div>
    </SettingsSection>
  );
};

export default PanicWipeSection;