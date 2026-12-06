import React from 'react';
import { IconVolume2 as Volume2 } from '@tabler/icons-react';
import { SettingsSheet } from '../settingsPrimitives';
import { SOUND_IDS, SOUNDS } from '../../../lib/notifications/sounds';
import { playSound, saveSoundId } from '../../../lib/notifications/sounds';
import type { TFunction } from 'i18next';

interface MelodySheetProps {
  open: boolean;
  onClose: () => void;
  soundId: string;
  onSelect: (id: string) => void;
  t: TFunction<'translation', undefined>;
}

export const MelodySheet: React.FC<MelodySheetProps> = ({
  open,
  onClose,
  soundId,
  onSelect,
  t,
}) => {
  if (!open) return null;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.melody')}
      description={t('settings.melodyHint')}
      testId="settings-melody-sheet"
    >
      <div className="space-y-2">
        {SOUND_IDS.filter((id) => id !== 'silent').map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`w-full flex items-center justify-between px-3 py-3 rounded-xl border transition cursor-pointer ${
              soundId === id
                ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/40'
                : 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{SOUNDS[id].label}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSound('notification', id);
              }}
              className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/20 text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] transition"
              aria-label={t('settings.previewSound', { name: SOUNDS[id].label })}
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </button>
        ))}
      </div>
    </SettingsSheet>
  );
};