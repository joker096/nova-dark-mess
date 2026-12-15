import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { FontSize } from '../../lib/ui/appearance';

export const SETTINGS_STORAGE_KEY = 'nova_messenger_settings';
export const CLOUD_URL_STORAGE_KEY = 'nova_backup_cloud_url';
export const CHAT_THEME_KEY = 'nova_chat_theme';

export interface Prefs {
  notificationSound: boolean;
  vibration: boolean;
  previewMessages: boolean;
  pushEnabled: boolean;
  autoDownload: boolean;
  fontSize: FontSize;
}

export const DEFAULT_PREFS: Prefs = {
  notificationSound: true,
  vibration: false,
  previewMessages: true,
  pushEnabled: true,
  autoDownload: true,
  fontSize: 'medium',
};

export const THEME_OPTIONS: Array<{ value: 'light' | 'dark' | 'system'; icon: React.ReactNode }> = [
  { value: 'light', icon: <Sun className="w-3 h-3" /> },
  { value: 'dark', icon: <Moon className="w-3 h-3" /> },
  { value: 'system', icon: <Monitor className="w-3 h-3" /> },
];

export const CHAT_COLOR_OPTIONS: Array<{
  value: 'default' | 'sapphire' | 'amethyst' | 'emerald';
  grad: string;
  color: string;
}> = [
  { value: 'default', color: 'var(--chat-theme-default-to)', grad: 'from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)]' },
  { value: 'sapphire', color: 'var(--chat-theme-sapphire-to)', grad: 'from-[var(--chat-theme-sapphire-from)] to-[var(--chat-theme-sapphire-to)]' },
  { value: 'amethyst', color: 'var(--chat-theme-amethyst-to)', grad: 'from-[var(--chat-theme-amethyst-from)] to-[var(--chat-theme-amethyst-to)]' },
  { value: 'emerald', color: 'var(--chat-theme-emerald-to)', grad: 'from-[var(--chat-theme-emerald-from)] to-[var(--chat-theme-emerald-to)]' },
];

export function loadSavedCloudUrl(): string {
  try {
    return localStorage.getItem(CLOUD_URL_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveCloudUrl(url: string): void {
  try {
    if (url) localStorage.setItem(CLOUD_URL_STORAGE_KEY, url);
    else localStorage.removeItem(CLOUD_URL_STORAGE_KEY);
  } catch {
    // Storage may be unavailable in private browsing or restricted contexts.
  }
}

export function loadPrefs(): Prefs {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) return { ...DEFAULT_PREFS, ...JSON.parse(saved) };
  } catch {
    // Ignore malformed or inaccessible local preferences and use safe defaults.
  }
  return DEFAULT_PREFS;
}
