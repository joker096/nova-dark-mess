/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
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
    motionPreference.reduced = false;
    vi.clearAllMocks();
  });

  it('renders trigger button with flag, label and chevron', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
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

  it('removes menu, chevron and option transitions when reduced motion is preferred', () => {
    motionPreference.reduced = true;
    render(<LanguageSwitcher />);

    const trigger = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
    const chevron = trigger.querySelector('svg')!;
    expect(trigger.className).not.toContain('transition-colors');
    expect(chevron.getAttribute('class')).not.toContain('transition-transform');

    fireEvent.click(trigger);
    expect(chevron.getAttribute('class')).toContain('rotate-180');
    expect(chevron.getAttribute('class')).not.toContain('transition-transform');
    const dropdown = findByClass(document, 'bg-[var(--nova-surface)]')!;
    const option = dropdown.querySelector('button')!;

    expect(dropdown.className).not.toContain('animate-in');
    expect(option.className).not.toContain('transition-colors');
  });

  it('keeps menu and language-option feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<LanguageSwitcher />);

    const trigger = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
    expect(trigger.className).toContain('transition-colors');
    expect(trigger.querySelector('svg')!.getAttribute('class')).toContain('transition-transform');

    fireEvent.click(trigger);
    const dropdown = findByClass(document, 'bg-[var(--nova-surface)]')!;
    expect(dropdown.className).toContain('animate-in fade-in zoom-in-95');
    expect(dropdown.querySelector('button')!.className).toContain('transition-colors');
  });

  it('applies compact variant classes', () => {
    render(<LanguageSwitcher compact />);
    const btn = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
    expect(btn.className).toContain('px-2.5 py-1.5 text-xs');
    expect(btn.className).not.toContain('px-3.5 py-2 text-sm');
    expect(screen.getByText('EN')).toBeInTheDocument();
  });

  it('renders dropdown open with header and language list', () => {
    render(<LanguageSwitcher />);
    const btn = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
    fireEvent.click(btn);
    const dropdown = findByClass(document, 'bg-[var(--nova-surface)]')!;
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
    const btn = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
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
    const btn = screen.getByTitle('Change Language / Змінити мову / Сменить язык');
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
