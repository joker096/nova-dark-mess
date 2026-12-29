/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => ({
      'settings.scopeEveryone': 'Everyone',
      'settings.scopeContacts': 'My Contacts',
      'settings.scopeNobody': 'Nobody',
      'settings.notificationAll': 'All Messages',
      'settings.notificationMentions': 'Mentions Only',
      'settings.notificationNone': 'None',
    })[key] ?? key,
  }),
}));
import { NotificationLevelSelector, PrivacyScopeSelector, SettingsSectionHeader, SettingsToggleRow } from './SettingsControls';

describe('SettingsControls', () => {
  it('wraps long section headings instead of widening the Settings content', () => {
    render(
      <SettingsSectionHeader
        icon={<span aria-hidden="true">i</span>}
        title="Notification settings and social privacy preferences"
      />,
    );

    expect(screen.getByTestId('settings-section-header').className).toContain('min-w-0');
    const title = screen.getByTestId('settings-section-header-title');
    expect(title.className).toContain('min-w-0');
    expect(title.className).toContain('flex-1');
    expect(title.className).toContain('whitespace-normal');
    expect(title.className).toContain('break-words');
  });

  it('exposes a labelled switch and forwards toggle actions', () => {
    const onToggle = vi.fn();
    render(<SettingsToggleRow label="Read receipts" enabled onToggle={onToggle} />);
    const toggle = screen.getByRole('switch', { name: 'Read receipts' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle.className).toContain('min-h-11');
    expect(toggle.className).toContain('focus-visible:outline');
    expect(toggle.className).toContain('rounded-[10px]');
    expect(toggle.className).toContain('motion-reduce:transition-none');
    const switchParts = toggle.querySelectorAll('span');
    expect(switchParts[0].className).toContain('motion-reduce:transition-none');
    expect(switchParts[1].className).toContain('motion-reduce:transition-none');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('uses a two-column mobile layout and centers the final privacy option', () => {
    render(<PrivacyScopeSelector value="contacts" onChange={vi.fn()} />);
    const selector = screen.getByTestId('privacy-scope-selector');
    expect(selector.className).toContain('grid-cols-2');
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons.every((button) => button.className.includes('min-h-11'))).toBe(true);
    expect(buttons.every((button) => button.className.includes('focus-visible:outline'))).toBe(true);
    expect(buttons.every((button) => button.className.includes('rounded-[8px]'))).toBe(true);
    expect(buttons.every((button) => button.className.includes('motion-reduce:transition-none'))).toBe(true);
    expect(buttons[2].className).toContain('col-span-2');
    expect(buttons[2].className).toContain('w-1/2');
    expect(buttons[2]).toHaveAttribute('aria-pressed', 'false');
  });

  it('forwards privacy scope changes', () => {
    const onChange = vi.fn();
    render(<PrivacyScopeSelector value="contacts" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Nobody' }));
    expect(onChange).toHaveBeenCalledWith('nobody');
  });

  it('forwards notification level changes', () => {
    const onChange = vi.fn();
    render(<NotificationLevelSelector value="all" onChange={onChange} />);
    const options = screen.getAllByRole('button');
    expect(options.every((button) => button.className.includes('min-h-11'))).toBe(true);
    expect(options.every((button) => button.className.includes('rounded-[8px]'))).toBe(true);
    expect(options.every((button) => button.className.includes('motion-reduce:transition-none'))).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Mentions Only' }));
    expect(onChange).toHaveBeenCalledWith('mentions');
  });
});
