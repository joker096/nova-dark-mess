/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotificationLevelSelector, PrivacyScopeSelector, SettingsToggleRow } from './SettingsControls';
import { LanguageProvider } from '../../context/LanguageContext';
import i18n, { loadLanguage } from '../../i18n';

describe('SettingsControls', () => {
  it('exposes a labelled switch and forwards toggle actions', () => {
    const onToggle = vi.fn();
    render(<SettingsToggleRow label="Read receipts" enabled onToggle={onToggle} />);
    const toggle = screen.getByRole('switch', { name: 'Read receipts' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('forwards privacy scope changes', () => {
    const onChange = vi.fn();
    render(<LanguageProvider><PrivacyScopeSelector value="contacts" onChange={onChange} /></LanguageProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Nobody' }));
    expect(onChange).toHaveBeenCalledWith('nobody');
  });

  it('forwards notification level changes', () => {
    const onChange = vi.fn();
    render(<LanguageProvider><NotificationLevelSelector value="all" onChange={onChange} /></LanguageProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Mentions Only' }));
    expect(onChange).toHaveBeenCalledWith('mentions');
  });
  it('renders privacy and notification labels in the selected language', async () => {
    await loadLanguage('ru');
    await i18n.changeLanguage('ru');

    render(
      <LanguageProvider>
        <>
          <PrivacyScopeSelector value="contacts" onChange={vi.fn()} />
          <NotificationLevelSelector value="all" onChange={vi.fn()} />
        </>
      </LanguageProvider>,
    );

    expect(screen.getByRole('button', { name: 'Никто' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Только упоминания' })).toBeInTheDocument();

    await i18n.changeLanguage('en');
  });

});
