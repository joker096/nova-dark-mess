import type { ComponentType, LazyExoticComponent, ReactNode } from 'react';

export type SettingsTabId =
  | 'general'
  | 'notifications'
  | 'privacy'
  | 'data'
  | 'advanced'
  | 'about'
  | 'cloud';

export type TabId = SettingsTabId | 'create' | 'manage' | string;

export interface TabConfig {
  id: TabId;
  label: string;
  translationKey?: string;
  icon: ReactNode;
  component?: ComponentType<any> | LazyExoticComponent<any>;
  order?: number;
  enabled?: () => boolean;
  shortcut?: string;
  testId?: string;
}

export interface TabGroup {
  id: string;
  label: string;
  tabs: TabConfig[];
}

export function createTabConfig(config: TabConfig): TabConfig {
  return config;
}