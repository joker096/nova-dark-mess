import { describe, expect, it } from 'vitest';
import { getNovaFatherUiLanguages, getNovaFatherUiText, NOVAFATHER_UI_KEYS } from './uiTranslations';

describe('NovaFather UI translations', () => {
  it('provides every UI string in all 20 supported languages', () => {
    expect(getNovaFatherUiLanguages()).toHaveLength(20);
    for (const language of getNovaFatherUiLanguages()) {
      for (const key of NOVAFATHER_UI_KEYS) {
        expect(getNovaFatherUiText(key, language)).not.toBe('');
        expect(getNovaFatherUiText(key, language)).not.toBe(key);
      }
    }
  });
  it('interpolates dynamic bot management values', () => {
    expect(getNovaFatherUiText('deleteConfirm', 'ru', { botName: 'Demo' })).toContain('Demo');
    expect(getNovaFatherUiText('gatewaySet', 'ru', { gatewayUrl: 'https://example.test' })).toContain('https://example.test');
    expect(getNovaFatherUiText('gatewayPrompt', 'ru', { botName: 'Demo' })).toContain('Demo');
    expect(getNovaFatherUiText('commandsUpdated', 'ru', { count: '3' })).toContain('3');
    expect(getNovaFatherUiText('descriptionError', 'ru', { message: 'invalid' })).toContain('invalid');
  });
});
