import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  X,
  Check,
  RotateCw,
  Palette,
  Layers,
  Sparkles,
  Sliders,
  CheckCheck,
  Lock,
} from 'lucide-react';
import {
  WALLPAPER_OPTIONS,
  WallpaperId,
  WallpaperOption,
  WallpaperCategory,
} from '../data/wallpapers';
import { DoodleBackground } from './DoodleBackground';
import { usePremium } from '../hooks/usePremium';
import { useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';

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
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.6 };
  const [selectedCategory, setSelectedCategory] = useState<WallpaperCategory>('all');
  const [localIntensity, setLocalIntensity] = useState<number>(intensity);
  const { canUse } = usePremium();
  const premiumWallpapers = canUse('wallpaper');
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);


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
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          key="wallpaper-settings-overlay"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={transition}
          data-testid="wallpaper-settings-overlay"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
        >
          <motion.div
            ref={dialogRef}
            data-testid="wallpaper-settings-modal"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 5, scale: 0.995 }}
            transition={transition}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallpaper-modal-title"
            className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md p-4 text-[var(--nova-text-primary)] shadow-2xl space-y-4 max-h-[92dvh] flex flex-col"
          >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--nova-border-subtle)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h3 id="wallpaper-modal-title" className="font-bold text-sm text-[var(--nova-text-primary)] leading-tight">
                {t('wallpaper.title')}
              </h3>
              <p className="text-[10.5px] text-[var(--nova-text-muted)]">
                {t('wallpaper.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Cycle / Shuffle button */}
            <button
              type="button"
              onClick={onCycle}
              aria-label={t('wallpaper.cycle')}
              className={`px-2.5 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)] hover:text-[var(--nova-on-accent)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] flex items-center gap-1.5 text-[11px] font-medium cursor-pointer ${prefersReducedMotion ? '' : 'transition active:scale-95'}`}
              title={t('wallpaper.cycleHint')}
            >
              <RotateCw className="w-3 h-3" />
              <span>{t('wallpaper.cycle')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              data-testid="wallpaper-modal-close"
              className={`w-11 h-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] cursor-pointer ${prefersReducedMotion ? '' : 'transition'}`}
              title={t('common.close')} aria-label={t('common.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Mini Preview with Chat Message Samples */}
        <div className="relative rounded-2xl overflow-hidden border border-[var(--nova-border-subtle)] p-3 h-24 flex flex-col justify-between shadow-inner">
          <DoodleBackground wallpaperId={currentWallpaper} intensity={localIntensity} />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[var(--nova-text-primary)] bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full border border-[var(--nova-border-subtle)]">
                {activeOption.name}
              </span>
              <span className="text-[9px] text-[var(--nova-accent-color)] font-medium bg-[var(--nova-accent-color)]/15 px-1.5 py-0.5 rounded-full border border-[var(--nova-accent-color)]/30 uppercase tracking-wider">
                {t('wallpaper.active')}
              </span>
            </div>
            <span className="text-[9.5px] text-[var(--nova-text-secondary)] bg-black/40 px-2 py-0.5 rounded-full">
              {t('wallpaper.preview')}
            </span>
          </div>

          {/* Sample Chat Bubbles */}
          <div className="relative z-10 space-y-1.5">
            <div className="flex justify-start">
              <div className="bg-[var(--nova-surface-raised)]/90 border border-[var(--fixed-white-8)] text-[var(--nova-text-primary)] rounded-[14px] rounded-tl-[2px] px-2.5 py-1 text-[11px] shadow-sm max-w-[70%]">
                {t('wallpaper.sampleIncoming')}
              </div>
            </div>
            <div className="flex justify-end">
              <div className="bg-gradient-to-r from-[var(--nova-accent-color, ff521a)] to-[var(--nova-accent-color, ff3b00)] text-[var(--nova-on-accent)] rounded-[14px] rounded-br-[2px] px-2.5 py-1 text-[11px] shadow-md shadow-[var(--nova-accent-color)]/20 flex items-center gap-1.5">
                <span>{t('wallpaper.sampleOutgoing')}</span>
                <CheckCheck className="w-3 h-3 text-[var(--nova-text-primary)]" />
              </div>
            </div>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[var(--nova-surface-raised)] rounded-xl border border-[var(--nova-border-subtle)]">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg ${prefersReducedMotion ? '' : 'transition'} cursor-pointer flex items-center justify-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{t('wallpaper.allCount', { count: WALLPAPER_OPTIONS.length })}</span>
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
            <span>{t('wallpaper.gradientCategory')}</span>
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
            <span>{t('wallpaper.patternCategory')}</span>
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
                tabIndex={isLocked ? -1 : 0}
                aria-label={`${item.name}${isLocked ? ' (locked)' : ''}`}
                aria-disabled={isLocked || undefined}
                onClick={() => {
                  if (isLocked) return;
                  onSelect(item.id);
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  if (isLocked) return;
                  onSelect(item.id);
                }}
                className={`relative rounded-2xl overflow-hidden border p-3 cursor-pointer flex flex-col justify-between min-h-[104px] group ${prefersReducedMotion ? '' : 'transition-all duration-200 active:scale-[0.98]'} ${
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
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] backdrop-blur-md text-[var(--nova-text-secondary)] font-medium">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] font-medium">
                      {t(item.category === 'gradients' ? 'wallpaper.gradientCategory' : 'wallpaper.patternCategory')}
                    </span>
                  )}

                  {isLocked ? (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-amber-300 border border-amber-400/40 font-semibold">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  ) : (
                    isSelected && (
                      <div data-testid="wallpaper-selected-indicator" className={`w-5 h-5 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/50 ${prefersReducedMotion ? '' : 'animate-in zoom-in-75 duration-150'}`}>
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )
                  )}
                </div>

                {/* Bottom Title & Subtitle */}
                <div className="relative z-10 mt-4">
                  <p className={`text-xs font-bold text-[var(--nova-text-primary)] truncate group-hover:text-[var(--nova-accent-color)] ${prefersReducedMotion ? '' : 'transition'}`}>
                    {item.name}
                  </p>
                  <p className="text-[9.5px] text-[var(--nova-text-muted)] truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pattern and glow intensity slider */}
        <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-2xl p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--nova-text-secondary)] font-medium flex items-center gap-1.5">
              <Sliders className="w-3 h-3 text-[var(--nova-accent-color)]" />
              {t('wallpaper.patternGlowIntensity')}
            </span>
            <span className="text-[var(--nova-text-primary)] font-mono text-[10px] bg-[var(--nova-overlay-weak)] px-2 py-0.5 rounded-md">
              {localIntensity}%
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[9px] text-[var(--nova-text-muted)]">{t('wallpaper.subtle')}</span>
            <input
              type="range"
              min="20"
              max="100"
              step="5"
              value={localIntensity}
              onChange={handleIntensitySlider}
              className="flex-1 h-1.5 bg-[var(--nova-overlay-medium)] rounded-lg appearance-none cursor-pointer accent-[var(--nova-accent-color)]"
            />
            <span className="text-[9px] text-[var(--nova-text-muted)]">{t('wallpaper.vivid')}</span>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center pt-1 border-t border-[var(--nova-border-subtle)] flex items-center justify-between text-[10.5px] text-[var(--nova-text-muted)]">
          <span>{t('wallpaper.savedAcrossSessions')}</span>
          <button
            type="button"
            onClick={() => onSelect('neon-nebula')}
            className="text-[var(--nova-accent-color)] hover:underline cursor-pointer"
          >
            {t('wallpaper.resetToDefault')}
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
