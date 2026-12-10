/**
 * Message Translation Service
 * Translation is opt-in. Message text must never be sent to a public provider
 * implicitly; configure a self-hosted LibreTranslate endpoint explicitly.
 */

export interface TranslationResult {
  translatedText: string;
  detectedLanguage: string;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface TranslationProvider {
  name: string;
  translate(text: string, targetLang: string, sourceLang?: string): Promise<TranslationResult>;
  getSupportedLanguages(): Promise<string[]>;
}

/**
 * LibreTranslate provider for an explicitly configured, self-hosted instance.
 */
export class LibreTranslateProvider implements TranslationProvider {
  name = 'LibreTranslate';
  private baseUrl: string;
  private apiKey?: string;

  constructor(baseUrl: string, apiKey?: string) {
    let parsed: URL;
    try {
      parsed = new URL(baseUrl);
    } catch {
      throw new Error('A valid self-hosted HTTPS translation URL is required.');
    }
    const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
    const isLocalHttp = parsed.protocol === 'http:' && localHosts.has(parsed.hostname);
    if (parsed.protocol !== 'https:' && !isLocalHttp) {
      throw new Error('Translation endpoints must use HTTPS (HTTP is allowed only for localhost).');
    }
    if (parsed.username || parsed.password || parsed.search || parsed.hash) {
      throw new Error('Translation endpoint URLs must not contain credentials, query parameters, or fragments.');
    }
    this.baseUrl = parsed.toString().replace(/\/+$/, '');
    this.apiKey = apiKey;
  }

  async translate(text: string, targetLang: string, sourceLang = 'auto'): Promise<TranslationResult> {
    const params = new URLSearchParams({
      q: text,
      source: sourceLang,
      target: targetLang,
      format: 'text',
    });

    if (this.apiKey) {
      params.append('api_key', this.apiKey);
    }

    const response = await fetch(`${this.baseUrl}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });

    if (!response.ok) {
      throw new Error(`LibreTranslate error: ${response.status}`);
    }

    const data = await response.json();
    return {
      translatedText: data.translatedText,
      detectedLanguage: data.detectedLanguage || sourceLang,
      sourceLanguage: sourceLang,
      targetLanguage: targetLang,
    };
  }

  async getSupportedLanguages(): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/languages`);
    if (!response.ok) throw new Error('Failed to fetch languages');
    const data = await response.json();
    return data.map((lang: any) => lang.code);
  }
}

/** No provider is selected automatically: chat text stays on-device by default. */
let configuredProvider: TranslationProvider | null = null;

export function getTranslationProvider(): TranslationProvider {
  if (!configuredProvider) {
    throw new Error(
      'Translation is disabled by default to keep message content on this device. Configure a trusted self-hosted provider to enable it.',
    );
  }
  return configuredProvider;
}

/** Explicitly opt in to a provider controlled by the app operator or user. */
export function setTranslationProvider(provider: TranslationProvider): void {
  configuredProvider = provider;
}

/** Reset translation to its privacy-preserving, disabled-by-default state. */
export function resetTranslationProvider(): void {
  configuredProvider = null;
}

export async function translateText(
  text: string,
  targetLang: string,
  sourceLang?: string
): Promise<TranslationResult> {
  const provider = getTranslationProvider();
  return provider.translate(text, targetLang, sourceLang);
}

/**
 * Detect language of text
 */
export async function detectLanguage(text: string): Promise<string> {
  const provider = getTranslationProvider();
  const result = await provider.translate(text, 'en', 'auto');
  return result.detectedLanguage;
}

/**
 * Get user's preferred language from browser/app settings
 */
export function getUserPreferredLanguage(): string {
  // Check localStorage for user preference
  try {
    const saved = localStorage.getItem('nova_preferred_language');
    if (saved) return saved;
  } catch {
    void 0;
  }

  // Fallback to browser language
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.split('-')[0];
    // Return supported language or default to English
    const supported = ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ar', 'hi', 'tr', 'pl'];
    if (supported.includes(lang)) return lang;
  }

  return 'en';
}

/**
 * Set user's preferred language
 */
export function setUserPreferredLanguage(lang: string): void {
  try {
    localStorage.setItem('nova_preferred_language', lang);
  } catch {
    void 0;
  }
}

/**
 * Language display names
 */
export const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  ru: 'Русский',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  zh: '中文',
  ja: '日本語',
  ko: '한국어',
  ar: 'العربية',
  hi: 'हिन्दी',
  tr: 'Türkçe',
  pl: 'Polski',
  nl: 'Nederlands',
  sv: 'Svenska',
  da: 'Dansk',
  no: 'Norsk',
  fi: 'Suomi',
  cs: 'Čeština',
  hu: 'Magyar',
  ro: 'Română',
  bg: 'Български',
  hr: 'Hrvatski',
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  et: 'Eesti',
  lv: 'Latviešu',
  lt: 'Lietuvių',
  mt: 'Malti',
  ga: 'Gaeilge',
  cy: 'Cymraeg',
  eu: 'Euskara',
  ca: 'Català',
  gl: 'Galego',
  is: 'Íslenska',
  mk: 'Македонски',
  sq: 'Shqip',
  bs: 'Bosanski',
  sr: 'Српски',
};

export function getLanguageName(code: string): string {
  return LANGUAGE_NAMES[code] || code.toUpperCase();
}