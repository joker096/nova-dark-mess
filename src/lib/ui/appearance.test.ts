import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ACCENT_COLORS,
  applyAccentColor,
  APP_THEME_KEY,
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

  it('uses graphite / burgundy as the first-launch brand accent', () => {
    expect(ACCENT_COLORS.default).toBe('#76263f');
    expect(ACCENT_COLORS.amethyst).toBe('#b77a4b');
  });

  it('migrates the retired teal default and rose presets to the burgundy palette', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    applyAccentColor('#326c70');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('#76263f');
    applyAccentColor('#c13d62');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('#76263f');
    applyAccentColor('#f472b6');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('#b77a4b');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-text')).toBe('#e0a46b');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.removeProperty('--nova-accent-color');
    document.documentElement.style.removeProperty('--nova-accent-text');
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
