import React from 'react';

interface MessageTextHighlightProps {
  text?: string;
  query?: string;
  isActiveMessageMatch?: boolean;
}

/** Renders the first matching search term with the active-message emphasis. */
export const MessageTextHighlight: React.FC<MessageTextHighlightProps> = ({
  text,
  query,
  isActiveMessageMatch,
}) => {
  if (!text) return null;
  if (!query || !query.trim()) return <>{text}</>;

  const normalizedQuery = query.trim().toLowerCase();
  const index = text.toLowerCase().indexOf(normalizedQuery);
  if (index === -1) return <>{text}</>;

  const before = text.substring(0, index);
  const match = text.substring(index, index + normalizedQuery.length);
  const after = text.substring(index + normalizedQuery.length);

  return (
    <>
      {before}
      <mark
        className={
          isActiveMessageMatch
            ? 'bg-gradient-to-r from-[var(--nova-accent-gradient-from)] to-[var(--nova-accent-gradient-to)] text-[var(--nova-on-accent)] font-bold rounded px-1.5 py-0.5 shadow-[0_0_14px_color-mix(in_srgb,var(--nova-accent-color,#881337)_55%,transparent)] ring-1 ring-[var(--nova-text-primary)] scale-105 inline-block transition-transform duration-200'
            : 'bg-[var(--nova-accent-color,#881337)]/35 text-[var(--nova-text-primary)] font-semibold rounded px-1 py-0.5 border border-[var(--nova-accent-color,#881337)]/40'
        }
      >
        {match}
      </mark>
      <MessageTextHighlight text={after} query={query} isActiveMessageMatch={isActiveMessageMatch} />
    </>
  );
};
