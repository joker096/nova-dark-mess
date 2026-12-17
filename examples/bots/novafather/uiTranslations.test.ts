import { describe, expect, it } from 'vitest';
import { getNovaFatherOperationErrorText, getNovaFatherUiLanguages, getNovaFatherUiText, getNovaFatherUiTranslationCount, NOVAFATHER_UI_KEYS } from './uiTranslations';

describe('NovaFather UI translations', () => {
  it('provides every UI string in all 20 supported languages', () => {
    expect(getNovaFatherUiLanguages()).toHaveLength(20);
    for (const language of getNovaFatherUiLanguages()) {
      expect(getNovaFatherUiTranslationCount(language)).toBe(NOVAFATHER_UI_KEYS.length);
      for (const key of NOVAFATHER_UI_KEYS) {
        expect(getNovaFatherUiText(key, language)).not.toBe('');
        expect(getNovaFatherUiText(key, language)).not.toBe(key);
      }
    }
  });

  it('interpolates every dynamic placeholder in all supported languages', () => {
    const values = {
      action: 'publish',
      name: 'Demo',
      username: 'demo_bot',
      module: 'example.ts',
      message: 'Test error',
      botName: 'Demo',
      fingerprint: 'abc123',
      gatewayUrl: 'https://example.test',
      count: '3',
      description: 'Demo description',
    };

    for (const language of getNovaFatherUiLanguages()) {
      for (const key of NOVAFATHER_UI_KEYS) {
        expect(
          getNovaFatherUiText(key, language, values),
          `unresolved placeholder in ${key} (${language})`,
        ).not.toMatch(/{{[^{}]+}}/);
      }

      expect(getNovaFatherUiText('deleteConfirm', language, values)).toContain('Demo');
      expect(getNovaFatherUiText('gatewaySet', language, values)).toContain('https://example.test');
      expect(getNovaFatherUiText('commandsUpdated', language, values)).toContain('3');
    }
  });

  it('provides built-in bot names and descriptions in every locale', () => {
    for (const language of getNovaFatherUiLanguages()) {
      for (const key of [
        'botNovaFatherName', 'botNovaFatherDescription',
        'botEchoName', 'botEchoDescription',
        'botMovieCatalogName', 'botMovieCatalogDescription',
      ] as const) {
        expect(getNovaFatherUiText(key, language)).not.toBe('');
      }
    }
  });

  it('maps internal validator errors to localized user messages in every language', () => {
    for (const language of getNovaFatherUiLanguages()) {
      expect(getNovaFatherOperationErrorText('Username must be valid', language))
        .toBe(getNovaFatherUiText('usernameInvalid', language));
      expect(getNovaFatherOperationErrorText('A bot needs an entry module', language))
        .toBe(getNovaFatherUiText('entryPointRequired', language));
      expect(getNovaFatherOperationErrorText('Bot not installed: demo', language))
        .toBe(getNovaFatherUiText('notFound', language));
      expect(getNovaFatherOperationErrorText('Gateway URL must be valid', language))
        .toBe(getNovaFatherUiText('operationFailed', language));
    }
  });

  it('falls back to the base language for regional locale tags', () => {
    expect(getNovaFatherUiText('deleteConfirm', 'ru-RU', { botName: 'Demo' })).toContain('Demo');
  });
  it('preserves every English dynamic placeholder in all translated templates', () => {
    const values = {
      action: '__ACTION__',
      name: '__NAME__',
      username: '__USERNAME__',
      module: '__MODULE__',
      message: '__MESSAGE__',
      botName: '__BOT_NAME__',
      fingerprint: '__FINGERPRINT__',
      gatewayUrl: '__GATEWAY_URL__',
      count: '__COUNT__',
      description: '__DESCRIPTION__',
    };
    const markers = Object.values(values);

    for (const language of getNovaFatherUiLanguages()) {
      for (const key of NOVAFATHER_UI_KEYS) {
        const english = getNovaFatherUiText(key, 'en', values);
        const translated = getNovaFatherUiText(key, language, values);
        for (const marker of markers) {
          if (english.includes(marker)) {
            expect(translated, `${language}.${key} must preserve ${marker}`).toContain(marker);
          }
        }
      }
    }
  });

  it('keeps the invalid-JSON message separate from the generic operation error in every locale', () => {
    for (const language of getNovaFatherUiLanguages()) {
      expect(getNovaFatherUiText('commandsJsonInvalid', language))
        .not.toBe(getNovaFatherUiText('operationFailed', language));
    }
  });

});
