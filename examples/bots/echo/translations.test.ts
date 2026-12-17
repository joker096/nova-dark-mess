import { describe, expect, it } from 'vitest';
import { getEchoCallbackLabel, getEchoCopy, getEchoCopyLanguages, type EchoCopyKey } from './translations';

const languages = [
  'en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th',
  'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi',
];

const keys: EchoCopyKey[] = ['welcome', 'ping', 'docs', 'help', 'pressed', 'lastPressed'];

describe('Echo bot translations', () => {
  it('provides all UI copy in every supported language', () => {
    for (const language of languages) {
      for (const key of keys) {
        expect(getEchoCopy(key, language, { value: 'Ping' })).not.toBe('');
        expect(getEchoCopy(key, language, { value: 'Ping' })).not.toMatch(/{{[^{}]+}}/);
      }
    }
  });

  it('uses localized visible button labels instead of exposing callback identifiers', () => {
    for (const language of languages) {
      expect(getEchoCallbackLabel('echo:ping', language)).toBe(getEchoCopy('ping', language));
    }
    expect(getEchoCallbackLabel('custom:payload', 'ru')).toBe('custom:payload');
  });

  it('normalizes regional language tags and interpolates callback text', () => {
    expect(getEchoCopy('ping', 'ru-RU')).toBe(getEchoCopy('ping', 'ru'));
    expect(getEchoCopy('pressed', 'ru', { value: 'Ping' })).toContain('Ping');
  });
  it('includes all 20 supported locales and does not silently fall back to English UI copy', () => {
    expect(getEchoCopyLanguages()).toHaveLength(20);
    for (const language of languages) {
      for (const key of keys) {
        expect(getEchoCopy(key, language), `${language}.${key}`).not.toBe('');
      }
      if (language !== 'en') {
        for (const key of ['welcome', 'docs', 'help', 'pressed', 'lastPressed'] as const) {
          expect(getEchoCopy(key, language), `${language}.${key}`)
            .not.toBe(getEchoCopy(key, 'en'));
        }
      }
    }
  });

  it('preserves the same interpolation variables in all locales', () => {
    for (const language of languages) {
      expect(getEchoCopy('pressed', language, { value: '__VALUE__' })).toContain('__VALUE__');
      expect(getEchoCopy('lastPressed', language, { value: '__VALUE__' })).toContain('__VALUE__');
    }
  });

});
