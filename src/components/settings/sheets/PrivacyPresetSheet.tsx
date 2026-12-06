import React from 'react';
import { IconShield as Shield, IconShieldHalf as ShieldHalf, IconShieldExclamation as ShieldExclamation } from '@tabler/icons-react';
import { SettingsSheet } from '../settingsPrimitives';
import type { TFunction } from 'i18next';

interface PrivacyPresetSheetProps {
  open: boolean;
  onClose: () => void;
  onApplyPreset: (name: 'balanced' | 'enhanced' | 'maximum') => void;
  t: TFunction<'translation', undefined>;
}

export const PrivacyPresetSheet: React.FC<PrivacyPresetSheetProps> = ({
  open,
  onClose,
  onApplyPreset,
  t,
}) => {
  if (!open) return null;

  const presets = [
    {
      id: 'balanced',
      name: t('settings.presetBalanced', 'Balanced'),
      desc: t('settings.presetBalancedDesc', 'Good protection with full functionality'),
      icon: <Shield className="w-5 h-5" />,
    },
    {
      id: 'enhanced',
      name: t('settings.presetEnhanced', 'Enhanced'),
      desc: t('settings.presetEnhancedDesc', 'Stronger privacy, some features limited'),
      icon: <ShieldHalf className="w-5 h-5" />,
    },
    {
      id: 'maximum',
      name: t('settings.presetMaximum', 'Maximum'),
      desc: t('settings.presetMaximumDesc', 'Maximum privacy, minimal metadata'),
      icon: <ShieldExclamation className="w-5 h-5" />,
    },
  ];

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.privacyPreset')}
      testId="settings-privacy-preset-sheet"
    >
      <div className="space-y-2">
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              onApplyPreset(preset.id as 'balanced' | 'enhanced' | 'maximum');
            }}
            className="w-full flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/10 border border-[var(--nova-border-subtle)] text-left transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
              {preset.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[var(--nova-text-primary)]">{preset.name}</p>
              <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">{preset.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </SettingsSheet>
  );
};