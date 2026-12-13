import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';

// Only English (the fallback) is bundled up front. The other locales are lazily
// fetched the first time they are selected, which keeps the initial bundle small.
const localeLoaders: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  ru: () => import('./locales/ru.json'),
  uk: () => import('./locales/uk.json'),
  de: () => import('./locales/de.json'),
  es: () => import('./locales/es.json'),
  tr: () => import('./locales/tr.json'),
  id: () => import('./locales/id.json'),
  vi: () => import('./locales/vi.json'),
  ar: () => import('./locales/ar.json'),
  th: () => import('./locales/th.json'),
  fr: () => import('./locales/fr.json'),
  pt: () => import('./locales/pt.json'),
  it: () => import('./locales/it.json'),
  pl: () => import('./locales/pl.json'),
  nl: () => import('./locales/nl.json'),
  sv: () => import('./locales/sv.json'),
  zh: () => import('./locales/zh.json'),
  ja: () => import('./locales/ja.json'),
  ko: () => import('./locales/ko.json'),
  hi: () => import('./locales/hi.json'),
};

const supportedLanguages = new Set(['en', ...Object.keys(localeLoaders)]);

function getInitialLanguage(): string {
  try {
    const saved = localStorage.getItem('appLanguage')?.split('-')[0].toLowerCase();
    if (saved && supportedLanguages.has(saved)) return saved;
  } catch {
    // Storage can be unavailable in private or restricted WebView contexts.
  }

  const deviceLanguage = typeof navigator !== 'undefined'
    ? navigator.language.split('-')[0].toLowerCase()
    : 'en';
  return supportedLanguages.has(deviceLanguage) ? deviceLanguage : 'en';
}

const savedLanguage = getInitialLanguage();

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
    },
    lng: savedLanguage,
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

export async function loadLanguage(code: string): Promise<void> {
  const language = code.split('-')[0].toLowerCase();
  const loader = localeLoaders[language];
  if (!loader || i18n.hasResourceBundle(language, 'translation')) return;
  const module = await loader();
  i18n.addResourceBundle(language, 'translation', module.default, true, true);
}

export default i18n;
