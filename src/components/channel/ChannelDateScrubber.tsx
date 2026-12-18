import React, { forwardRef } from 'react';
import type { Ref } from 'react';
import { dayKey } from '../../lib/social/store';

export interface ChannelDateScrubberProps {
  days: Date[];
  selectedDay: number;
  today: number;
  language: string;
  postCounts: ReadonlyMap<number, number>;
  onSelectDay: (day: number) => void;
}

export const ChannelDateScrubber = forwardRef<HTMLDivElement, ChannelDateScrubberProps>(
  function ChannelDateScrubber(
    { days, selectedDay, today, language, postCounts, onSelectDay },
    ref: Ref<HTMLDivElement>,
  ) {
    const selectedDayExists = days.some((date) => dayKey(date) === selectedDay);
    const firstAvailableIndex = days.findIndex((date) => dayKey(date) <= today);

    return (
      <div
        ref={ref}
        role="grid"
        aria-label={new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(
          days.find((date) => dayKey(date) === selectedDay) ?? days[0] ?? new Date(today),
        )}
        className="w-full flex items-center gap-x-1 px-1 overflow-x-scroll no-scrollbar flex-nowrap pb-2"
        onWheel={(event) => {
          if (event.deltaX === 0 && event.deltaY !== 0) {
            event.preventDefault();
            event.currentTarget.scrollBy({ left: event.deltaY, behavior: 'smooth' });
          }
        }}
      >
        {days.map((date, index) => {
          const key = dayKey(date);
          const isSelected = selectedDay === key;
          const isToday = today === key;
          const count = postCounts.get(key) ?? 0;
          const isFuture = key > today;
          const weekday = new Intl.DateTimeFormat(language, { weekday: 'short' }).format(date);
          const dots = count >= 5 ? 3 : count >= 2 ? 2 : count >= 1 ? 1 : 0;

          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              data-testid="channel-date-day"
              aria-label={new Intl.DateTimeFormat(language, { dateStyle: 'full' }).format(date)}
              aria-current={isToday ? 'date' : undefined}
              aria-selected={isSelected}
              tabIndex={isSelected || (!selectedDayExists && index === firstAvailableIndex) ? 0 : -1}
              aria-disabled={isFuture}
              disabled={isFuture}
              onClick={() => {
                if (!isFuture) onSelectDay(key);
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  event.preventDefault();
                  const cells = Array.from(
                    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                      '[data-testid="channel-date-day"]:not(:disabled)',
                    ) ?? [],
                  );
                  const currentIndex = cells.indexOf(event.currentTarget);
                  const nextIndex = currentIndex + (event.key === 'ArrowLeft' ? -1 : 1);
                  const nextCell = cells[nextIndex];
                  if (nextCell) {
                    nextCell.focus();
                    const adjacent = new Date(date);
                    adjacent.setDate(adjacent.getDate() + (event.key === 'ArrowLeft' ? -1 : 1));
                    onSelectDay(dayKey(adjacent));
                  }
                } else if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (!isFuture) onSelectDay(key);
                }
              }}
              className={`shrink-0 min-h-11 min-w-[52px] group relative z-10 flex flex-col items-center rounded-lg px-2 py-1.5 transition active:scale-95 ${
                isFuture ? 'cursor-not-allowed opacity-35' : 'hover:bg-[var(--nova-overlay-weak)]'
              } ${isSelected ? 'bg-[var(--nova-accent-color)]/20 ring-1 ring-[var(--nova-accent-color)]' : ''} ${isToday && !isSelected ? 'ring-1 ring-inset ring-[var(--nova-accent-color)]/50' : ''}`}
            >
              <span className={`text-[10px] font-semibold uppercase tracking-wide ${
                isSelected ? 'text-[var(--nova-text-secondary)]' : 'text-[var(--nova-text-muted)]'
              }`}>
                {weekday}
              </span>
              <div className={`mt-0.5 rounded-lg border px-2 py-0.5 text-[12px] font-semibold transition ${
                isSelected
                  ? 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm'
                  : 'border-transparent text-[var(--nova-text-muted)] group-hover:text-[var(--nova-text-secondary)]'
              }`}>
                {date.getDate()}
              </div>
              <div className="mt-1 flex items-center gap-0.5">
                {Array.from({ length: dots }).map((_, index) => (
                  <span
                    key={index}
                    className={`h-1 w-1 rounded-full ${
                      isToday ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-strong)]'
                    }`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    );
  },
);

ChannelDateScrubber.displayName = 'ChannelDateScrubber';
