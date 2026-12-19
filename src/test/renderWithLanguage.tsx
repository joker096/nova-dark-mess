import { render } from '@testing-library/react';
import { ReactElement } from 'react';
import { LanguageProvider } from '../context/LanguageContext';

/**
 * Renders a component wrapped in LanguageProvider so i18n keys resolve in tests.
 * Re-exported here so visual snapshot tests under src/lib/ui/__visual__ can
   import it from '../../../test/renderWithLanguage'.
 */
export function renderWithLanguage(ui: ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}
