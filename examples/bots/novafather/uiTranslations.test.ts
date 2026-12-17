import { describe, expect, it } from 'vitest';
import { getNovaFatherUiLanguages, getNovaFatherUiText, NOVAFATHER_UI_KEYS } from './uiTranslations';

describe('NovaFather UI translations', () => {
  it('provides every shared menu and help string in all 20 languages', () => {
    expect(getNovaFatherUiLanguages()).toHaveLength(20);
    for (const language of getNovaFatherUiLanguages()) {
      for (const key of NOVAFATHER_UI_KEYS) {
        expect(getNovaFatherUiText(key, language)).not.toBe('');
        expect(getNovaFatherUiText(key, language)).not.toBe(key);
      }
    }
  });
  it('interpolates selected action text', () => {
    expect(getNovaFatherUiText('selectBotToUpdate', 'ru', { action: 'вебхук' }))
      .toBe('Выберите бота, чтобы изменить: вебхук');
  });
});
