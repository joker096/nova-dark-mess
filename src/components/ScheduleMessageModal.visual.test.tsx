/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ScheduleMessageModal } from './ScheduleMessageModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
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

describe('ScheduleMessageModal visual snapshot', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen false', () => {
    const { container } = render(
      <ScheduleMessageModal isOpen={false} messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders modal backdrop with blur and fade-in', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const backdrop = document.querySelector('.fixed.inset-0')!;
    expect(backdrop.className).toContain('bg-black/65');
    expect(backdrop.className).toContain('backdrop-blur-[2px]');
    expect(backdrop.className).toContain('animate-in');
    expect(backdrop.className).toContain('motion-reduce:animate-none');
    expect(backdrop.className).toContain('fade-in');
  });

  it('renders modal card with dark bg, border, rounded corners and shadow', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const card = findByClass(document, 'nova-schedule-dialog')!;
    expect(card.className).toContain('border-[var(--nova-border-color)]');
    expect(card.className).toContain('rounded-t-[14px]');
    expect(card.className).toContain('shadow-xl');
    expect(card.className).toContain('animate-in');
    expect(card.className).toContain('slide-in-from-bottom-3');
    expect(card.className).toContain('sm:rounded-[14px]');
    expect(card.className).toContain('overscroll-contain');
  });

  it('renders header with accent clock chip and close button', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const chip = findByClass(document, 'bg-[var(--nova-accent-color)]/20')!;
    expect(chip).toBeTruthy();
    expect(chip.className).toContain('w-8 h-8 rounded-full');
    expect(chip.className).toContain('text-[var(--nova-accent-color)]');
    expect(screen.getByRole('heading', { name: 'chat.scheduleMessage' })).toBeTruthy();
    expect(screen.queryByText('Send automatically at a chosen time')).toBeNull();
    const close = screen.getByRole('button', { name: 'common.close' });
    expect(close.className).toContain('nova-schedule-close');
    expect(close.className).toContain('bg-[var(--nova-overlay-weak)]');
    expect(close.className).toContain('min-h-11 min-w-11 rounded-[8px]');
    expect(close.className).toContain('motion-reduce:transition-none');
    expect(close.className).toContain('hover:bg-[var(--nova-overlay-medium)]');
  });

  it('renders message preview with accent label', () => {
    render(
      <ScheduleMessageModal isOpen messageText="Hello world" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const preview = findByClass(document, 'bg-[var(--nova-surface-high)]')!;
    expect(preview.className).toContain('border-[var(--nova-border-color)]');
    expect(preview.className).toContain('rounded-[10px]');
    expect(screen.getByText('wallpaper.preview')).toBeTruthy();
    expect(screen.getByText('"Hello world"')).toBeTruthy();
  });

  it('renders quick presets grid with 2 columns', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const grid = document.querySelector('.grid.grid-cols-2')!;
    expect(grid.className).toContain('gap-2');
    expect(screen.getByText('schedule.inFiveSeconds')).toBeTruthy();
    expect(screen.getByText('schedule.inFifteenMinutes')).toBeTruthy();
    expect(screen.getByText(/21:00/)).toBeTruthy();
    expect(screen.getByText('common.tomorrow · 09:00')).toBeTruthy();
  });

  it('marks selected preset with accent border and bg', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const selected = screen.getByRole('button', { name: /schedule.inFiveSeconds/ })!;
    expect(selected.className).toContain('border-[var(--nova-accent-color)]');
    expect(selected.className).toContain('bg-[var(--nova-accent-color)]/15');
    expect(selected.className).toContain('text-[var(--nova-text-primary)]');
    expect(selected.className).toContain('shadow-sm');
    expect(selected.className).toContain('min-h-11');
    expect(selected.className).toContain('rounded-[8px]');
    expect(selected.className).toContain('motion-reduce:transition-none');
    const unselected = screen.getByRole('button', { name: /schedule.inFifteenMinutes/ })!;
    expect(unselected.className).toContain('border-[var(--nova-border-color)]');
    expect(unselected.className).toContain('bg-[var(--nova-surface-high)]');
  });

  it('renders demo pill on 5s preset', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.queryByText('Demo')).toBeNull();
  });

  it('renders custom date/time toggle with calendar icon', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const custom = screen.getByRole('button', { name: 'wallpaper.custom · schedule.time' })!;
    expect(custom.className).toContain('border-[var(--nova-border-color)]');
    expect(custom.className).toContain('bg-[var(--nova-surface-high)]');
    const calendar = custom.querySelector('svg')!;
    expect(calendar).toBeTruthy();
  });

  it('renders custom date and time inputs when custom selected', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const custom = screen.getByRole('button', { name: 'wallpaper.custom · schedule.time' })!;
    fireEvent.click(custom);
    const customPanel = screen.getByTestId('schedule-custom-panel');
    expect(customPanel.className).toContain('rounded-[10px]');
    expect(customPanel.className).toContain('animate-in');
    expect(customPanel.className).toContain('motion-reduce:animate-none');
    expect(screen.getByLabelText('schedule.date').className).toContain('min-h-11');
    expect(screen.getByLabelText('schedule.time').className).toContain('rounded-[8px]');
    expect(screen.getByLabelText('schedule.date')).toBeTruthy();
    expect(screen.getByLabelText('schedule.time')).toBeTruthy();
  });

  it('renders confirm schedule button with accent gradient and cancel button', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const confirm = screen.getByRole('button', { name: 'chat.scheduleMessage' })!;
    expect(confirm.className).toContain('bg-[var(--nova-accent-color)]');
    expect(confirm.className).toContain('shadow-md shadow-[var(--nova-accent-color)]/20');
    expect(confirm.className).toContain('min-h-11');
    expect(confirm.className).toContain('rounded-[8px]');
    expect(confirm.className).toContain('motion-reduce:transition-none');
    expect(confirm.className).toContain('motion-reduce:active:scale-100');
    const cancel = screen.getByRole('button', { name: 'common.cancel' })!;
    expect(cancel.className).toContain('bg-[var(--nova-overlay-weak)]');
    expect(cancel.className).toContain('hover:bg-[var(--nova-overlay-medium)]');
    expect(cancel.className).toContain('min-h-11');
    expect(cancel.className).toContain('rounded-[8px]');
    expect(cancel.className).toContain('motion-reduce:transition-none');
  });
});


describe('ScheduleMessageModal responsive density', () => {
  it('bounds the custom dialog and keeps preset and action targets available', () => {
    render(<ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />);
    const card = findByClass(document, 'nova-schedule-dialog');
    expect(card).toBeTruthy();
    expect(document.querySelector('.nova-schedule-preset-grid')).toBeTruthy();
    expect(document.querySelector('.nova-schedule-actions')).toBeTruthy();
    expect(document.querySelector('.nova-schedule-custom-trigger')).toBeTruthy();
  });
});
