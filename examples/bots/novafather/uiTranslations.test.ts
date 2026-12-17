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
  it('interpolates installation values', () => {
    expect(getNovaFatherUiText('installSuccess', 'ru', { name: 'Demo', username: 'demo_bot', module: '/examples/bots/echo/index.ts' })).toContain('Demo (@demo_bot)');
    expect(getNovaFatherUiText('installError', 'ru', { message: 'Manifest invalid' })).toContain('Manifest invalid');
  });
});
