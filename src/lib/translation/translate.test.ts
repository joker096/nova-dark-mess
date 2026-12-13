import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LibreTranslateProvider,
  getTranslationProvider,
  resetTranslationProvider,
  setTranslationProvider,
  translateText,
  type TranslationProvider,
} from './translate';

afterEach(() => {
  resetTranslationProvider();
  vi.restoreAllMocks();
});

describe('private-by-default translation', () => {
  it('does not select a public provider automatically', () => {
    expect(() => getTranslationProvider()).toThrow(/disabled by default/i);
  });

  it('does not send message text over the network unless a provider is explicitly configured', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(translateText('private message', 'ru', 'en')).rejects.toThrow(/disabled by default/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects insecure non-local translation endpoints', () => {
    expect(() => new LibreTranslateProvider('http://translate.example.com')).toThrow(/HTTPS/i);
  });

  it('rejects credentials embedded in a translation endpoint URL', () => {
    expect(() => new LibreTranslateProvider('https://user:secret@translate.example.com')).toThrow(/credentials/i);
  });

  it('allows an explicitly configured HTTPS endpoint and local development endpoint', () => {
    expect(() => new LibreTranslateProvider('https://translate.internal.example')).not.toThrow();
    expect(() => new LibreTranslateProvider('http://127.0.0.1:5000')).not.toThrow();
  });

  it('uses only the explicitly selected provider', async () => {
    const provider: TranslationProvider = {
      name: 'test-self-hosted',
      translate: vi.fn().mockResolvedValue({
        translatedText: 'bonjour',
        detectedLanguage: 'en',
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      }),
      getSupportedLanguages: vi.fn().mockResolvedValue(['en', 'fr']),
    };
    setTranslationProvider(provider);
    await expect(translateText('hello', 'fr', 'en')).resolves.toMatchObject({ translatedText: 'bonjour' });
    expect(provider.translate).toHaveBeenCalledWith('hello', 'fr', 'en');
  });
});
