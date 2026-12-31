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

const integrationTranslationPaths = [
  'analytics.crashReportsExported',
  'analytics.crashReportsCleared',
  'analytics.crashReportsCount',
  'analytics.exportCrashReports',
  'analytics.clearCrashReports',
  'bot.openFailed',
  'bot.blocked',
  'bot.disabled',
  'bot.openChat',
  'bot.unblock',
  'bot.availableTitle',
  'bot.builtin',
  'bot.openChatHint',
  'bot.createLocal',
  'bot.installFile',
  'bot.savePermissions',
  'bot.devRegistryTitle',
  'bot.devRegistryDesc',
  'bot.name',
  'bot.username',
  'bot.description',
  'bot.creating',
  'bot.installFileTitle',
  'bot.installFileDesc',
  'bot.chooseFile',
  'bot.continueInstall',
  'bot.title',
  'bot.namePlaceholder',
  'bot.descriptionPlaceholder',
  'sites.title',
  'sites.manageWidgets',
  'sites.manageWidgetsDesc',
  'settings.googleDriveTitle',
  'settings.connectGoogleDrive',
  'settings.connectingGoogleDrive',
  'settings.connected',
  'settings.disconnect',
  'settings.passphraseMinChars',
  'settings.backupNow',
  'settings.refreshBackups',
  'settings.backups',
  'settings.restoreBackupAction',
  'settings.noBackupsYet',
  'settings.googleDriveConnected',
  'settings.googleDriveConnectFailed',
  'settings.googleDriveDisconnected',
  'settings.googleDriveDisconnectFailed',
  'settings.googleDriveBackupUploaded',
  'settings.googleDriveBackupFailed',
  'settings.googleDriveBackupsRefreshed',
  'settings.googleDriveRefreshFailed',
  'settings.googleDriveBackupRestored',
  'settings.googleDriveRestoreFailed',
  'settings.googleDriveBackupDeleted',
  'settings.googleDriveDeleteFailed',
] as const;

const termsThatAreValidIdenticalWords = new Set<string>([
  'bot.name',
  'bot.description',
  'bot.title',
  'sites.title',
]);

const errorMessagePaths = [
  'settings.googleDriveConnectFailed',
  'settings.googleDriveDisconnectFailed',
  'settings.googleDriveBackupFailed',
  'settings.googleDriveRefreshFailed',
  'settings.googleDriveRestoreFailed',
  'settings.googleDriveDeleteFailed',
] as const;

function readTranslation(root: TranslationTree, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, root);
}

describe('Settings integrations localization', () => {
  it.each(locales)('%s has every analytics, bot, site and Google Drive label', (_locale, translations) => {
    for (const path of integrationTranslationPaths) {
      const value = readTranslation(translations, path);
      expect(value, path).toEqual(expect.any(String));
      expect((value as string).trim(), path).not.toBe('');
    }
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates integration copy instead of reusing English text', (locale, translations) => {
    for (const path of integrationTranslationPaths) {
      if (termsThatAreValidIdenticalWords.has(path)) continue;
      expect(readTranslation(translations, path), `${locale}:${path}`).not.toBe(readTranslation(en, path));
    }
  });

  it.each(locales)('%s preserves analytics and backup error placeholders', (_locale, translations) => {
    expect(readTranslation(translations, 'analytics.crashReportsCount')).toContain('{{count}}');
    for (const path of errorMessagePaths) {
      expect(readTranslation(translations, path), path).toContain('{{error}}');
    }
  });
});
