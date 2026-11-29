/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageSwitcher } from './LanguageSwitcher';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => {
      if (key === 'settings.changeLanguage') return 'Change Language';
      if (key === 'settings.language') return 'Language / Мова';
      return key;
    },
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
    const btn = screen.getByTitle('Change Language');
    expect(btn.className).toContain('rounded-xl');
    expect(btn.className).toContain('border');
    expect(btn.className).toContain('transition-all');
    expect(btn.className).toContain('backdrop-blur-sm');
    expect(screen.getByText('🇬🇧')).toBeInTheDocument();
    // Now shows both native name and English name
    const englishTexts = screen.getAllByText('English');
    expect(englishTexts.length).toBeGreaterThanOrEqual(1);
    const chevron = btn.querySelector('svg')!;
    expect(chevron).toBeTruthy();
  });

  it('applies compact variant classes', () => {
    render(<LanguageSwitcher compact />);
    const btn = screen.getByTitle('Change Language');
    expect(btn.className).toContain('px-2.5 py-1.5 text-xs');
    expect(btn.className).not.toContain('px-3.5 py-2 text-sm');
    expect(screen.getByText('EN')).toBeInTheDocument();
  });

  it('renders dropdown open with header and language list', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('Change Language');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[#14151d]/98')!;
    expect(dropdown.className).toContain('shadow-2xl');
    expect(dropdown.className).toContain('backdrop-blur-xl');
    expect(dropdown.className).toContain('animate-in');
    expect(dropdown.textContent).toContain('Language / Мова');
    expect(dropdown.textContent).toContain('English');
    expect(dropdown.textContent).toContain('Русский');
    expect(dropdown.textContent).toContain('Українська');
  });

  it('renders each language option with flag and native name', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('Change Language');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[#14151d]/98')!;
    expect(dropdown.textContent).toContain('🇬🇧');
    expect(dropdown.textContent).toContain('🇷🇺');
    expect(dropdown.textContent).toContain('🇺🇦');
    expect(dropdown.textContent).toContain('English');
    expect(dropdown.textContent).toContain('Русский');
    expect(dropdown.textContent).toContain('Українська');
  });

  it('marks active language with accent color and check', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('Change Language');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[#14151d]/98')!;
    const activeBtn = Array.from(dropdown.querySelectorAll('button')).find(
      (b) => b.className.includes('bg-[var(--nova-accent-color)]/10'),
    )!;
    expect(activeBtn.className).toContain('text-[var(--nova-accent-color)]');
    expect(activeBtn.className).toContain('font-semibold');
    expect(activeBtn.textContent).toContain('English');
    const check = activeBtn.querySelector('svg')!;
    expect(check.getAttribute('class')).toContain('text-[var(--nova-accent-color)]');
  });
});
