import React, { useCallback, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { usePremium } from '../../../hooks/usePremium';
import {
  ACCENT_COLORS,
  applyAccentColor,
  applyFontSize,
  FontSize,
} from '../../../lib/ui/appearance';
import {
  SettingsSection,
  SettingsTile,
  IconSegmented,
  type IconSegmentOption,
} from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import { CryptoCheckoutModal } from '../../../components/CryptoCheckoutModal';
import {
  IconSun as SunIcon,
  IconMoon as MoonIcon,
  IconDeviceDesktop as MonitorIcon,
  IconLanguage as LanguageIcon,
  IconPalette as PaletteIcon,
  IconSparkles as SparklesIcon,
  IconHandClick as HandIcon,
  IconLock as LockIcon,
  IconCheck as CheckIcon,
} from '@tabler/icons-react';

const THEME_OPTIONS: Array<{
  value: 'light' | 'dark' | 'system';
  label: string;
  description: string;
  icon: React.ReactNode;
  preview: string; // CSS for preview swatch
}> = [
  { 
    value: 'light', 
    label: 'Light', 
    description: 'Always use light mode',
    icon: <SunIcon className="w-5 h-5" />,
    preview: 'bg-white border border-[var(--nova-border-color)]'
  },
  { 
    value: 'dark', 
    label: 'Dark', 
    description: 'Always use dark mode',
    icon: <MoonIcon className="w-5 h-5" />,
    preview: 'bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]'
  },
  { 
    value: 'system', 
    label: 'System', 
    description: 'Match system preference',
    icon: <MonitorIcon className="w-5 h-5" />,
    preview: 'bg-gradient-to-r from-white to-[var(--nova-canvas)] border border-[var(--nova-border-color)]'
  },
];

const FONT_SIZE_OPTIONS: IconSegmentOption<FontSize>[] = [
  { value: 'small', label: 'Small', icon: <Typography.Caption className="font-bold">A</Typography.Caption> },
  { value: 'medium', label: 'Medium', icon: <Typography.Body size="sm" className="font-bold">A</Typography.Body> },
  { value: 'large', label: 'Large', icon: <Typography.Title size="sm" className="font-bold">A</Typography.Title> },
];

const FAB_SIDE_OPTIONS: IconSegmentOption<'left' | 'right'>[] = [
  { value: 'left', label: 'Left hand', icon: <HandIcon className="w-4 h-4 -scale-x-100" /> },
  { value: 'right', label: 'Right hand', icon: <HandIcon className="w-4 h-4" /> },
];

const CHAT_COLOR_OPTIONS: Array<{
  value: 'default' | 'sapphire' | 'amethyst' | 'emerald';
  label: string;
  gradient: string;
  description: string;
}> = [
  { 
    value: 'default', 
    label: 'Default', 
    gradient: 'from-[var(--nova-chat-theme-default-from)] to-[var(--nova-chat-theme-default-to)]',
    description: 'Classic Nova orange'
  },
  { 
    value: 'sapphire', 
    label: 'Sapphire', 
    gradient: 'from-[var(--nova-chat-theme-sapphire-from)] to-[var(--nova-chat-theme-sapphire-to)]',
    description: 'Cool blue tones'
  },
  { 
    value: 'amethyst', 
    label: 'Amethyst', 
    gradient: 'from-[var(--nova-chat-theme-amethyst-from)] to-[var(--nova-chat-theme-amethyst-to)]',
    description: 'Purple magic'
  },
  { 
    value: 'emerald', 
    label: 'Emerald', 
    gradient: 'from-[var(--nova-chat-theme-emerald-from)] to-[var(--nova-chat-theme-emerald-to)]',
    description: 'Fresh green vibes'
  },
];

// Radio card component for theme/chat color selection
interface RadioCardProps {
  option: (typeof THEME_OPTIONS)[0] | (typeof CHAT_COLOR_OPTIONS)[0];
  isSelected: boolean;
  isPremiumLocked?: boolean;
  onSelect: () => void;
  label: string;
  description?: string;
  t: (...args: any[]) => any;
  variant?: 'theme' | 'color';
}

const RadioCard = React.memo(function RadioCard({ 
  option, 
  isSelected, 
  isPremiumLocked = false,
  onSelect, 
  label, 
  description,
  t,
  variant = 'theme'
}: RadioCardProps) {
  const baseClass = 'relative flex flex-col items-center gap-2 p-3 rounded-xl border transition-all duration-200 cursor-pointer min-h-[44px] w-full';
  const selectedClass = 'bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/40 shadow-sm shadow-[var(--nova-accent-color)]/25';
  const unselectedClass = 'bg-[var(--nova-overlay-weak)] border-transparent hover:bg-[var(--nova-overlay-medium)]';
  const disabledClass = isPremiumLocked ? ' opacity-60 pointer-events-none' : '';
  const className = `${baseClass} ${isSelected ? selectedClass : unselectedClass}${disabledClass}`;

  const getPreview = () => {
    if (variant === 'theme') {
      return <div className={`w-full h-10 rounded-lg border border-[var(--nova-border-color)] ${(option as typeof THEME_OPTIONS[0]).preview}`} />;
    } else {
      return (
        <div className="relative w-full h-10 rounded-full border border-[var(--nova-border-color)] shadow-sm overflow-hidden">
          <div className={`absolute inset-0 bg-gradient-to-tr ${(option as typeof CHAT_COLOR_OPTIONS[0]).gradient}`} />
          <div className="absolute inset-1 rounded-full bg-[var(--nova-overlay-strong)]" />
          {isPremiumLocked && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
              <LockIcon className="w-5 h-5 text-[var(--nova-text-primary)]" />
            </div>
          )}
        </div>
      );
    }
  };

  return (
    <button
      type="button"
      aria-disabled={isPremiumLocked}
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onSelect}
      className={className}
    >
      {getPreview()}
      <div className="text-center w-full">
        <Typography.Body size="sm" className={`font-medium ${isPremiumLocked ? 'text-[var(--nova-text-muted)]' : ''}`}>
          {label}
        </Typography.Body>
        {description && (
          <Typography.Caption className="text-[var(--nova-text-tertiary)]">
            {description}
          </Typography.Caption>
        )}
      </div>
      {isSelected && (
        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center">
          <CheckIcon className="w-3 h-3 fill-[var(--nova-text-primary)]" />
        </div>
      )}
      {isPremiumLocked && (
        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-accent-color)] flex items-center justify-center">
          <LockIcon className="w-3 h-3 fill-[var(--nova-text-primary)]" />
        </div>
      )}
    </button>
  );
});

interface ChatColorOptionProps {
  opt: (typeof CHAT_COLOR_OPTIONS)[0];
  isSelected: boolean;
  isPremiumLocked: boolean;
  onSelect: () => void;
  t: (...args: any[]) => any;
}

const ChatColorOption = React.memo(function ChatColorOption({
  opt,
  isSelected,
  isPremiumLocked,
  onSelect,
  t,
}: ChatColorOptionProps) {
  const label = opt.value === 'default'
    ? t('settings.chatColorDefault')
    : opt.value === 'sapphire'
    ? t('settings.chatColorSapphire')
    : opt.value === 'amethyst'
    ? t('settings.chatColorAmethyst')
    : t('settings.chatColorEmerald');

  const baseClass = 'flex-1 flex flex-col items-center gap-1 py-2 px-2 rounded-xl border transition cursor-pointer relative overflow-hidden min-h-[44px]';
  const selectedClass = 'bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/40 text-[var(--nova-accent-color)] font-semibold shadow-sm shadow-[var(--nova-accent-color)]/25';
  const unselectedClass = 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]';
  const disabledClass = isPremiumLocked ? ' opacity-60' : '';
  const className = `${baseClass} ${isSelected ? selectedClass : unselectedClass}${disabledClass}`;

  return (
    <button
      key={opt.value}
      type="button"
      aria-disabled={isPremiumLocked}
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onSelect}
      className={className}
    >
      <div className="relative w-8 h-8 rounded-full border border-[var(--nova-border-color)] shadow-sm overflow-hidden">
        <div className={`absolute inset-0 bg-gradient-to-tr ${opt.gradient}`} />
        <div className="absolute inset-1 rounded-full bg-[var(--nova-overlay-strong)]" />
        {isPremiumLocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <LockIcon className="w-4 h-4 text-[var(--nova-text-primary)]" />
          </div>
        )}
      </div>
      <Typography.Caption className={`font-medium ${isPremiumLocked ? 'text-[var(--nova-text-muted)]' : ''}`}>
        {label}
      </Typography.Caption>
      {isPremiumLocked && (
        <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-accent-color)] flex items-center justify-center">
          <LockIcon className="w-3 h-3 fill-[var(--nova-text-primary)]" />
        </span>
      )}
    </button>
  );
});

export const GeneralTab = React.memo(function GeneralTab() {
  const { t } = useLanguage();
  const { state, updateAppSetting } = useSettings();
  const { premium, checkout, minSubscriptionCost, freeDaysRemaining, loading } = usePremium();
  const [cryptoModalOpen, setCryptoModalOpen] = useState(false);

  const handleThemeChange = useCallback((value: 'light' | 'dark' | 'system') => {
    updateAppSetting('appTheme', value);
    applyAccentColor(ACCENT_COLORS[state.app.chatColorTheme]);
  }, [updateAppSetting, state.app.chatColorTheme]);

  const handleFontSizeChange = useCallback((value: FontSize) => {
    updateAppSetting('fontSize', value);
    applyFontSize(value);
  }, [updateAppSetting]);

  const handleFabSideChange = useCallback((value: 'left' | 'right') => {
    updateAppSetting('fabSide', value);
  }, [updateAppSetting]);

  const handleChatColorChange = useCallback((value: 'default' | 'sapphire' | 'amethyst' | 'emerald') => {
    if (value !== 'default' && !premium) {
      checkout();
      return;
    }
    updateAppSetting('chatColorTheme', value);
    applyAccentColor(ACCENT_COLORS[value]);
  }, [updateAppSetting, premium, checkout]);

  const freeDays = freeDaysRemaining();

  return (
    <>
      <SettingsSection
        title={t('settings.language')}
        icon={<LanguageIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1" role="region" aria-label={t('settings.language')}>
          <LanguageSwitcher />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.appearance')}
        icon={<PaletteIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-4 px-1">
          <div>
            <Typography.Label as="label" className="block mb-1.5">{t('settings.theme')}</Typography.Label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('settings.theme')}>
              {THEME_OPTIONS.map((opt) => (
                <RadioCard
                  key={opt.value}
                  option={opt}
                  isSelected={state.app.appTheme === opt.value}
                  onSelect={() => handleThemeChange(opt.value)}
                  label={t(`settings.theme${opt.value.charAt(0).toUpperCase() + opt.value.slice(1)}`)}
                  description={t(`settings.theme${opt.value.charAt(0).toUpperCase() + opt.value.slice(1)}Desc`)}
                  t={t}
                  variant="theme"
                />
              ))}
            </div>
          </div>

          <div>
            <Typography.Label as="label" className="block mb-1.5">{t('settings.fontSize')}</Typography.Label>
            <IconSegmented
              options={FONT_SIZE_OPTIONS}
              value={state.app.fontSize}
              onChange={handleFontSizeChange}
              ariaLabel={t('settings.fontSize')}
              testId="settings-font-size-segmented"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Typography.Label as="label">{t('settings.fabSide', { defaultValue: 'One-handed button' })}</Typography.Label>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.fabSideDesc', { defaultValue: 'Side of the New Action button' })}</Typography.Caption>
            </div>
            <IconSegmented
              options={FAB_SIDE_OPTIONS}
              value={state.app.fabSide}
              onChange={handleFabSideChange}
              ariaLabel={t('settings.fabSide', { defaultValue: 'One-handed button' })}
              testId="settings-fab-side-segmented"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Typography.Label as="label">{t('settings.chatColors')}</Typography.Label>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.chatColorsDesc')}</Typography.Caption>
            </div>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t('settings.chatColors')}>
              {CHAT_COLOR_OPTIONS.map((opt) => (
                <RadioCard
                  key={opt.value}
                  option={opt}
                  isSelected={state.app.chatColorTheme === opt.value}
                  isPremiumLocked={opt.value !== 'default' && !premium}
                  onSelect={() => handleChatColorChange(opt.value)}
                  label={opt.value === 'default' 
                    ? t('settings.chatColorDefault') 
                    : opt.value === 'sapphire'
                    ? t('settings.chatColorSapphire')
                    : opt.value === 'amethyst'
                    ? t('settings.chatColorAmethyst')
                    : t('settings.chatColorEmerald')}
                  description={opt.description}
                  t={t}
                  variant="color"
                />
              ))}
            </div>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.premium')}
        icon={<SparklesIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-3 px-1">
          <Typography.Body size="sm">{t('settings.premiumDesc')}</Typography.Body>
          {freeDays > 0 && (
            <div className="px-1 py-1.5 rounded-xl border border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/10 text-xs text-[var(--nova-accent-color)]">
              {t('settings.premiumFreeTrial', { days: freeDays })}
            </div>
          )}
          <button
            onClick={async () => {
              const r = await checkout();
              if (!r.ok && r.error) alert(r.error);
            }}
            disabled={loading || premium}
            className={`w-full py-2.5 px-4 rounded-xl border transition cursor-pointer active:scale-95 flex items-center justify-center gap-2 shadow-md ${
              premium
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] border-[var(--nova-accent-color)] shadow-lg shadow-[var(--nova-accent-color)]/25'
                : 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:border-[var(--nova-accent-color)]/30'
            }`}
          >
            <SparklesIcon className="w-4 h-4" />
            <span>
              {premium
                ? t('settings.premiumActive')
                : `${t('settings.premiumUpgrade')} • ${minSubscriptionCost / 100} ${t('settings.premiumCurrency')}`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setCryptoModalOpen(true)}
            disabled={premium}
            className="w-full py-2 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <IconCurrencyDollar className="w-3.5 h-3.5 mr-1.5" />
            {t('premium.cryptoTitle')}
          </button>
        </div>
      </SettingsSection>

      <CryptoCheckoutModal
        isOpen={cryptoModalOpen}
        onClose={() => setCryptoModalOpen(false)}
        onSuccess={() => setCryptoModalOpen(false)}
      />
    </>
  );
});

import { IconCurrencyDollar } from '@tabler/icons-react';