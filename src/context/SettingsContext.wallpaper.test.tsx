import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GeneralTab } from '../components/settings/tabs/GeneralTab';
import { LanguageProvider } from './LanguageContext';
import { SettingsProvider, useSettings } from './SettingsContext';

// --- Mocks ---------------------------------------------------------------

vi.mock('../hooks/usePremium', () => ({
  usePremium: () => ({
    premium: false,
    loading: false,
    checkout: vi.fn(async () => ({ ok: false })),
    canUse: () => false,
    refresh: vi.fn(),
    freeDaysRemaining: () => 0,
    minSubscriptionCost: 1,
  }),
}));

vi.mock('../components/LanguageSwitcher', () => ({
  LanguageSwitcher: () => <div data-testid="language-switcher" />,
}));

vi.mock('../components/CryptoCheckoutModal', () => ({
  CryptoCheckoutModal: () => null,
}));

// Heavy visual layers are irrelevant to the assertion below.
vi.mock('../components/DoodleBackground', () => ({
  DoodleBackground: () => <div data-testid="doodle-bg" />,
}));

// --- Helpers -------------------------------------------------------------

function renderTab() {
  const utils = render(
    <LanguageProvider>
      <SettingsProvider>
        <GeneralTab />
      </SettingsProvider>
    </LanguageProvider>,
  );
  return utils;
}

// --- Tests ---------------------------------------------------------------

describe('GeneralTab wallpaper selection', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders a clickable wallpaper for every option', () => {
    renderTab();

    // 16 wallpaper tiles -> at least the free ones must be enabled buttons.
    const freeTiles = [
      'Neon Nebula',
      'Emerald Aurora',
      'Crimson Velvet',
      'Midnight Sapphire',
      'Obsidian Minimal',
      'Hex Luxury Mesh',
      'Cyber Grid',
      'Topographic Waves',
      'Bauhaus Matrix',
      'Messenger Doodles',
    ];

    for (const name of freeTiles) {
      const btn = screen.getByRole('radio', { name: new RegExp(name) });
      expect(btn).toBeTruthy();
      expect(btn.hasAttribute('disabled')).toBe(false);
    }
  });

  it('applies the clicked wallpaper to settings state (visible immediately)', async () => {
    const { container } = renderTab();

    const target = screen.getByRole('radio', { name: /Emerald Aurora/ });
    fireEvent.click(target);

    await waitFor(() => {
      // Selection ring is applied synchronously via settings state.
      const selected = container.querySelector('.ring-2');
      expect(selected).toBeTruthy();
    });

    // The clicked tile must now expose aria-checked=true.
    const targetAfter = screen.getByRole('radio', { name: /Emerald Aurora/ });
    expect(targetAfter.getAttribute('aria-checked')).toBe('true');

    // Default tile must be deselected.
    const previous = screen.getByRole('radio', { name: /Neon Nebula/ });
    expect(previous.getAttribute('aria-checked')).toBe('false');
  });

it('keeps premium wallpapers gated for free users', () => {
    renderTab();
    const locked = screen.getByRole('radio', { name: /Amethyst Void/ });
    expect(locked.hasAttribute('disabled')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Regression: SettingsContext used to memoize its value without `state` in the
// dependency array, so every consumer kept a first-render snapshot forever.
// Any setting updated through updateAppSetting appeared to do nothing.
// ---------------------------------------------------------------------------

function StateProbe() {
  const { state, updateAppSetting } = useSettings();
  return (
    <div>
      <span data-testid="app-theme">{state.app.appTheme}</span>
      <span data-testid="font-size">{state.app.fontSize}</span>
      <span data-testid="fab-side">{state.app.fabSide}</span>
      <button onClick={() => updateAppSetting('appTheme', 'light')}>theme</button>
      <button onClick={() => updateAppSetting('fontSize', 'large')}>font</button>
      <button onClick={() => updateAppSetting('fabSide', 'left')}>fab</button>
    </div>
  );
}

describe('SettingsContext state propagation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('propagates updateAppSetting to consumers synchronously', () => {
    render(
      <LanguageProvider>
        <SettingsProvider>
          <StateProbe />
        </SettingsProvider>
      </LanguageProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'theme' }));
    expect(screen.getByTestId('app-theme').textContent).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'font' }));
    expect(screen.getByTestId('font-size').textContent).toBe('large');

    fireEvent.click(screen.getByRole('button', { name: 'fab' }));
    expect(screen.getByTestId('fab-side').textContent).toBe('left');
  });
});
