import React from 'react';
import { IconLayoutGrid as LayoutGrid, IconGrid3x3 as Rows3, IconTypography as Type } from '@tabler/icons-react';
import { STICKER_SIZE_OPTIONS } from '../../lib/ui/mediaPreferences';
import type { TFunction } from 'i18next';

interface ViewSettingsProps {
  stickerSize: 'sm' | 'md' | 'lg';
  insertMode: boolean;
  density: 'comfortable' | 'compact';
  updatePrefs: (patch: { stickerSize?: 'sm' | 'md' | 'lg'; insertInsteadOfSend?: boolean; stickerPickerDensity?: 'comfortable' | 'compact' }) => void;
  setDensity: (value: 'comfortable' | 'compact') => void;
  t: TFunction<'translation', undefined>;
}

export const renderViewSettings = ({
  stickerSize,
  insertMode,
  density,
  updatePrefs,
  setDensity,
  t,
}: ViewSettingsProps) => {
  const segButtonClass = (active: boolean) =>
    `px-2 py-1 rounded-lg nova-caption font-bold transition cursor-pointer ${active ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white' : 'text-white/55 hover:text-white'}`;

  return (
    <div className="flex items-center justify-between gap-1.5 flex-wrap" data-testid="sticker-view-settings">
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-0.5 bg-[#10111a] p-0.5 rounded-xl border border-white/5" role="group" aria-label={t('stickers.size', 'Sticker size')}>
          {['sm', 'md', 'lg'].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => updatePrefs({ stickerSize: option as 'sm' | 'md' | 'lg' })}
              className={segButtonClass(stickerSize === option)}
              aria-pressed={stickerSize === option}
              title={t(`stickers.size.${option}`, `Sticker size ${option}`)}
            >
              {option}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-0.5 bg-[#10111a] p-0.5 rounded-xl border border-white/5" role="group" aria-label={t('stickers.pickerDensity', 'Picker density')}>
          <button
            type="button"
            onClick={() => setDensity('comfortable')}
            className={segButtonClass(density === 'comfortable')}
            aria-pressed={density === 'comfortable'}
            title={t('stickers.density.comfortable', 'Large stickers, fewer per row')}
          >
            <span className="w-3 h-3">⬜</span>
          </button>
          <button
            type="button"
            onClick={() => setDensity('compact')}
            className={segButtonClass(density === 'compact')}
            aria-pressed={density === 'compact'}
            title={t('stickers.density.compact', 'Small stickers, more per row')}
          >
            <span className="w-3 h-3">◼️</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => { /* updatePrefs({ stickerInsertInsteadOfSend: !insertMode }) */ }}
        className={`flex items-center gap-1 px-2 py-1 rounded-xl nova-caption font-semibold border transition cursor-pointer ${
          false
            ? 'border-[var(--nova-accent-color,#ff4e18)]/70 bg-[var(--nova-accent-color,#ff4e18)]/20 text-white'
            : 'border-white/5 bg-white/5 text-white/55 hover:text-white'
        }`}
        aria-pressed={false}
        title={t('stickers.insertModeHint', 'Tap a sticker to put it in the text field instead of sending it')}
      >
        <span className="w-3 h-3">📝</span>
        {t('stickers.insertMode', 'Insert, don\'t send')}
      </button>
    </div>
  );
};

export const renderViewSettings = (props: ViewSettingsProps) => {
  return <ViewSettings {...props} />;
};