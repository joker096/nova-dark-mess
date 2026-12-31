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

const profileUiMustBeLocalizedPaths = [
  'privacy.appLock',
  'privacy.appLockDesc',
  'privacy.profileVisibility',
  'privacy.profileVisibilityDesc',
  'privacy.readReceipts',
  'privacy.readReceiptsDesc',
  'privacy.blockedContactsDesc',
  'foldersObj.notifyAll',
  'foldersObj.notifyMentions',
  'settings.calls',
  'settings.exportMyData',
  'settings.exportMyDataDesc',
  'profile.avatarSaveFailed',
  'profile.avatarChooseImage',
  'profile.avatarProcessing',
  'settings.searchPlaceholder',
  'profile.profileSaved',
  'profile.myQR',
  'profile.enterLinkCode',
  'common.saved',
  'common.audio',
  'common.connect',
  'common.endCall',
  'common.links',
  'common.media',
  'common.offline',
  'common.video',
  'profile.joinExisting',
  'profile.message',
  'profile.myProfile',
  'profile.name',
  'profile.noSharedFiles',
  'profile.noSharedLinks',
  'profile.noSharedVoice',
  'profile.photos',
  'profile.profile',
  'profile.safetyNumberDesc',
  'profile.safetyNumberVerify',
  'profile.shareQRCode',
  'profile.videos',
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

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates Profile UI, media, safety and feedback strings instead of reusing English text', (locale, translations) => {
    for (const path of profileUiMustBeLocalizedPaths) {
      expect(readTranslation(translations, path), `${locale}:${path}`).not.toBe(readTranslation(en, path));
    }
  });

  it('covers all 20 supported locales', () => {
    expect(locales.map(([locale]) => locale)).toHaveLength(20);
    expect(new Set(locales.map(([locale]) => locale)).size).toBe(20);
  });
});
