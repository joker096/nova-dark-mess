import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './context/LanguageContext';
import { SecurityProvider } from './context/SecurityContext';
import { NovaToastProvider } from './lib/ui';
import { isTauri } from './lib/utils/platform';
import { initAccessibility } from './lib/accessibility/a11y';
import './index.css';
import './styles/vow-design-system.css';
import './theme/velvet-monolith.css';
import './theme/velvet-cascade-guard.css';
import i18n, { loadLanguage } from './i18n';

// Register service worker for offline caching (web only)
if ('serviceWorker' in navigator && !isTauri()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // SW registration failed (e.g., offline), ignore
    });
  });
}

const bootstrap = async () => {
  // The Android Tauri shell applies window insets as native padding, so stop
  // CSS env() from adding the same status/navigation bar space a second time.
  if (
    /Android/i.test(navigator.userAgent) &&
    '__TAURI_INTERNALS__' in window
  ) {
    document.documentElement.classList.add('native-safe-insets');
  }

  // The active locale may still be a lazy chunk; kick off loading in parallel
  // with the first paint so the shell renders immediately. Non-English locales
  // load in the background; English is bundled up front and is a no-op here.
  // A locale load failure is non-fatal: the UI falls back to English.
  const initialLanguage = i18n.language.split('-')[0].toLowerCase();
  void loadLanguage(initialLanguage)
    .then(() => {
      // i18next may have selected the saved language before its lazy bundle
      // arrived. Re-apply it now so React subscribers render translated copy.
      if (initialLanguage !== 'en') return i18n.changeLanguage(initialLanguage);
    })
    .catch((error) => {
      console.warn('[i18n] Saved language could not be loaded; using English fallback.', error);
    });

  // Defer optional integrations until after first paint. Dynamic imports keep
  // notification/background code out of the initial Android startup bundle.
  window.setTimeout(() => {
    void import('./lib/notifications/push')
      .then(({ isPushSupported, registerForPush }) => {
        if (isPushSupported()) return registerForPush();
      })
      .catch((err) => console.warn('[Push] Deferred initialization failed:', err));
  }, 2000);

  const supportsBackgroundFetch =
    isTauri() ||
    'BackgroundFetchManager' in window ||
    ('serviceWorker' in navigator && 'periodicSync' in navigator.serviceWorker);

  if (supportsBackgroundFetch) {
    window.setTimeout(() => {
      void import('./lib/background/backgroundFetch')
        .then(({ registerBackgroundFetch }) => registerBackgroundFetch())
        .catch((err) => console.warn('[BackgroundFetch] Deferred initialization failed:', err));
    }, 3000);
  }

  // Initialize accessibility (reduced motion, skip link, focus styles)
  initAccessibility();

  createRoot(document.getElementById('root')!).render(
    <LanguageProvider>
      <SecurityProvider>
        <NovaToastProvider>
          <App />
        </NovaToastProvider>
      </SecurityProvider>
    </LanguageProvider>
  );
};

void bootstrap();
