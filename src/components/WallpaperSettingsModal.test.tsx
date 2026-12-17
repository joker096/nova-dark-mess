/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WallpaperSettingsModal } from './WallpaperSettingsModal';
import { WALLPAPER_OPTIONS } from '../data/wallpapers';
import { LanguageProvider } from '../context/LanguageContext';

const premiumState = { allowed: false };
vi.mock('../hooks/usePremium', () => ({
  usePremium: () => ({
    premium: premiumState.allowed,
    loading: false,
    canUse: (feature: string) => premiumState.allowed && feature === 'wallpaper',
    freeDaysRemaining: 0,
    minSubscriptionCost: 390,
  }),
}));

const renderWithLanguage = (ui: JSX.Element) => render(<LanguageProvider>{ui}</LanguageProvider>);

const premiumWallpaper = WALLPAPER_OPTIONS.find((option) => option.premium)!;
const freeWallpaper = WALLPAPER_OPTIONS.find((option) => !option.premium)!;

const renderModal = (onSelect = vi.fn()) => {
  renderWithLanguage(
    <WallpaperSettingsModal
      isOpen
      currentWallpaper="neon-nebula"
      onSelect={onSelect}
      onCycle={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  return onSelect;
};

beforeEach(() => {
  premiumState.allowed = false;
});

describe('WallpaperSettingsModal premium gating', () => {
  it('keeps premium wallpapers locked without opening checkout', () => {
    const onSelect = renderModal();

    const locked = screen.getByTestId(`wallpaper-${premiumWallpaper.id}`);
    expect(locked.getAttribute('data-premium-locked')).toBe('true');
    expect(locked.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(locked);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('applies free wallpapers while purchases are paused', () => {
    const onSelect = renderModal();

    fireEvent.click(screen.getByTestId(`wallpaper-${freeWallpaper.id}`));

    expect(onSelect).toHaveBeenCalledWith(freeWallpaper.id);
  });

  it('lets premium users pick premium wallpapers', () => {
    premiumState.allowed = true;
    const onSelect = renderModal();

    const unlocked = screen.getByTestId(`wallpaper-${premiumWallpaper.id}`);
    expect(unlocked.getAttribute('data-premium-locked')).toBeNull();

    fireEvent.click(unlocked);
    expect(onSelect).toHaveBeenCalledWith(premiumWallpaper.id);
  });
});
