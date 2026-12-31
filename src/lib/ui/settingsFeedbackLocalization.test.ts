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

const feedbackPaths = [
  'bot.fileReadFailed',
  'bot.invalidManifestFile',
  'bot.installFailed',
  'bot.localBotName',
  'bot.localBotCreateFailed',
  'settings.relayUrlSchemeRequired',
  'settings.cloudBackupUrlSchemeRequired',
  'settings.encryptedBackupUploaded',
  'settings.backupExported',
  'settings.backupExportFailed',
  'settings.cloudBackupUrlRequired',
  'settings.googleDriveConnectFailed',
  'settings.googleDriveDisconnectFailed',
  'settings.googleDriveBackupFailed',
  'settings.googleDriveRefreshFailed',
  'settings.googleDriveRestoreFailed',
  'settings.googleDriveDeleteFailed',
  'settings.cloudBackupDownloaded',
  'settings.backupDownloadFailed',
  'settings.backupFileRequired',
  'settings.backupFileInvalid',
  'settings.backupImported',
  'settings.backupImportFailed',
  'settings.twoFactorSecretMissing',
  'settings.twoFactorActivated',
  'settings.twoFactorInvalidCode',
  'settings.otpSetupHint',
  'settings.otpActivate',
  'settings.otpNoSecret',
  'settings.otpActivated',
  'settings.otpInvalidCode',
  'settings.fontSizeSmall',
  'settings.fontSizeMedium',
  'settings.fontSizeLarge',
  'settings.exampleOperator',
  'settings.exportDone',
  'settings.exportFailed',
  'common.clear',
  'meshMap.subtitle',
  'settings.exporting',
] as const;

function readTranslation(root: TranslationTree, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, root);
}

describe('Settings feedback localization', () => {
  it.each(locales)('%s has every relay, backup, manifest and 2FA feedback message', (_locale, translations) => {
    for (const path of feedbackPaths) {
      const value = readTranslation(translations, path);
      expect(value, path).toEqual(expect.any(String));
      expect((value as string).trim(), path).not.toBe('');
    }
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates feedback instead of reusing English text', (locale, translations) => {
    for (const path of feedbackPaths) {
      expect(readTranslation(translations, path), `${locale}:${path}`).not.toBe(readTranslation(en, path));
    }
  });

  it.each(locales)('%s preserves the cloud-download size placeholder', (_locale, translations) => {
    expect(readTranslation(translations, 'settings.cloudBackupDownloaded')).toContain('{{size}}');
  });

  it.each(locales)('%s preserves the exported-file name placeholder', (_locale, translations) => {
    expect(readTranslation(translations, 'settings.exportDone')).toContain('{{fileName}}');
  });

  it.each(locales)('%s preserves Google Drive error details', (_locale, translations) => {
    for (const path of [
      'settings.googleDriveConnectFailed',
      'settings.googleDriveDisconnectFailed',
      'settings.googleDriveBackupFailed',
      'settings.googleDriveRefreshFailed',
      'settings.googleDriveRestoreFailed',
      'settings.googleDriveDeleteFailed',
    ]) {
      expect(readTranslation(translations, path), path).toContain('{{error}}');
    }
  });
});
