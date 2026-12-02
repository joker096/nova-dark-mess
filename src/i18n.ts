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
  he: () => import('./locales/he.json'),
  fa: () => import('./locales/fa.json'),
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
  'zh-TW': () => import('./locales/zh-TW.json'),
  bn: () => import('./locales/bn.json'),
  hu: () => import('./locales/hu.json'),
  cs: () => import('./locales/cs.json'),
  sk: () => import('./locales/sk.json'),
  ro: () => import('./locales/ro.json'),
  el: () => import('./locales/el.json'),
  bg: () => import('./locales/bg.json'),
  sl: () => import('./locales/sl.json'),
};

// Initialize from unified store if available, otherwise localStorage fallback
let savedLanguage = 'en';
if (typeof window !== 'undefined') {
  try {
    savedLanguage = localStorage.getItem('appLanguage') || 'en';
  } catch {
    savedLanguage = 'en';
  }
}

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
  const loader = localeLoaders[code];
  if (!loader || i18n.hasResourceBundle(code, 'translation')) return;
  const module = await loader();
  i18n.addResourceBundle(code, 'translation', module.default, true, true);
}

// Sync language changes to localStorage for persistence (also synced via unified store in LanguageProvider)
i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem('appLanguage', lng);
  } catch {
    // Ignore storage errors
  }
});

export default i18n;