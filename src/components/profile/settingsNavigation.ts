export const PROFILE_SETTINGS_TARGETS = {
  appLock: 'settings-security',
  visibility: 'settings-privacy-center',
  readReceipts: 'settings-privacy-center',
  blockedUsers: 'settings-blocked-users',
  deviceLinking: 'settings-accounts',
  notifyAll: 'settings-notifications',
  notifyMentions: 'settings-notifications',
  notifyChannels: 'settings-notifications',
  notifyCalls: 'settings-notifications',
  privateNotifications: 'settings-notifications',
  theme: 'settings-appearance',
  accentColor: 'settings-appearance',
  fontScale: 'settings-appearance',
  chatThemes: 'settings-appearance',
  animations: 'settings-appearance',
  storageUsage: 'settings-data-storage',
  autoDownload: 'settings-data-storage',
  clearCache: 'settings-data-storage',
  exportData: 'settings-data-backup',
  deleteAccount: 'settings-danger-zone',
  version: 'settings-about',
  license: 'settings-about',
  privacyPolicy: 'settings-about',
  terms: 'settings-about',
  support: 'settings-about',
} as const;

export type ProfileSettingsAction = keyof typeof PROFILE_SETTINGS_TARGETS;

export function getProfileSettingsTarget(action: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(PROFILE_SETTINGS_TARGETS, action)
    ? PROFILE_SETTINGS_TARGETS[action as ProfileSettingsAction]
    : undefined;
}
