import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ACCENT_COLORS,
  applyAccentColor,
  applyAppTheme,
  APP_THEME_KEY,
  applyFontSize,
  DEFAULT_FONT_SCALE,
  FONT_SCALE_KEY,
  normalizeFontScale,
  readFontScale,
  readSystemFontScale,
  saveFontScale,
  FAB_SIDE_EVENT,
  FAB_SIDE_KEY,
  isFabSide,
  readAppTheme,
  readFabSide,
  saveFabSide,
} from './appearance';

describe('default app theme', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('uses the Velvet Monolith crimson identity on first launch', () => {
    expect(ACCENT_COLORS.default).toBe('#A81B33');
    expect(ACCENT_COLORS.sapphire).toBe('#2C5EA8');
    expect(ACCENT_COLORS.amethyst).toBe('#7A4BB8');
    expect(ACCENT_COLORS.emerald).toBe('#1E825E');
  });

  it('migrates retired blue, teal, pink and bordeaux defaults to the crimson identity', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    for (const retired of ['#76263f', '#326c70', '#c13d62', '#c81e45']) {
      applyAccentColor(retired);
      expect(document.documentElement.dataset.preset).toBe('crimson');
      expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');
      expect(localStorage.getItem('nova_accent_color')).toBe('#A81B33');
    }

    // Existing installs may have the former amber default stored as a custom preset.
    applyAccentColor('#f4a135');
    expect(document.documentElement.dataset.preset).toBe('crimson');
    expect(localStorage.getItem('nova_accent_color')).toBe('#A81B33');

    for (const retiredPink of ['#f472b6']) {
      applyAccentColor(retiredPink);
      expect(document.documentElement.dataset.preset).toBe('crimson');
      expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');
      expect(localStorage.getItem('nova_accent_color')).toBe('#A81B33');
    }

    for (const legacyOrange of ['#ff4e18', '#ff3b00', '#ff521a', '#e64a16', '#d98246']) {
      applyAccentColor(legacyOrange);
      expect(document.documentElement.dataset.preset).toBe('amethyst');
      expect(localStorage.getItem('nova_accent_color')).toBe('#7A4BB8');
    }
    applyAccentColor('#668da0');
    expect(document.documentElement.dataset.preset).toBe('sapphire');
    expect(localStorage.getItem('nova_accent_color')).toBe('#2C5EA8');
    applyAccentColor('#b77a4b');
    expect(document.documentElement.dataset.preset).toBe('amethyst');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-text')).toBe('');

    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-preset');
    document.documentElement.style.removeProperty('--nova-accent-color');
    document.documentElement.style.removeProperty('--nova-accent-text');
  });

  it('migrates saved legacy accents when the app theme is applied', () => {
    localStorage.setItem('nova_accent_color', '#318bb9');
    applyAppTheme('dark');
    expect(localStorage.getItem('nova_accent_color')).toBe('#A81B33');
    expect(document.documentElement.dataset.preset).toBe('crimson');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');

    localStorage.setItem('nova_accent_color', '#ff4e18');
    applyAppTheme('dark');
    expect(localStorage.getItem('nova_accent_color')).toBe('#7A4BB8');
    expect(document.documentElement.dataset.preset).toBe('amethyst');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');
  });

  it('selects canonical CSS presets rather than writing competing inline colors', () => {
    for (const [color, preset] of [
      [ACCENT_COLORS.default, 'crimson'],
      [ACCENT_COLORS.sapphire, 'sapphire'],
      [ACCENT_COLORS.amethyst, 'amethyst'],
      [ACCENT_COLORS.emerald, 'emerald'],
    ] as const) {
      applyAccentColor(color);
      expect(document.documentElement.dataset.preset).toBe(preset);
      expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');
      expect(document.documentElement.style.getPropertyValue('--nova-accent-text')).toBe('');
    }
  });

  it('updates the browser theme colour with the selected app theme', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);

    applyAppTheme('dark');
    expect(meta.content).toBe('#090708');
    applyAppTheme('light');
    expect(meta.content).toBe('#F3EEE8');

    meta.remove();
  });

  it('defaults to dark for a consistent first-launch experience', () => {
    expect(readAppTheme()).toBe('dark');
  });

  it('preserves an explicit saved theme, including system mode', () => {
    localStorage.setItem(APP_THEME_KEY, 'light');
    expect(readAppTheme()).toBe('light');
    localStorage.setItem(APP_THEME_KEY, 'system');
    expect(readAppTheme()).toBe('system');
    localStorage.setItem(APP_THEME_KEY, 'invalid');
    expect(readAppTheme()).toBe('dark');
  });
});

describe('one-handed FAB side preference', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('defaults to the right edge', () => {
    expect(readFabSide()).toBe('right');
    localStorage.setItem(FAB_SIDE_KEY, 'sideways');
    expect(readFabSide()).toBe('right');
  });

  it('persists and reads back a left-handed preference', () => {
    saveFabSide('left');
    expect(localStorage.getItem(FAB_SIDE_KEY)).toBe('left');
    expect(readFabSide()).toBe('left');
  });

  it('announces the change to the same tab (storage events do not fire there)', () => {
    const listener = vi.fn();
    window.addEventListener(FAB_SIDE_EVENT, listener);
    saveFabSide('left');
    window.removeEventListener(FAB_SIDE_EVENT, listener);

    expect(listener).toHaveBeenCalledTimes(1);
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe('left');
  });

  it('only accepts the two known sides', () => {
    expect(isFabSide('left')).toBe(true);
    expect(isFabSide('right')).toBe(true);
    expect(isFabSide('centre')).toBe(false);
    expect(isFabSide(undefined)).toBe(false);
  });
});


describe('adjustable text scale preference', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.style.fontSize = '';
    document.documentElement.style.removeProperty('--nova-font-scale');
    document.documentElement.style.removeProperty('--nova-system-font-scale');
    document.documentElement.style.removeProperty('--nova-effective-font-scale');
  });

  it('defaults to 100%, rounds to 5% steps, and clamps the supported range', () => {
    expect(DEFAULT_FONT_SCALE).toBe(100);
    expect(readFontScale()).toBe(100);
    expect(normalizeFontScale(null)).toBe(100);
    expect(normalizeFontScale(undefined)).toBe(100);
    expect(normalizeFontScale('')).toBe(100);
    expect(normalizeFontScale('   ')).toBe(100);
    saveFontScale(128);
    expect(localStorage.getItem(FONT_SCALE_KEY)).toBe('130');
    expect(readFontScale()).toBe(130);
    expect(normalizeFontScale(40)).toBe(85);
    expect(normalizeFontScale(88)).toBe(90);
    expect(normalizeFontScale(220)).toBe(150);
    expect(normalizeFontScale(Number.NaN)).toBe(100);
  });

  it('defaults the Android system scale to 1 when no valid native value is supplied', () => {
    expect(readSystemFontScale()).toBe(1);
    document.documentElement.style.setProperty('--nova-system-font-scale', 'invalid');
    expect(readSystemFontScale()).toBe(1);
    document.documentElement.style.setProperty('--nova-system-font-scale', '0');
    expect(readSystemFontScale()).toBe(1);
    document.documentElement.style.setProperty('--nova-system-font-scale', '1.25');
    expect(readSystemFontScale()).toBe(1.25);
  });

  it('combines the app scale and Android system font scale without double-applying either', () => {
    document.documentElement.style.setProperty('--nova-system-font-scale', '1.25');
    applyFontSize('medium', 125);
    expect(document.documentElement.style.fontSize).toBe('25px');
    expect(document.documentElement.style.getPropertyValue('--nova-font-scale')).toBe('1.25');
    expect(document.documentElement.style.getPropertyValue('--nova-effective-font-scale')).toBe('1.5625');
  });

  it('applies the text scale on top of the legacy font-size preset', () => {
    applyFontSize('medium', 125);
    expect(document.documentElement.style.fontSize).toBe('20px');
    expect(document.documentElement.style.getPropertyValue('--nova-font-scale')).toBe('1.25');
    expect(document.documentElement.style.getPropertyValue('--nova-effective-font-scale')).toBe('1.25');
  });
});
