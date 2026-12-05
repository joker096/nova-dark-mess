import { type ReactNode } from 'react';

/**
 * Highlights matched search terms inside text
 * Returns a ReactNode with matched portions wrapped in <mark> elements
 */
export function highlightMatchedText(
  text?: string,
  query?: string,
  isActiveMessageMatch?: boolean
): ReactNode {
  if (!text) return null;
  if (!query || !query.trim()) return text;

  const q = query.trim().toLowerCase();
  const index = text.toLowerCase().indexOf(q);
  if (index === -1) return text;

  const before = text.substring(0, index);
  const match = text.substring(index, index + q.length);
  const after = text.substring(index + q.length);

  return (
    <>
      {before}
      <mark
        className={
          isActiveMessageMatch
            ? 'bg-gradient-to-r from-[var(--nova-accent-gradient-from)] to-[var(--nova-accent-gradient-to)] text-[var(--nova-on-accent)] font-bold rounded px-1.5 py-0.5 shadow-[0_0_14px_rgba(255,78,24,0.9)] ring-1 ring-[var(--nova-text-primary)] scale-105 inline-block transition-transform duration-200'
            : 'bg-[var(--nova-accent-color,#ff4e18)]/35 text-[var(--nova-text-primary)] font-semibold rounded px-1 py-0.5 border border-[var(--nova-accent-color,#ff4e18)]/40'
        }
      >
        {match}
      </mark>
      {highlightMatchedText(after, query, isActiveMessageMatch)}
    </>
  );
}
