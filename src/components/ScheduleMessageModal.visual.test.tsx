/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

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
    motionPreference.reduced = false;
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
    expect(backdrop.className).toContain('bg-black/85');
    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(backdrop.getAttribute('data-testid')).toBe('schedule-message-overlay');
  });

  it('renders modal card with dark bg, border, rounded corners and shadow', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const card = findByClass(document, 'bg-[var(--nova-surface)]')!;
    expect(card.className).toContain('border-[var(--nova-border-color)]');
    expect(card.className).toContain('rounded-3xl');
    expect(card.className).toContain('shadow-2xl');
    expect(card.getAttribute('data-testid')).toBe('schedule-message-modal');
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
    expect(screen.getByText('chat.scheduleMessageDescription')).toBeTruthy();
    const close = screen.getByRole('button', { name: 'common.close' });
    expect(close.className).toContain('bg-[var(--nova-overlay-weak)]');
    expect(close.className).toContain('hover:bg-[var(--nova-overlay-medium)]');
  });

  it('renders message preview with accent label', () => {
    render(
      <ScheduleMessageModal isOpen messageText="Hello world" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const preview = findByClass(document, 'bg-[var(--nova-surface-high)]')!;
    expect(preview.className).toContain('border-[var(--nova-border-color)]');
    expect(preview.className).toContain('rounded-2xl');
    expect(screen.getByText('chat.messagePreview')).toBeTruthy();
    expect(screen.getByText('"Hello world"')).toBeTruthy();
  });

  it('renders quick presets grid with 2 columns', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const grid = document.querySelector('.grid.grid-cols-2')!;
    expect(grid.className).toContain('gap-2');
    expect(screen.getByText('chat.in5Seconds')).toBeTruthy();
    expect(screen.getByText('chat.in15Minutes')).toBeTruthy();
    expect(screen.getByText('chat.tonightAt21')).toBeTruthy();
    expect(screen.getByText('chat.tomorrowAt9')).toBeTruthy();
  });

  it('marks selected preset with accent border and bg', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const selected = screen.getByRole('button', { name: /chat.in5Seconds/ })!;
    expect(selected.className).toContain('border-[var(--nova-accent-color)]');
    expect(selected.className).toContain('bg-[var(--nova-accent-color)]/15');
    expect(selected.className).toContain('text-[var(--nova-text-primary)]');
    expect(selected.className).toContain('shadow-sm');
    const unselected = screen.getByRole('button', { name: /chat.in15Minutes/ })!;
    expect(unselected.className).toContain('border-[var(--nova-border-color)]');
    expect(unselected.className).toContain('bg-[var(--nova-surface-high)]');
  });

  it('renders demo pill on 5s preset', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const demo = screen.getByText('chat.demo').closest('span')!;
    expect(demo.className).toContain('bg-[var(--nova-accent-color)]');
    expect(demo.className).toContain('text-[var(--fixed-white-100)]');
    expect(demo.className).toContain('rounded-full');
  });

  it('renders custom date/time toggle with calendar icon', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const custom = screen.getByRole('button', { name: /chat.customDateTime/ })!;
    expect(custom.className).toContain('border-[var(--nova-border-color)]');
    expect(custom.className).toContain('bg-[var(--nova-surface-high)]');
    const calendar = custom.querySelector('svg')!;
    expect(calendar).toBeTruthy();
  });

  it('renders custom date and time inputs when custom selected', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const custom = screen.getByRole('button', { name: /chat.customDateTime/ })!;
    fireEvent.click(custom);
    const customPanel = screen.getByTestId('schedule-custom-panel');
    expect(customPanel.className).toContain('rounded-xl');
    expect(customPanel.className).toContain('animate-in');
    expect(document.querySelector('input[type="date"]')).toBeTruthy();
    expect(document.querySelector('input[type="time"]')).toBeTruthy();
  });

  it('defaults custom date and time to the next local hour across midnight', () => {
    const now = new Date(2026, 6, 15, 23, 30, 0, 0);
    const expected = new Date(now);
    expected.setHours(now.getHours() + 1, 0, 0, 0);
    vi.useFakeTimers();
    vi.setSystemTime(now);

    try {
      render(
        <ScheduleMessageModal
          isOpen
          messageText="hi"
          onSchedule={vi.fn()}
          onClose={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /chat.customDateTime/ }));

      const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
      const timeInput = document.querySelector('input[type="time"]') as HTMLInputElement;
      const expectedDate = `${expected.getFullYear()}-${String(expected.getMonth() + 1).padStart(2, '0')}-${String(expected.getDate()).padStart(2, '0')}`;

      expect(dateInput.value).toBe(expectedDate);
      expect(timeInput.value).toBe('00:00');
    } finally {
      vi.useRealTimers();
    }
  });

  it('labels the 21:00 preset as tomorrow when selected after 21:00', () => {
    const now = new Date(2026, 6, 15, 22, 15, 0, 0);
    const onSchedule = vi.fn();
    vi.useFakeTimers();
    vi.setSystemTime(now);

    try {
      render(
        <ScheduleMessageModal
          isOpen
          messageText="hi"
          onSchedule={onSchedule}
          onClose={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: /chat.tonightAt21/ }));
      fireEvent.click(screen.getByRole('button', { name: 'chat.scheduleMessage' }));

      const [scheduledDate, formattedLabel] = onSchedule.mock.calls[0];
      expect(scheduledDate.getDate()).toBe(16);
      expect(scheduledDate.getHours()).toBe(21);
      expect(formattedLabel).toBe('chat.scheduledTomorrowAt');
    } finally {
      vi.useRealTimers();
    }
  });

  it('schedules the selected preset with a localized delivery label', () => {
    const onSchedule = vi.fn();
    const onClose = vi.fn();

    render(
      <ScheduleMessageModal
        isOpen
        messageText="Send this later"
        onSchedule={onSchedule}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'chat.scheduleMessage' }));

    expect(onSchedule).toHaveBeenCalledWith(expect.any(Date), 'chat.scheduledIn5Seconds');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders confirm schedule button with accent gradient and cancel button', () => {
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );
    const confirm = screen.getByRole('button', { name: 'chat.scheduleMessage' })!;
    expect(confirm.className).toContain('bg-[var(--nova-accent-color)]');
    expect(confirm.className).toContain('shadow-[var(--nova-accent-color)]/25');
    expect(confirm.className).toContain('active:scale-95');
    const cancel = screen.getByRole('button', { name: 'common.cancel' })!;
    expect(cancel.className).toContain('bg-[var(--nova-overlay-weak)]');
    expect(cancel.className).toContain('hover:bg-[var(--nova-overlay-medium)]');
  });

  it('removes custom-panel and control transitions when reduced motion is preferred', () => {
    motionPreference.reduced = true;
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );

    const backdrop = screen.getByTestId('schedule-message-overlay');
    const modal = screen.getByTestId('schedule-message-modal');
    const close = screen.getByRole('button', { name: 'common.close' });
    const confirm = screen.getByRole('button', { name: 'chat.scheduleMessage' });
    const cancel = screen.getByRole('button', { name: 'common.cancel' });

    expect(backdrop.className).not.toContain('animate-in');
    expect(modal.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
    expect(confirm.className).not.toContain('transition');
    expect(confirm.className).not.toContain('active:scale-95');
    expect(cancel.className).not.toContain('transition');

    fireEvent.click(screen.getByRole('button', { name: /chat.customDateTime/ }));
    expect(screen.getByTestId('schedule-custom-panel').className).not.toContain('animate-in');
  });

  it('keeps the short feedback transitions when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ScheduleMessageModal isOpen messageText="hi" onSchedule={vi.fn()} onClose={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'chat.scheduleMessage' }).className)
      .toContain('active:scale-95');
    expect(screen.getByRole('button', { name: 'common.close' }).className)
      .toContain('transition');
  });
});
