import React, { useState } from 'react';
import { IconX as X, IconCheck as Check, IconRotate as Rotate, IconPalette as Palette, IconLayersOff as Layers, IconAdjustmentsHorizontal as Sliders, IconSparkles as Sparkles, IconChecks as CheckCheck2, IconLock as Lock } from '@tabler/icons-react';
import {
  WALLPAPER_OPTIONS,
  WallpaperId,
  WallpaperOption,
  WallpaperCategory} from '../data/wallpapers';
import { DoodleBackground } from './DoodleBackground';
import { usePremium } from '../hooks/usePremium';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { useLanguage } from '../context/LanguageContext';
import { Typography } from '../lib/ui';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';

interface WallpaperSettingsModalProps {
  isOpen: boolean;
  currentWallpaper: WallpaperId;
  intensity?: number;
  onSelect: (id: WallpaperId) => void;
  onIntensityChange?: (intensity: number) => void;
  onCycle: () => void;
  onClose: () => void;
}

export const WallpaperSettingsModal: React.FC<WallpaperSettingsModalProps> = ({
  isOpen,
  currentWallpaper,
  intensity = 70,
  onSelect,
  onIntensityChange,
  onCycle,
  onClose,
}) => {
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<WallpaperCategory>('all');
  const [localIntensity, setLocalIntensity] = useState<number>(intensity);
  const { canUse, checkout } = usePremium();
  const premiumWallpapers = canUse('wallpaper');
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  const filteredWallpapers = WALLPAPER_OPTIONS.filter((item) => {
    if (selectedCategory === 'all') return true;
    return item.category === selectedCategory;
  });

  const activeOption =
    WALLPAPER_OPTIONS.find((w) => w.id === currentWallpaper) || WALLPAPER_OPTIONS[0];

  const handleIntensitySlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setLocalIntensity(val);
    if (onIntensityChange) {
      onIntensityChange(val);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 animate-in fade-in duration-200"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallpaper-modal-title"
        className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md p-4 text-[var(--nova-text-primary)] shadow-2xl space-y-4 animate-in slide-in-from-bottom-4 duration-300 max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--nova-border-subtle)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
              <Palette className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <Typography.Title size="sm" as="h3" id="wallpaper-modal-title" className="leading-tight">
                {t('wallpaper.title', { defaultValue: 'Chat Background' })}
              </Typography.Title>
              <p className="nova-caption text-[var(--nova-text-muted)]">
                {t('wallpaper.subtitle', { defaultValue: 'Dark abstract gradients & geometric patterns' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Cycle / Shuffle button */}
            <button
              onClick={onCycle}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)] hover:text-[var(--nova-on-accent)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] transition flex items-center gap-1.5 nova-caption font-medium cursor-pointer active:scale-95"
              title={t('wallpaper.cycleAria', { defaultValue: 'Cycle to next wallpaper' })}
            >
              <Rotate className="w-3 h-3" />
              <span>{t('wallpaper.cycle', { defaultValue: 'Cycle' })}</span>
            </button>

            <button
              onClick={onClose}
              className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer`}
              title={t('wallpaper.closeAria', { defaultValue: 'Close menu' })}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Chat Preview with Interactive Scrolling */}
        <div className="relative rounded-2xl overflow-hidden border border-[var(--nova-border-subtle)] p-3 h-36 flex flex-col justify-between shadow-inner">
          <DoodleBackground wallpaperId={currentWallpaper} intensity={localIntensity} />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="nova-caption font-semibold text-[var(--nova-text-primary)] bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full border border-[var(--nova-border-subtle)]">
                {activeOption.name}
              </span>
              <span className="nova-caption text-[var(--nova-accent-color)] font-medium bg-[var(--nova-accent-color)]/15 px-1.5 py-0.5 rounded-full border border-[var(--nova-accent-color)]/30 uppercase tracking-wider">
                Active
              </span>
            </div>
            <span className="nova-caption text-[var(--nova-text-secondary)] bg-black/40 px-2 py-0.5 rounded-full">
              {t('wallpaper.livePreview', { defaultValue: 'Live Preview' })}
            </span>
          </div>

          {/* Interactive Chat Preview with Scroll */}
          <div className="relative z-10 h-[140px] overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
            {/* Message 1 - Received */}
            <div className="flex justify-start animate-in fade-in slide-in-from-left-2 duration-300">
              <div className="bg-[var(--nova-surface-raised)]/90 border border-white/[0.08] text-[var(--nova-text-primary)] rounded-[14px] rounded-tl-[2px] px-2.5 py-1 nova-caption shadow-sm max-w-[75%]">
                {t('wallpaper.sampleReceived', { defaultValue: 'Sounds good, let\'s meet at 7pm!' })}
              </div>
            </div>
            {/* Message 2 - Sent */}
            <div className="flex justify-end animate-in fade-in slide-in-from-right-2 duration-300 delay-100">
              <div className="bg-gradient-to-r from-[var(--nova-accent-color, ff521a)] to-[var(--nova-accent-color, ff3b00)] text-[var(--nova-on-accent)] rounded-[14px] rounded-br-[2px] px-2.5 py-1 nova-caption shadow-md shadow-[var(--nova-accent-color)]/20 flex items-center gap-1.5 max-w-[75%]">
                <span>{t('wallpaper.sampleSent', { defaultValue: 'Deal! See you there 🙌' })}</span>
                <CheckCheck2 className="w-3 h-3 text-[var(--nova-text-primary)]" />
              </div>
            </div>
            {/* Message 3 - Received */}
            <div className="flex justify-start animate-in fade-in slide-in-from-left-2 duration-300 delay-200">
              <div className="bg-[var(--nova-surface-raised)]/90 border border-white/[0.08] text-[var(--nova-text-primary)] rounded-[14px] rounded-tl-[2px] px-2.5 py-1 nova-caption shadow-sm max-w-[75%]">
                {t('wallpaper.sampleReceived2', { defaultValue: 'Perfect! Bring the dessert?' })}
              </div>
            </div>
            {/* Message 4 - Sent */}
            <div className="flex justify-end animate-in fade-in slide-in-from-right-2 duration-300 delay-300">
              <div className="bg-gradient-to-r from-[var(--nova-accent-color, ff521a)] to-[var(--nova-accent-color, ff3b00)] text-[var(--nova-on-accent)] rounded-[14px] rounded-br-[2px] px-2.5 py-1 nova-caption shadow-md shadow-[var(--nova-accent-color)]/20 flex items-center gap-1.5 max-w-[75%]">
                <span>{t('wallpaper.sampleSent2', { defaultValue: 'On it! 🍰' })}</span>
                <CheckCheck2 className="w-3 h-3 text-[var(--nova-text-primary)]" />
              </div>
            </div>
            {/* Message 5 - Received with image */}
            <div className="flex justify-start animate-in fade-in slide-in-from-left-2 duration-300 delay-400">
              <div className="bg-[var(--nova-surface-raised)]/90 border border-white/[0.08] text-[var(--nova-text-primary)] rounded-[14px] rounded-tl-[2px] px-2.5 py-1 nova-caption shadow-sm max-w-[75%]">
                {t('wallpaper.sampleReceived3', { defaultValue: '📸 Photo' })}
              </div>
            </div>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[var(--nova-surface-raised)] rounded-xl border border-[var(--nova-border-subtle)]">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{t('wallpaper.all', { defaultValue: 'All' })} ({WALLPAPER_OPTIONS.length})</span>
          </button>

          <button
            onClick={() => setSelectedCategory('gradients')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
              selectedCategory === 'gradients'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>{t('wallpaper.abstractGradients', { defaultValue: 'Abstract Gradients' })}</span>
          </button>

          <button
            onClick={() => setSelectedCategory('geometric')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
              selectedCategory === 'geometric'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span>{t('wallpaper.geometric', { defaultValue: 'Geometric' })}</span>
          </button>
        </div>

        {/* Wallpaper Grid */}
        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto no-scrollbar py-1 pr-0.5 flex-1 max-h-[38vh]">
          {filteredWallpapers.map((item: WallpaperOption) => {
            const isSelected = item.id === currentWallpaper;
            const isLocked = item.premium === true && !premiumWallpapers;

            return (
              <div
                key={item.id}
                data-testid={`wallpaper-${item.id}`}
                data-premium-locked={isLocked ? 'true' : undefined}
                role="button"
                tabIndex={0}
                aria-label={`${item.name}${isLocked ? ' (Premium)' : ''}`}
                aria-disabled={isLocked || undefined}
                onClick={() => {
                  // Premium wallpapers open the local checkout instead of applying.
                  if (isLocked) {
                    void checkout();
                    return;
                  }
                  onSelect(item.id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  if (isLocked) {
                    void checkout();
                    return;
                  }
                  onSelect(item.id);
                }}
                className={`relative rounded-2xl overflow-hidden border p-3 cursor-pointer transition-all duration-200 flex flex-col justify-between min-h-[104px] group active:scale-[0.98] ${
                  isSelected
                    ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/40 shadow-lg shadow-[var(--nova-accent-color)]/15 bg-[var(--nova-surface-high)]'
                    : 'border-[var(--nova-border-subtle)] hover:border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]'
                }`}
              >
                {/* Visual Swatch Preview with actual SVG/Gradient Wallpaper */}
                <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none opacity-90">
                  <DoodleBackground wallpaperId={item.id} intensity={localIntensity} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--nova-surface)] via-[var(--nova-surface-raised)]/50 to-transparent" />
                </div>

                {/* Top Badge / Active indicator */}
                <div className="relative z-10 flex items-center justify-between">
                  {item.badge ? (
                    <span className="nova-caption px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] backdrop-blur-md text-[var(--nova-text-secondary)] font-medium">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="nova-caption px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] font-medium">
                      {item.category === 'gradients'
                        ? t('wallpaper.gradient', { defaultValue: 'Gradient' })
                        : t('wallpaper.geometric', { defaultValue: 'Geometric' })}
                    </span>
                  )}

                  {isLocked ? (
                    <span className="flex items-center gap-1 nova-caption px-1.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-amber-300 border border-amber-400/40 font-semibold">
                      <Lock className="w-2.5 h-2.5" />
                      Premium
                    </span>
                  ) : (
                    isSelected && (
                      <div className="w-5 h-5 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/50 animate-in zoom-in-75 duration-150">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )
                  )}
                </div>

                {/* Bottom Title & Subtitle */}
                <div className="relative z-10 mt-4">
                  <p className="text-xs font-bold text-[var(--nova-text-primary)] truncate group-hover:text-[var(--nova-accent-color)] transition">
                    {item.name}
                  </p>
                  <p className="nova-caption text-[var(--nova-text-muted)] truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pattern & Glow Intensity Slider */}
        <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-2xl p-3 space-y-1.5">
          <div className="flex items-center justify-between nova-caption">
            <span className="text-[var(--nova-text-secondary)] font-medium flex items-center gap-1.5">
              <Sliders className="w-3 h-3 text-[var(--nova-accent-color)]" />
              {t('wallpaper.patternGlowIntensity', { defaultValue: 'Pattern & Glow Intensity' })}
            </span>
            <span className="text-[var(--nova-text-primary)] font-mono nova-caption bg-[var(--nova-overlay-weak)] px-2 py-0.5 rounded-md">
              {localIntensity}%
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="nova-caption text-[var(--nova-text-muted)]">{t('wallpaper.subtle', { defaultValue: 'Subtle' })}</span>
            <input
              type="range"
              min="20"
              max="100"
              step="5"
              value={localIntensity}
              onChange={handleIntensitySlider}
              className="flex-1 h-1.5 bg-[var(--nova-overlay-medium)] rounded-lg appearance-none cursor-pointer accent-[var(--nova-accent-color)]"
            />
            <span className="nova-caption text-[var(--nova-text-muted)]">{t('wallpaper.vivid', { defaultValue: 'Vivid' })}</span>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center pt-1 border-t border-[var(--nova-border-subtle)] flex items-center justify-between nova-caption text-[var(--nova-text-muted)]">
          <span>{t('wallpaper.savedAcrossSessions', { defaultValue: 'Saved across sessions in browser' })}</span>
          <button
            onClick={() => onSelect('neon-nebula')}
            className="text-[var(--nova-accent-color)] hover:underline cursor-pointer"
          >
            {t('wallpaper.resetDefault', { defaultValue: 'Reset default' })}
          </button>
        </div>
      </div>
    </div>
  );
};
























