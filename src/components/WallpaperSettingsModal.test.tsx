/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WallpaperSettingsModal } from './WallpaperSettingsModal';
import { WALLPAPER_OPTIONS } from '../data/wallpapers';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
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
});

describe('WallpaperSettingsModal premium gating', () => {
  it('keeps premium wallpapers locked without opening checkout', () => {
    const onSelect = renderModal();

    const locked = screen.getByTestId(`wallpaper-${premiumWallpaper.id}`);
    expect(locked.getAttribute('data-premium-locked')).toBe('true');
    expect(locked.getAttribute('aria-disabled')).toBe('true');
    expect(locked.getAttribute('aria-label')).toBe(`${premiumWallpaper.name}, stickers.premium`);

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


describe('WallpaperSettingsModal wallpaper previews', () => {
  it('keeps preview layers mounted when the picker is rendered inside the chat surface', () => {
    const chatSurface = document.createElement('div');
    chatSurface.className = 'nova-chat-surface';

    render(
      <WallpaperSettingsModal
        isOpen
        currentWallpaper="neon-nebula"
        onSelect={vi.fn()}
        onCycle={vi.fn()}
        onClose={vi.fn()}
      />,
      { container: chatSurface },
    );

    expect(chatSurface.querySelector(':scope > [data-wallpaper-root]')).toBeNull();
    expect(chatSurface.querySelector('.nova-wallpaper-preview [data-wallpaper-root]')).not.toBeNull();
    expect(
      chatSurface.querySelector('[data-testid="wallpaper-neon-nebula"] [data-wallpaper-root]'),
    ).not.toBeNull();
  });
});

describe('WallpaperSettingsModal compact responsive geometry', () => {
  it('keeps the grid scrollable and category, close and intensity controls accessible', () => {
    renderModal();
    expect(screen.getByTestId('wallpaper-modal-dialog').className).toContain('nova-wallpaper-dialog');
    expect(screen.getByTestId('wallpaper-modal-dialog').className).toContain('rounded-[14px]');
    const preview = document.querySelector('.nova-wallpaper-preview') as HTMLElement;
    expect(preview.className).toContain('rounded-[14px]');
    expect(preview.querySelector('span')?.className).toContain('backdrop-blur-[2px]');
    const categories = screen.getByTestId('wallpaper-category-tabs');
    expect(categories.className).toContain('rounded-[10px]');
    categories.querySelectorAll('button').forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('rounded-[8px]');
    });
    const wallpaperCard = screen.getByTestId('wallpaper-neon-nebula');
    expect(wallpaperCard.className).toContain('rounded-[10px]');
    expect(wallpaperCard.className).toContain('motion-reduce:transition-none');
    expect(screen.getByTestId('wallpaper-intensity-slider').parentElement?.parentElement?.className).toContain('rounded-[14px]');
    expect(screen.getByTestId('wallpaper-modal-dialog').className).not.toContain('rounded-3xl');
    expect(screen.getByTestId('wallpaper-close-button').className).toContain('min-h-11');
    expect(screen.getByTestId('wallpaper-category-tabs').className).toContain('nova-wallpaper-categories');
    expect(screen.getByTestId('wallpaper-grid').className).toContain('nova-wallpaper-grid');
    expect(screen.getByTestId('wallpaper-intensity-slider').className).toContain('nova-wallpaper-intensity-slider');
    expect(screen.getByTestId('wallpaper-close-button').className).toContain('nova-wallpaper-close');
    expect(screen.getByText('wallpaper.resetToDefault').closest('button')?.className).toContain('nova-wallpaper-reset');
    expect(screen.getAllByText('wallpaper.gradients').length).toBeGreaterThan(0);
    expect(screen.getAllByText('wallpaper.patterns').length).toBeGreaterThan(0);
    expect(screen.queryByText('Popular')).toBeNull();
    expect(screen.queryByText('Deep cosmic violet with coral aura')).toBeNull();
  });
});
