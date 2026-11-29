import type { ComponentType, LazyExoticComponent, ReactNode } from 'react';

export type SettingsTabId =
  | 'general'
  | 'notifications'
  | 'privacy'
  | 'data'
  | 'advanced'
  | 'about'
  | 'cloud';

export interface SettingsTabConfig {
  id: SettingsTabId;
  label: string;
  translationKey?: string;
  icon: ReactNode;
  component?: ComponentType<any> | LazyExoticComponent<any>;
  order?: number;
  enabled?: () => boolean;
  shortcut?: string;
  testId?: string;
}

export interface SettingsTabGroup {
  id: string;
  label: string;
  tabs: SettingsTabConfig[];
}

export function createTabConfig(config: SettingsTabConfig): SettingsTabConfig {
  return config;
}