import React from 'react';
import { IconCheck as Check } from '@tabler/icons-react';
import { SettingsSheet } from '../settingsPrimitives';
import type { TFunction } from 'i18next';

interface LanguageSheetProps {
  open: boolean;
  onClose: () => void;
  language: string;
  changeLanguage: (code: string) => void;
  t: TFunction<'translation', undefined>;
}

export const LanguageSheet: React.FC<LanguageSheetProps> = ({
  open,
  onClose,
  language,
  changeLanguage,
  t,
}) => {
  if (!open) return null;

  const languages = [
    { code: 'en', flag: '🇺🇸', name: 'English', native: 'English' },
    { code: 'ru', flag: '🇷🇺', name: 'Russian', native: 'Русский' },
    { code: 'uk', flag: '🇺🇦', name: 'Ukrainian', native: 'Українська' },
  ];

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.language')}
      testId="settings-language-sheet"
    >
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {languages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            onClick={() => {
              changeLanguage(lang.code as any);
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/10 border border-[var(--nova-border-subtle)] text-left transition cursor-pointer"
          >
            <span className="text-2xl">{lang.flag}</span>
            <div className="flex-1 min-w-0">
              <p className="text-[0.8125rem] font-medium text-[var(--nova-text-primary)] truncate">{lang.name}</p>
              <p className="nova-caption text-[var(--nova-text-muted)] truncate">{lang.native}</p>
            </div>
            {language === lang.code && <Check className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0" />}
          </button>
        ))}
      </div>
    </SettingsSheet>
  );
};