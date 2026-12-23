/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../lib/ui/NovaCalendar', () => ({
  NovaCalendar: ({
    value,
    onChange,
  }: {
    value: Date;
    onChange: (date: Date) => void;
  }) => (
    <button
      type="button"
      data-testid="mock-calendar"
      onClick={() => {
        const next = new Date(value);
        next.setDate(next.getDate() + 1);
        onChange(next);
      }}
    >
      Choose next day
    </button>
  ),
}));

import { SchedulePicker } from './SchedulePicker';

function Harness() {
  const [value, setValue] = useState({
    mode: 'now' as 'now' | 'scheduled',
    date: new Date(2030, 0, 14, 9, 30),
  });

  return <SchedulePicker value={value} onChange={setValue} />;
}

describe('SchedulePicker reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('keeps the scheduled panel static and removes time-selection transitions', () => {
    render(<Harness />);

    const now = screen.getByRole('button', { name: 'schedule.now' });
    const later = screen.getByRole('button', { name: 'schedule.later' });
    expect(now.className).not.toContain('transition');
    expect(later.className).not.toContain('transition');

    fireEvent.click(later);

    const quickTime = screen.getByRole('button', { name: '21:00' });
    const scheduledPanel = screen.getByTestId('mock-calendar').parentElement;
    expect(scheduledPanel?.className).not.toContain('animate-in');
    expect(quickTime.className).not.toContain('transition');
    expect(screen.getByLabelText('schedule.time')).toHaveValue('09:30');
  });

  it('retains the calendar, time and quick-time interactions when motion is reduced', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'schedule.later' }));

    fireEvent.click(screen.getByTestId('mock-calendar'));
    expect(screen.getByLabelText('schedule.time')).toHaveValue('09:30');

    fireEvent.click(screen.getByRole('button', { name: '21:00' }));
    expect(screen.getByLabelText('schedule.time')).toHaveValue('21:00');

    fireEvent.change(screen.getByLabelText('schedule.time'), { target: { value: '14:45' } });
    expect(screen.getByLabelText('schedule.time')).toHaveValue('14:45');

    fireEvent.click(screen.getByRole('button', { name: 'schedule.now' }));
    expect(screen.queryByTestId('mock-calendar')).toBeNull();
  });

  it('keeps the standard entrance and control transitions when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<Harness />);

    const now = screen.getByRole('button', { name: 'schedule.now' });
    const later = screen.getByRole('button', { name: 'schedule.later' });
    expect(now.className).toContain('transition');
    expect(later.className).toContain('transition');

    fireEvent.click(later);

    const scheduledPanel = screen.getByTestId('mock-calendar').parentElement;
    const quickTime = screen.getByRole('button', { name: '21:00' });
    expect(scheduledPanel?.className).toContain('animate-in fade-in duration-150');
    expect(quickTime.className).toContain('transition');
  });
});
