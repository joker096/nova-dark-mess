import React, { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import {
  IconSettings as SettingsIcon,
  IconBell as BellIcon,
  IconLock as LockIcon,
  IconDatabase as DatabaseIcon,
  IconShieldExclamation as ShieldExclamationIcon,
  IconInfoCircle as InfoIcon,
  IconCloud as CloudIcon,
  IconDownload as DownloadIcon,
  IconContrast as ContrastIcon,
} from '@tabler/icons-react';
import { createTabConfig } from './types';
import type { TabConfig, SettingsTabId } from './types';

const tabRegistry: TabConfig[] = [];

export function registerSettingsTab(config: TabConfig): void {
  const existingIndex = tabRegistry.findIndex((t) => t.id === config.id);
  if (existingIndex >= 0) {
    tabRegistry[existingIndex] = config;
  } else {
    tabRegistry.push(config);
  }
  tabRegistry.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getSettingsTabs(): TabConfig[] {
  return [...tabRegistry];
}

export function getSettingsTab(id: SettingsTabId): TabConfig | undefined {
  return tabRegistry.find((t) => t.id === id);
}

registerSettingsTab(
  createTabConfig({
    id: 'general',
    label: 'General',
    translationKey: 'settings.tabGeneral',
    icon: <SettingsIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/GeneralTab').then((m) => ({ default: m.GeneralTab }))),
    order: 10,
    shortcut: '⌘1',
    testId: 'settings-tab-general',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'notifications',
    label: 'Notifications',
    translationKey: 'settings.tabNotifications',
    icon: <BellIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/NotificationsTab').then((m) => ({ default: m.NotificationsTab }))),
    order: 20,
    shortcut: '⌘2',
    testId: 'settings-tab-notifications',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'privacy',
    label: 'Privacy',
    translationKey: 'settings.tabPrivacy',
    icon: <LockIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/PrivacyTab').then((m) => ({ default: m.PrivacyTab }))),
    order: 30,
    shortcut: '⌘3',
    testId: 'settings-tab-privacy',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'data',
    label: 'Data',
    translationKey: 'settings.tabData',
    icon: <DatabaseIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/DataTab').then((m) => ({ default: m.DataTab }))),
    order: 40,
    shortcut: '⌘4',
    testId: 'settings-tab-data',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'advanced',
    label: 'Advanced',
    translationKey: 'settings.tabAdvanced',
    icon: <ShieldExclamationIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/AdvancedTab').then((m) => ({ default: m.AdvancedTab }))),
    order: 50,
    shortcut: '⌘5',
    testId: 'settings-tab-advanced',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'about',
    label: 'About',
    translationKey: 'settings.tabAbout',
    icon: <InfoIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/AboutTab').then((m) => ({ default: m.AboutTab }))),
    order: 60,
    shortcut: '⌘6',
    testId: 'settings-tab-about',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'cloud',
    label: 'Cloud',
    translationKey: 'settings.tabCloud',
    icon: <CloudIcon className="w-4 h-4" />,
    component: lazy(() => import('./CloudMediaSettings').then((m) => ({ default: m.CloudMediaSettings }))),
    order: 70,
    shortcut: '⌘7',
    testId: 'settings-tab-cloud',
    enabled: () => false, // Premium-only tab, CloudMediaSettings handles gating
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'transcription',
    label: 'Transcription',
    translationKey: 'settings.tabTranscription',
    icon: <DownloadIcon className="w-4 h-4" />,
    component: lazy(() => import('../WhisperModelDownloader').then((m) => ({ default: m.WhisperModelDownloader }))),
    order: 80,
    shortcut: '⌘8',
    testId: 'settings-tab-transcription',
  })
);

registerSettingsTab(
  createTabConfig({
    id: 'accessibility',
    label: 'Accessibility',
    translationKey: 'settings.tabAccessibility',
    icon: <ContrastIcon className="w-4 h-4" />,
    component: lazy(() => import('./tabs/AccessibilityTab').then((m) => ({ default: m.default }))),
    order: 90,
    shortcut: '⌘9',
    testId: 'settings-tab-accessibility',
  })
);

