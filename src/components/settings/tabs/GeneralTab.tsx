import React, { useCallback, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { usePremium } from '../../../hooks/usePremium';
import {
  ACCENT_COLORS,
  applyAccentColor,
  applyAppTheme,
  applyFontSize,
  FontSize,
} from '../../../lib/ui/appearance';
import { SettingsSection, IconSegmented, type IconSegmentOption } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import { CryptoCheckoutModal } from '../../../components/CryptoCheckoutModal';
import { DoodleBackground } from '../../../components/DoodleBackground';
import { WALLPAPER_OPTIONS, type WallpaperId } from '../../../data/wallpapers';
import { IconSun as SunIcon,
  IconMoon as MoonIcon,
  IconDeviceDesktop as MonitorIcon,
  IconLanguage as LanguageIcon,
  IconPalette as PaletteIcon,
  IconSparkles as SparklesIcon,
  IconHandClick as HandIcon,
  IconLock as LockIcon,
  IconCheck as CheckIcon,
  IconPhoto as ImageIcon,
} from '@tabler/icons-react';

type ThemeOption = {
  value: 'light' | 'dark' | 'system';
  label: string;
  description: string;
  icon: React.ReactNode;
  preview: string;
};

type ChatColorOption = {
  value: 'default' | 'sapphire' | 'amethyst' | 'emerald';
  label: string;
  gradient: string;
  description: string;
};

// Radio card component for theme/chat color selection
interface RadioCardProps {
  option: ThemeOption | ChatColorOption;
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
  t: _t,
  variant = 'theme'
}: RadioCardProps) {
  const isTheme = variant === 'theme';
  const themeOpt = isTheme ? option as ThemeOption : null;
  const colorOpt = !isTheme ? option as ChatColorOption : null;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      aria-label={label}
      onClick={onSelect}
      disabled={isPremiumLocked}
      className={`
        relative rounded-2xl border-2 transition-all duration-200 p-2 flex flex-col items-center justify-center gap-2
        ${isSelected 
          ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/10' 
          : 'border-[var(--nova-border-subtle)] hover:border-[var(--nova-accent-color)]/50 hover:bg-[var(--nova-overlay-weak)]'
        }
        ${isPremiumLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <div
        className={`
          w-full h-full aspect-square rounded-xl ${isTheme ? themeOpt?.preview : colorOpt?.gradient}
          ${variant === 'color' ? 'shadow-inner' : ''}
        `}
        style={colorOpt?.gradient ? { background: colorOpt.gradient } : undefined}
      />
      <Typography.Caption className={`
        text-center font-medium transition-colors
        ${isSelected ? 'text-[var(--nova-accent-color)]' : 'text-[var(--nova-text-secondary)]'}
        ${isPremiumLocked ? 'text-[var(--nova-text-muted)]' : ''}
      `}>
        {label}
      </Typography.Caption>
      {description && (
        <Typography.Caption className={`
          text-center text-xs leading-tight
          ${isPremiumLocked ? 'text-[var(--nova-text-muted)]' : 'text-[var(--nova-text-muted)]'}
        `}>
          {description}
        </Typography.Caption>
      )}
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
  const { premium, checkout, minSubscriptionCost, freeDaysRemaining, loading, expiresAt } = usePremium();
  const [cryptoModalOpen, setCryptoModalOpen] = useState(false);

  const THEME_OPTIONS: Array<{
    value: 'light' | 'dark' | 'system';
    label: string;
    description: string;
    icon: React.ReactNode;
    preview: string;
  }> = [
    { 
      value: 'light', 
      label: t('settings.themeLight'), 
      description: t('settings.themeLightDesc'),
      icon: <SunIcon className="w-5 h-5" />,
      preview: 'bg-white border border-[var(--nova-border-color)]'
    },
    { 
      value: 'dark', 
      label: t('settings.themeDark'), 
      description: t('settings.themeDarkDesc'),
      icon: <MoonIcon className="w-5 h-5" />,
      preview: 'bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]'
    },
    { 
      value: 'system', 
      label: t('settings.themeSystem'), 
      description: t('settings.themeSystemDesc'),
      icon: <MonitorIcon className="w-5 h-5" />,
      preview: 'bg-gradient-to-r from-white to-[var(--nova-canvas)] border border-[var(--nova-border-color)]'
    },
  ];

  const FONT_SIZE_OPTIONS: IconSegmentOption<FontSize>[] = [
    { value: 'small', label: t('settings.fontSizeSmall'), icon: <Typography.Caption className="font-bold">A</Typography.Caption> },
    { value: 'medium', label: t('settings.fontSizeMedium'), icon: <Typography.Body size="sm" className="font-bold">A</Typography.Body> },
    { value: 'large', label: t('settings.fontSizeLarge'), icon: <Typography.Title size="sm" className="font-bold">A</Typography.Title> },
    { value: 'xlarge', label: t('settings.fontSizeXLarge'), icon: <Typography.Title size="md" className="font-bold">A</Typography.Title> },
    { value: 'xxlarge', label: t('settings.fontSizeXXLarge'), icon: <Typography.Display size="md" className="font-bold">A</Typography.Display> },
  ];

  const FAB_SIDE_OPTIONS: IconSegmentOption<'left' | 'right'>[] = [
    { value: 'left', label: t('settings.fabSideLeft'), icon: <HandIcon className="w-4 h-4 -scale-x-100" /> },
    { value: 'right', label: t('settings.fabSideRight'), icon: <HandIcon className="w-4 h-4" /> },
  ];

  const CHAT_COLOR_OPTIONS: Array<{
    value: 'default' | 'sapphire' | 'amethyst' | 'emerald';
    label: string;
    gradient: string;
    description: string;
  }> = [
    { 
      value: 'default', 
      label: t('settings.chatColorDefault'), 
      gradient: 'from-[var(--nova-chat-theme-default-from)] to-[var(--nova-chat-theme-default-to)]',
      description: t('settings.chatColorDefaultDesc')
    },
    { 
      value: 'sapphire', 
      label: t('settings.chatColorSapphire'), 
      gradient: 'from-[var(--nova-chat-theme-sapphire-from)] to-[var(--nova-chat-theme-sapphire-to)]',
      description: t('settings.chatColorSapphireDesc')
    },
    { 
      value: 'amethyst', 
      label: t('settings.chatColorAmethyst'), 
      gradient: 'from-[var(--nova-chat-theme-amethyst-from)] to-[var(--nova-chat-theme-amethyst-to)]',
      description: t('settings.chatColorAmethystDesc')
    },
    { 
      value: 'emerald', 
      label: t('settings.chatColorEmerald'), 
      gradient: 'from-[var(--nova-chat-theme-emerald-from)] to-[var(--nova-chat-theme-emerald-to)]',
      description: t('settings.chatColorEmeraldDesc')
    },
  ];

  const handleThemeChange = useCallback((value: 'light' | 'dark' | 'system') => {
    updateAppSetting('appTheme', value);
    applyAppTheme(value);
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
                  label={opt.label}
                  description={opt.description}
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
              <Typography.Label as="label">{t('settings.fabSide')}</Typography.Label>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.fabSideDesc')}</Typography.Caption>
            </div>
            <IconSegmented
              options={FAB_SIDE_OPTIONS}
              value={state.app.fabSide}
              onChange={handleFabSideChange}
              ariaLabel={t('settings.fabSide')}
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
                  label={opt.label}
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
        title={t('settings.chatWallpaper')}
        icon={<ImageIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-3 px-1">
          <div className="py-2">
            <Typography.Label as="label" className="block mb-1.5">{t('settings.wallpaper')} </Typography.Label>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('settings.wallpaper')}>
              {WALLPAPER_OPTIONS.map((item) => {
                const isSelected = state.app.wallpaperId === item.id;
                const isLocked = item.premium === true && !premium;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-disabled={isLocked}
                    disabled={isLocked}
                    onClick={() => {
                      if (isLocked) { checkout(); return; }
                      updateAppSetting('wallpaperId', item.id);
                    }}
                    className={`relative rounded-xl overflow-hidden border p-1 cursor-pointer transition-all duration-200 group ${isSelected
                      ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/40 shadow-lg shadow-[var(--nova-accent-color)]/15'
                      : 'border-[var(--nova-border-subtle)] hover:border-[var(--nova-border-color)]'
                    } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div className="relative h-20 rounded-lg overflow-hidden">
                      <DoodleBackground wallpaperId={item.id as WallpaperId} intensity={50} className="h-full w-full" />
                      <div className="absolute inset-0 bg-black/20" />
                    </div>
                    <div className="absolute top-1 right-1 flex items-center gap-1">
                      {isLocked && (
                        <span className="px-1 py-0.5 rounded-full bg-black/50 text-amber-300 nova-caption border border-amber-400/40">
                          <LockIcon className="w-2.5 h-2.5" /> Premium
                        </span>
                      )}
                      {isSelected && (
                        <span className="w-3 h-3 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-on-accent)] shadow-md">
                          <CheckIcon className="w-2 h-2 stroke-[2]" />
                        </span>
                      )}
                    </div>
                    <Typography.Caption className="absolute bottom-1 left-1 z-10 bg-black/40 backdrop-blur text-xs text-white px-1.5 py-0.5 rounded">
                      {item.name}
                    </Typography.Caption>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-2">
            <div className="flex items-center justify-between mb-1.5 px-1">
              <Typography.Label as="label">{t('settings.wallpaperIntensity')}</Typography.Label>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{state.app.wallpaperIntensity}%</Typography.Caption>
            </div>
            <input
              type="range"
              min="20"
              max="100"
              step="5"
              value={state.app.wallpaperIntensity}
              onChange={(e) => updateAppSetting('wallpaperIntensity', Number(e.target.value))}
              className="w-full h-1.5 bg-[var(--nova-overlay-medium)] rounded-lg appearance-none cursor-pointer accent-[var(--nova-accent-color)]"
            />
            <div className="flex justify-between px-1 nova-caption text-[var(--nova-text-muted)] mt-0.5">
              <span>{t('settings.wallpaperSubtle', { defaultValue: 'Subtle' })}</span>
              <span>{t('settings.wallpaperVivid', { defaultValue: 'Vivid' })}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]">
            <div className="relative h-24">
              <DoodleBackground
                wallpaperId={state.app.wallpaperId as WallpaperId}
                intensity={state.app.wallpaperIntensity}
                className="h-full w-full rounded-xl overflow-hidden"
              />
              <div className="pointer-events-none absolute inset-0 bg-black/30 backdrop-blur-md flex items-center justify-center rounded-xl">
                <Typography.Caption className="text-white font-medium">
                  {t('settings.livePreview', { defaultValue: 'Live Preview' })}
                </Typography.Caption>
              </div>
            </div>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.premium')}
      >
        <div className="space-y-3 px-1">
          <Typography.Body size="sm">{t('settings.premiumDesc')}</Typography.Body>
          {freeDays > 0 && (
            <div className="p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
              <Typography.Body size="sm" className="text-[var(--nova-accent-color)]">
                {t('settings.premiumFreeTrial', { days: freeDays })}
              </Typography.Body>
            </div>
          )}
          {premium ? (
            <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
              <Typography.Body size="sm" className="text-green-400">
                {t('settings.premiumActive')}{' '}
                {expiresAt && t('settings.premiumExpires', { date: new Date(expiresAt).toLocaleDateString() })}
              </Typography.Body>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCryptoModalOpen(true)}
              className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] font-medium hover:bg-[var(--nova-accent-color)]/20 transition disabled:opacity-50"
              disabled={loading}
            >
              {loading ? t('settings.premiumUpgrade') : `${t('settings.premiumUpgrade')} — $${(minSubscriptionCost || 299) / 100}`}
            </button>
          )}
        </div>
        {cryptoModalOpen && (
          <CryptoCheckoutModal
            isOpen={cryptoModalOpen}
            onClose={() => setCryptoModalOpen(false)}
            onSuccess={() => setCryptoModalOpen(false)}
          />
        )}
      </SettingsSection>
    </>
  );
});