import { describe, expect, it } from 'vitest';
import { getEchoCallbackLabel, getEchoCopy, type EchoCopyKey } from './translations';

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
});
