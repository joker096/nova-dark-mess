/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageSwitcher } from './LanguageSwitcher';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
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
    const options = Array.from(dropdown.querySelectorAll('button[data-testid^="language-option-"]'));
    expect(options.map((option) => option.getAttribute('data-testid'))).toEqual([
      'language-option-en',
      'language-option-ru',
      'language-option-uk',
    ]);
    options.forEach((option) => {
      expect(option.className).toContain('min-h-11');
      expect(option).toHaveAttribute('aria-pressed');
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
