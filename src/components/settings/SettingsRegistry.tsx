import React, { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import {
  IconSettings as SettingsIcon,
  IconBell as BellIcon,
  IconLock as LockIcon,
  IconDatabase as DatabaseIcon,
  IconShieldExclamation as ShieldExclamationIcon,
  IconInfoCircle as InfoIcon,
} from '@tabler/icons-react';
import type { SettingsTabConfig, SettingsTabId, createTabConfig } from './types';

const tabRegistry: SettingsTabConfig[] = [];

export function registerSettingsTab(config: SettingsTabConfig): void {
  const existingIndex = tabRegistry.findIndex((t) => t.id === config.id);
  if (existingIndex >= 0) {
    tabRegistry[existingIndex] = config;
  } else {
    tabRegistry.push(config);
  }
  tabRegistry.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getSettingsTabs(): SettingsTabConfig[] {
  return [...tabRegistry];
}

export function getSettingsTab(id: SettingsTabId): SettingsTabConfig | undefined {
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
  createTabConfig(
    'general',
    'General',
    <SettingsIcon className="w-4 h-4" />,
    lazy(() => import('./tabs/GeneralTab').then((m) => ({ default: m.GeneralTab }))),
    10,
    undefined,
    '⌘1'
  )
);

registerSettingsTab(
  createTabConfig(
    'notifications',
    'Notifications',
    <BellIcon className="w-4 h-4" />,
    lazy(() => import('./tabs/NotificationsTab').then((m) => ({ default: m.NotificationsTab }))),
    20,
    undefined,
    '⌘2'
  )
);

registerSettingsTab(
  createTabConfig(
    'privacy',
    'Privacy',
    <LockIcon className="w-4 h-4" />,
    lazy(() => import('./tabs/PrivacyTab').then((m) => ({ default: m.PrivacyTab }))),
    30,
    undefined,
    '⌘3'
  )
);

registerSettingsTab(
  createTabConfig(
    'data',
    'Data',
    <DatabaseIcon className="w-4 h-4" />,
    lazy(() => import('./tabs/DataTab').then((m) => ({ default: m.DataTab }))),
    40,
    undefined,
    '⌘4'
  )
);

registerSettingsTab(
  createTabConfig(
    'advanced',
    'Advanced',
    <ShieldExclamationIcon className="w-4 h-4" />,
    lazy(() => import('./tabs/AdvancedTab').then((m) => ({ default: m.AdvancedTab }))),
    50,
    undefined,
    '⌘5'
  )
);

registerSettingsTab(
  createTabConfig(
    'about',
    'About',
    <InfoIcon className="w-4 h-4" />,
    lazy(() => import('./tabs/AboutTab').then((m) => ({ default: m.AboutTab }))),
    60,
    undefined,
    '⌘6'
  )
);