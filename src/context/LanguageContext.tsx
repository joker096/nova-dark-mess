import React, { createContext, useContext, useCallback, useEffect, useMemo, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TFunction } from 'i18next';
import { loadLanguage } from '../i18n';
import { useStateStoreWithApi, createLanguageStore, Language } from '@/lib/state';

export interface LanguageItem {
  code: Language;
  name: string;
  nativeName: string;
  flag: string;
}

export type { Language } from '@/lib/state';

const RTL_LANGUAGES: Language[] = ['ar'];

export const SUPPORTED_LANGUAGES: LanguageItem[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇧🇷' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪' },
  { code: 'zh', name: 'Chinese', nativeName: '中文 (简体)', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
];

interface LanguageContextType {
  language: Language;
  changeLanguage: (lang: Language) => void;
  languages: LanguageItem[];
  t: TFunction<'translation', undefined>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const languageStore = createLanguageStore();

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { t, i18n } = useTranslation();
  const [state, storeApi] = useStateStoreWithApi(languageStore, (s) => s);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = state.language;
    root.dir = RTL_LANGUAGES.includes(state.language) ? 'rtl' : 'ltr';
  }, [state.language]);

  const changeLanguage = useCallback((lang: Language) => {
    // Non-English locales are lazy chunks: fetch the bundle before switching so
    // the UI never renders raw translation keys.
    void loadLanguage(lang).then(() => {
      i18n.changeLanguage(lang);
      storeApi.setState({ language: lang });
    });
  }, [i18n, storeApi]);

  const value = useMemo(() => ({
    language: state.language,
    changeLanguage,
    languages: SUPPORTED_LANGUAGES,
    t,
  }), [state.language, changeLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};