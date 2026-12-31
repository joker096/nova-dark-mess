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
  ['ar', ar], ['de', de], ['en', en], ['es', es], ['fr', fr],
  ['hi', hi], ['id', id], ['it', itLocale], ['ja', ja], ['ko', ko],
  ['nl', nl], ['pl', pl], ['pt', pt], ['ru', ru], ['sv', sv],
  ['th', th], ['tr', tr], ['uk', uk], ['vi', vi], ['zh', zh],
];

const googleDriveBackupPaths = [
  'settings.gdriveConnecting',
  'settings.gdriveConnect',
  'settings.gdriveConnected',
  'settings.gdriveDisconnect',
  'settings.gdrivePassphraseHint',
  'settings.backupNow',
  'settings.refreshBackups',
  'settings.backups',
  'settings.restoreBackup',
  'settings.deleteBackup',
  'settings.noBackupsYet',
  'settings.googleDriveConnected',
  'settings.googleDriveConnectFailed',
  'settings.googleDriveDisconnected',
  'settings.googleDriveDisconnectFailed',
  'settings.googleDriveBackupUploaded',
  'settings.googleDriveBackupFailed',
  'settings.googleDriveBackupListRefreshed',
  'settings.googleDriveRefreshFailed',
  'settings.googleDriveBackupRestored',
  'settings.googleDriveRestoreFailed',
  'settings.googleDriveBackupDeleted',
  'settings.googleDriveDeleteFailed',
  'settings.unknownError',
] as const;

const dynamicDetailPaths = [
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

describe('Google Drive backup localization', () => {
  it.each(locales)('%s has every Google Drive backup label and status', (_locale, translations) => {
    for (const path of googleDriveBackupPaths) {
      const value = readTranslation(translations, path);
      expect(value, path).toEqual(expect.any(String));
      expect((value as string).trim(), path).not.toBe('');
    }
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates Google Drive backup strings instead of reusing English text', (locale, translations) => {
    for (const path of googleDriveBackupPaths) {
      expect(readTranslation(translations, path), `${locale}:${path}`).not.toBe(readTranslation(en, path));
    }
    for (const path of dynamicDetailPaths) {
      expect(readTranslation(translations, path), `${locale}:${path}`).toContain('{{detail}}');
    }
  });

  it('covers all 20 supported locales', () => {
    expect(locales.map(([locale]) => locale)).toHaveLength(20);
    expect(new Set(locales.map(([locale]) => locale)).size).toBe(20);
  });
});
