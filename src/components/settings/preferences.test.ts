/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it } from 'vitest';
import {
  CHAT_COLOR_OPTIONS,
  CHAT_THEME_KEY,
  DEFAULT_PREFS,
  loadPrefs,
  loadSavedCloudUrl,
  saveCloudUrl,
  SETTINGS_STORAGE_KEY,
} from './preferences';

afterEach(() => {
  localStorage.clear();
});

describe('settings preferences', () => {
  it('uses defaults when no saved preferences exist', () => {
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
  });

  it('merges saved preference values with defaults', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ vibration: true }));
    expect(loadPrefs()).toEqual({ ...DEFAULT_PREFS, vibration: true });
  });

  it('falls back to defaults for malformed saved data', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, '{invalid');
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
  });

  it('persists and clears the cloud backup URL', () => {
    saveCloudUrl('https://backup.example.test');
    expect(loadSavedCloudUrl()).toBe('https://backup.example.test');
    saveCloudUrl('');
    expect(loadSavedCloudUrl()).toBe('');
  });

  it('uses the actual chat theme gradient and accent tokens for each color swatch', () => {
    expect(CHAT_COLOR_OPTIONS).toEqual([
      {
        value: 'default',
        color: 'var(--chat-theme-default-to)',
        grad: 'from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)]',
      },
      {
        value: 'sapphire',
        color: 'var(--chat-theme-sapphire-to)',
        grad: 'from-[var(--chat-theme-sapphire-from)] to-[var(--chat-theme-sapphire-to)]',
      },
      {
        value: 'amethyst',
        color: 'var(--chat-theme-amethyst-to)',
        grad: 'from-[var(--chat-theme-amethyst-from)] to-[var(--chat-theme-amethyst-to)]',
      },
      {
        value: 'emerald',
        color: 'var(--chat-theme-emerald-to)',
        grad: 'from-[var(--chat-theme-emerald-from)] to-[var(--chat-theme-emerald-to)]',
      },
    ]);
  });

  it('keeps the chat theme storage key stable', () => {
    expect(CHAT_THEME_KEY).toBe('nova_chat_theme');
  });
});
