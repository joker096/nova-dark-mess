import { describe, expect, it } from 'vitest';
import ar from '../../locales/ar.json';
import de from '../../locales/de.json';
import en from '../../locales/en.json';
import es from '../../locales/es.json';
import fr from '../../locales/fr.json';
import hi from '../../locales/hi.json';
import id from '../../locales/id.json';
import itLocale from '../../locales/it.json';
import ja from '../../locales/ja.json';
import ko from '../../locales/ko.json';
import nl from '../../locales/nl.json';
import pl from '../../locales/pl.json';
import pt from '../../locales/pt.json';
import ru from '../../locales/ru.json';
import sv from '../../locales/sv.json';
import th from '../../locales/th.json';
import tr from '../../locales/tr.json';
import uk from '../../locales/uk.json';
import vi from '../../locales/vi.json';
import zh from '../../locales/zh.json';
import { getProfileSettingsTarget } from '../../components/profile/settingsNavigation';

type TranslationTree = Record<string, unknown>;

const locales: Array<[string, TranslationTree]> = [
  ['ar', ar],
  ['de', de],
  ['en', en],
  ['es', es],
  ['fr', fr],
  ['hi', hi],
  ['id', id],
  ['it', itLocale],
  ['ja', ja],
  ['ko', ko],
  ['nl', nl],
  ['pl', pl],
  ['pt', pt],
  ['ru', ru],
  ['sv', sv],
  ['th', th],
  ['tr', tr],
  ['uk', uk],
  ['vi', vi],
  ['zh', zh],
];

const profileSettingsTranslationPaths = [
  'profile.privacy',
  'profile.linkedDevices',
  'profile.deleteAccount',
  'privacy.appLock',
  'privacy.appLockDesc',
  'privacy.profileVisibility',
  'privacy.profileVisibilityDesc',
  'privacy.readReceipts',
  'privacy.readReceiptsDesc',
  'privacy.blockedContactsDesc',
  'foldersObj.notifyAll',
  'foldersObj.notifyMentions',
  'chat.chatTheme',
  'settings.notifications',
  'settings.appearance',
  'settings.dataStorage',
  'settings.about',
  'settings.blockedUsers',
  'settings.notifyChannels',
  'settings.privateNotifications',
  'settings.animations',
  'settings.license',
  'settings.calls',
  'settings.theme',
  'settings.themeDesc',
  'settings.accentColor',
  'settings.accentColorDesc',
  'settings.fontSize',
  'settings.fontScaleDesc',
  'settings.chatThemesDesc',
  'settings.deviceLinkingDesc',
  'settings.notifyAllDesc',
  'settings.notifyMentionsDesc',
  'settings.notifyChannelsDesc',
  'settings.notifyCallsDesc',
  'settings.privateNotificationsDesc',
  'settings.animationsDesc',
  'settings.storageUsage',
  'settings.storageUsageDesc',
  'settings.autoDownload',
  'settings.autoDownloadDesc',
  'settings.clearCache',
  'settings.clearCacheDesc',
  'settings.exportMyData',
  'settings.exportMyDataDesc',
  'settings.deleteAccountDesc',
  'settings.version',
  'settings.licenseDesc',
  'settings.privacyPolicy',
  'settings.privacyPolicyDesc',
  'settings.termsOfService',
  'settings.termsDesc',
  'settings.help',
  'settings.supportDesc',
  'settings.resultsCount',
  'settings.itemsCount',
] as const;

function readTranslation(root: TranslationTree, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, root);
}

describe('Profile settings localization', () => {
  it.each(locales)('%s has every label and description used by Profile Settings', (_locale, translations) => {
    for (const path of profileSettingsTranslationPaths) {
      const value = readTranslation(translations, path);
      expect(value, path).toEqual(expect.any(String));
      expect((value as string).trim(), path).not.toBe('');
    }
  });

  it('routes every Profile Settings action to a real global Settings section', () => {
    const expectedTargets = {
      appLock: 'settings-security',
      visibility: 'settings-privacy',
      readReceipts: 'settings-privacy',
      blockedUsers: 'settings-privacy',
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

    for (const [action, target] of Object.entries(expectedTargets)) {
      expect(getProfileSettingsTarget(action), action).toBe(target);
    }
    expect(getProfileSettingsTarget('deviceLinking')).toBeUndefined();
    expect(getProfileSettingsTarget('unknown-action')).toBeUndefined();
  });

  it('covers all 20 supported locales', () => {
    expect(locales.map(([locale]) => locale)).toHaveLength(20);
    expect(new Set(locales.map(([locale]) => locale)).size).toBe(20);
  });
});
