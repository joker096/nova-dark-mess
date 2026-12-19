/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { dayKey } from '../../lib/social/store';
import { ChannelDateScrubber } from './ChannelDateScrubber';

const yesterday = new Date(2026, 11, 10);
const today = new Date(2026, 11, 11);
const tomorrow = new Date(2026, 11, 12);

describe('ChannelDateScrubber', () => {
  it('marks the selected day and current day accessibly', () => {
    render(
      <ChannelDateScrubber
        days={[yesterday, today, tomorrow]}
        selectedDay={dayKey(today)}
        today={dayKey(today)}
        language="en-US"
        postCounts={new Map([[dayKey(today), 3]])}
        onSelectDay={vi.fn()}
      />,
    );

    const current = screen.getByRole('gridcell', { name: 'Friday, December 11, 2026' });
    expect(current).toHaveAttribute('aria-selected', 'true');
    expect(current).toHaveAttribute('aria-current', 'date');
    expect(current).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('gridcell', { name: 'Thursday, December 10, 2026' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('gridcell', { name: 'Saturday, December 12, 2026' })).toBeDisabled();
  });

  it('selects a day on click and supports adjacent-day keyboard navigation', () => {
    const onSelectDay = vi.fn();
    render(
      <ChannelDateScrubber
        days={[yesterday, today]}
        selectedDay={dayKey(today)}
        today={dayKey(today)}
        language="en-US"
        postCounts={new Map()}
        onSelectDay={onSelectDay}
      />,
    );

    const current = screen.getByRole('gridcell', { name: 'Friday, December 11, 2026' });
    fireEvent.click(current);
    expect(onSelectDay).toHaveBeenCalledWith(dayKey(today));

    fireEvent.keyDown(current, { key: 'ArrowLeft' });
    const previous = screen.getByRole('gridcell', { name: 'Thursday, December 10, 2026' });
    expect(onSelectDay).toHaveBeenLastCalledWith(dayKey(yesterday));
    expect(document.activeElement).toBe(previous);
  });


  it('does not navigate forward into a future day with the keyboard', () => {
    const onSelectDay = vi.fn();
    render(
      <ChannelDateScrubber
        days={[today, tomorrow]}
        selectedDay={dayKey(today)}
        today={dayKey(today)}
        language="en-US"
        postCounts={new Map()}
        onSelectDay={onSelectDay}
      />,
    );

    fireEvent.keyDown(screen.getByRole('gridcell', { name: 'Friday, December 11, 2026' }), { key: 'ArrowRight' });
    expect(onSelectDay).not.toHaveBeenCalled();
  });

  it('keeps exactly one available day in the tab order when the selected day is outside the rendered range', () => {
    render(
      <ChannelDateScrubber
        days={[yesterday, today, tomorrow]}
        selectedDay={dayKey(new Date(2026, 10, 30))}
        today={dayKey(today)}
        language="en-US"
        postCounts={new Map()}
        onSelectDay={vi.fn()}
      />,
    );

    expect(screen.getByRole('gridcell', { name: 'Thursday, December 10, 2026' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('gridcell', { name: 'Friday, December 11, 2026' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('gridcell', { name: 'Saturday, December 12, 2026' })).toBeDisabled();
  });

  it('forwards its scroll container ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ChannelDateScrubber
        ref={ref}
        days={[today]}
        selectedDay={dayKey(today)}
        today={dayKey(today)}
        language="en-US"
        postCounts={new Map()}
        onSelectDay={vi.fn()}
      />,
    );

    expect(ref.current).toHaveAttribute('role', 'grid');
  });
});
