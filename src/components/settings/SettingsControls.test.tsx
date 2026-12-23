/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));
import { NotificationLevelSelector, PrivacyScopeSelector, SettingsSectionHeader, SettingsToggleRow } from './SettingsControls';

describe('SettingsControls reduced motion', () => {
  it('renders toggles and segmented selectors without transitions when reduced motion is preferred', () => {
    motionPreference.reduced = true;
    render(
      <>
        <SettingsToggleRow label="Read receipts" enabled onToggle={vi.fn()} />
        <PrivacyScopeSelector value="contacts" onChange={vi.fn()} />
        <NotificationLevelSelector value="all" onChange={vi.fn()} />
      </>,
    );

    const toggle = screen.getByRole('switch', { name: 'Read receipts' });
    expect(toggle.className).not.toContain('transition');
    for (const track of Array.from(toggle.querySelectorAll('span'))) {
      expect(track.className).not.toContain('transition');
    }

    const selectors = [screen.getByTestId('privacy-scope-selector'), screen.getByTestId('notification-level-selector')];
    for (const selector of selectors) {
      for (const button of Array.from(selector.querySelectorAll('button'))) {
        expect(button.className).not.toContain('transition');
      }
    }
  });

  it('keeps switch and selector transitions when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <>
        <SettingsToggleRow label="Read receipts" enabled onToggle={vi.fn()} />
        <PrivacyScopeSelector value="contacts" onChange={vi.fn()} />
        <NotificationLevelSelector value="all" onChange={vi.fn()} />
      </>,
    );

    const toggle = screen.getByRole('switch', { name: 'Read receipts' });
    expect(toggle.className).toContain('transition');
    for (const track of Array.from(toggle.querySelectorAll('span'))) {
      expect(track.className).toContain('transition');
    }

    const selectors = [screen.getByTestId('privacy-scope-selector'), screen.getByTestId('notification-level-selector')];
    for (const selector of selectors) {
      for (const button of Array.from(selector.querySelectorAll('button'))) {
        expect(button.className).toContain('transition');
      }
    }
  });
});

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
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledOnce();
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
    fireEvent.click(screen.getByRole('button', { name: 'Mentions Only' }));
    expect(onChange).toHaveBeenCalledWith('mentions');
  });
});
