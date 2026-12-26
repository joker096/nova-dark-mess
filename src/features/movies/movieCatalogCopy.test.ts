import { describe, expect, it } from 'vitest';
import { movieCatalogCopyFor } from './movieCatalogCopy';

const supportedLanguages = [
  'en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th',
  'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi',
];

describe('movie catalog copy', () => {
  it('provides complete interface copy for all 20 app languages', () => {
    for (const language of supportedLanguages) {
      const copy = movieCatalogCopyFor(language);
      for (const value of Object.values(copy)) {
        expect(typeof value === 'function' ? value(3) : value).toBeTruthy();
      }
    }
  });

  it('normalizes regional language tags and falls back to English for unknown locales', () => {
    expect(movieCatalogCopyFor('de-DE').cinema).toBe('Kino');
    expect(movieCatalogCopyFor('ru-RU').retry).toBe('Повторить');
    expect(movieCatalogCopyFor('xx-XX').cinema).toBe(movieCatalogCopyFor('en').cinema);
  });

  it('localizes the TMDB attribution notice in every supported language', () => {
    const englishNotice = movieCatalogCopyFor('en').tmdbDisclaimer;
    for (const language of supportedLanguages.filter((code) => code !== 'en')) {
      const notice = movieCatalogCopyFor(language).tmdbDisclaimer;
      expect(notice).toBeTruthy();
      expect(notice).not.toBe(englishNotice);
      expect(notice).not.toContain('This product uses the TMDB API');
    }
    expect(movieCatalogCopyFor('ru').tmdbDisclaimer).toContain('TMDB');
    expect(movieCatalogCopyFor('de').tmdbDisclaimer).toContain('TMDB');
  });

  it('provides a distinct remove-from-favorites action in every supported language', () => {
    const englishLabel = movieCatalogCopyFor('en').removeFavorite;
    for (const language of supportedLanguages) {
      const copy = movieCatalogCopyFor(language);
      expect(copy.removeFavorite).toBeTruthy();
      if (language !== 'en') expect(copy.removeFavorite).not.toBe(englishLabel);
    }
  });

  it('provides localized confirmation when a movie card is added to a chat composer', () => {
    const englishMessage = movieCatalogCopyFor('en').cardReadyToSend;
    for (const language of supportedLanguages) {
      const message = movieCatalogCopyFor(language).cardReadyToSend;
      expect(message).toBeTruthy();
      if (language !== 'en') expect(message).not.toBe(englishMessage);
    }
  });

  it('provides localized labels for every watch-provider access category', () => {
    for (const language of supportedLanguages) {
      const copy = movieCatalogCopyFor(language);
      expect(copy.subscriptionProviders).toBeTruthy();
      expect(copy.freeProviders).toBeTruthy();
      expect(copy.adSupportedProviders).toBeTruthy();
      expect(copy.rentProviders).toBeTruthy();
      expect(copy.buyProviders).toBeTruthy();
    }
    expect(movieCatalogCopyFor('ru').subscriptionProviders).toBe('По подписке');
    expect(movieCatalogCopyFor('ru').rentProviders).toBe('Аренда');
    expect(movieCatalogCopyFor('en').adSupportedProviders).toBe('With ads');
  });

  it('distinguishes a provider service failure from an empty country listing', () => {
    expect(movieCatalogCopyFor('en').providersUnavailable).toContain('temporarily unavailable');
    expect(movieCatalogCopyFor('ru').providersUnavailable).toContain('Проверьте подключение');
    for (const language of supportedLanguages) {
      expect(movieCatalogCopyFor(language).providersUnavailable).toBeTruthy();
    }
  });

  it('formats localized item counts and page progress', () => {
    expect(movieCatalogCopyFor('ru').filmCount(2)).toBe('2 фильма');
    expect(movieCatalogCopyFor('en').pageStatus(2, 5)).toBe('Page 2 of 5');
    expect(movieCatalogCopyFor('de').hourShort).toBe('Std.');
  });
});
