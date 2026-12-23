/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

import { WallpaperSettingsModal } from './WallpaperSettingsModal';
import { WALLPAPER_OPTIONS } from '../data/wallpapers';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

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

const premiumWallpaper = WALLPAPER_OPTIONS.find((option) => option.premium)!;
const freeWallpaper = WALLPAPER_OPTIONS.find((option) => !option.premium)!;

const renderModal = (onSelect = vi.fn()) => {
  render(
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
  motionPreference.reduced = true;
});

describe('WallpaperSettingsModal premium gating', () => {
  it('closes from the accessible close control', () => {
    const onClose = vi.fn();
    render(
      <WallpaperSettingsModal
        isOpen
        currentWallpaper="neon-nebula"
        onSelect={vi.fn()}
        onCycle={vi.fn()}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByTestId('wallpaper-modal-close'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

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

  it('removes modal, selection and press animations when reduced motion is preferred', () => {
    renderModal();
    const backdrop = screen.getByTestId('wallpaper-settings-overlay');
    const selected = screen.getByTestId(`wallpaper-${freeWallpaper.id}`);
    const indicator = screen.getByTestId('wallpaper-selected-indicator');
    const cycleButton = screen.getByRole('button', { name: 'wallpaper.cycle' });

    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(selected.className).not.toContain('transition-all');
    expect(selected.className).not.toContain('active:scale');
    expect(indicator.className).not.toContain('animate-in');
    expect(cycleButton.className).not.toContain('active:scale');
    expect(cycleButton.className).not.toContain('transition');
  });

  it('retains the standard micro-interactions when motion is allowed', () => {
    motionPreference.reduced = false;
    renderModal();
    const selected = screen.getByTestId(`wallpaper-${freeWallpaper.id}`);
    const indicator = screen.getByTestId('wallpaper-selected-indicator');
    const cycleButton = screen.getByRole('button', { name: 'wallpaper.cycle' });

    expect(selected.className).toContain('transition-all');
    expect(selected.className).toContain('active:scale-[0.98]');
    expect(indicator.className).toContain('animate-in zoom-in-75');
    expect(cycleButton.className).toContain('active:scale-95');
  });
});
