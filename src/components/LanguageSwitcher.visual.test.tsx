/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageSwitcher } from './LanguageSwitcher';

const mocks = vi.hoisted(() => ({ changeLanguage: vi.fn() }));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: mocks.changeLanguage,
    languages: [
      { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
      { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
      { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦' },
    ],
  }),
}));

function findByClass(root: Element | Document, substring: string): HTMLElement | null {
  const nodes = root.querySelectorAll('*');
  for (const node of nodes) {
    if (node.className && typeof node.className === 'string' && node.className.includes(substring)) {
      return node as HTMLElement;
    }
  }
  return null;
}

describe('LanguageSwitcher visual snapshot', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders trigger button with flag, label and chevron', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('settings.language');
    expect(btn).toHaveAttribute('data-testid', 'language-switcher-trigger');
    expect(btn).toHaveAttribute('aria-controls', 'language-switcher-menu');
    expect(btn.className).toContain('focus-visible:ring-2');
    expect(btn.className).toContain('motion-reduce:transition-none');
    expect(btn.className).toContain('min-h-11');
    expect(btn.className).toContain('rounded-lg');
    expect(btn.className).toContain('border');
    expect(btn.className).toContain('transition-colors');
    expect(btn.className).toContain('bg-[var(--nova-field-bg)]');
    expect(btn.className).toContain('text-[var(--nova-text-primary)]');
    expect(screen.getByText('🇬🇧')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    const chevron = btn.querySelector('svg')!;
    expect(chevron).toBeTruthy();
  });

  it('applies compact variant classes', () => {
    render(<LanguageSwitcher compact />);
    const btn = screen.getByTitle('settings.language');
    expect(btn.className).toContain('px-2.5 py-1.5 text-xs');
    expect(btn.className).not.toContain('px-3.5 py-2 text-sm');
    expect(screen.getByText('EN')).toBeInTheDocument();
  });

  it('renders dropdown open with header and language list', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('settings.language');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[var(--nova-surface)]')!;
    expect(dropdown).toHaveAttribute('data-testid', 'language-switcher-menu');
    expect(dropdown).toHaveAttribute('role', 'group');
    expect(screen.getByRole('group', { name: 'settings.language' })).toBe(dropdown);
    expect(dropdown).toHaveAttribute('id', 'language-switcher-menu');
    expect(dropdown.className).toContain('motion-reduce:animate-none');
    const options = Array.from(dropdown.querySelectorAll('button[data-testid^="language-option-"]'));
    expect(options.map((option) => option.getAttribute('data-testid'))).toEqual([
      'language-option-en',
      'language-option-ru',
      'language-option-uk',
    ]);
    options.forEach((option) => {
      expect(option.className).toContain('min-h-11');
      expect(option).toHaveAttribute('aria-pressed');
      expect(option.className).toContain('focus-visible:ring-2');
      expect(option.className).toContain('motion-reduce:transition-none');
    });
    expect(dropdown.className).toContain('shadow-xl');
    expect(dropdown.className).toContain('border-[var(--nova-border)]');
    expect(dropdown.className).toContain('animate-in');
    expect(dropdown.textContent).toContain('Language / Мова');
    expect(dropdown.textContent).toContain('English');
    expect(dropdown.textContent).toContain('Русский');
    expect(dropdown.textContent).toContain('Українська');
  });

  it('renders each language option with flag and native name', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('settings.language');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[var(--nova-surface)]')!;
    expect(dropdown.textContent).toContain('🇬🇧');
    expect(dropdown.textContent).toContain('🇷🇺');
    expect(dropdown.textContent).toContain('🇺🇦');
    expect(dropdown.textContent).toContain('English');
    expect(dropdown.textContent).toContain('Русский');
    expect(dropdown.textContent).toContain('Українська');
  });

  it('moves focus into the open list and restores it after Escape', () => {
    render(<LanguageSwitcher />);
    const trigger = screen.getByTestId('language-switcher-trigger');

    fireEvent.click(trigger);
    const selectedOption = screen.getByTestId('language-option-en');
    expect(selectedOption).toHaveFocus();

    fireEvent.keyDown(selectedOption, { key: 'Escape' });
    expect(screen.queryByTestId('language-switcher-menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('changes language and restores focus after selecting an option', () => {
    render(<LanguageSwitcher />);
    const trigger = screen.getByTestId('language-switcher-trigger');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', 'language-switcher-menu');
    fireEvent.click(screen.getByTestId('language-option-ru'));

    expect(mocks.changeLanguage).toHaveBeenCalledWith('ru');
    expect(screen.queryByTestId('language-switcher-menu')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('marks active language with accent color and check', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('settings.language');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[var(--nova-surface)]')!;
    const activeBtn = Array.from(dropdown.querySelectorAll('button')).find(
      (b) => b.className.includes('bg-[var(--nova-accent-soft)]'),
    )!;
    expect(activeBtn.className).toContain('text-[var(--nova-accent-bright)]');
    expect(activeBtn.className).toContain('font-semibold');
    expect(activeBtn.textContent).toContain('English');
    const check = activeBtn.querySelector('svg')!;
    expect(check.getAttribute('class')).toContain('text-[var(--nova-accent-bright)]');
  });
});
