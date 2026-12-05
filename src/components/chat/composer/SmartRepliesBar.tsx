import React from 'react';
import type { TFunction } from 'i18next';

interface SmartRepliesBarProps {
  suggestions: string[];
  onSelect: (reply: string) => void;
  t: TFunction<'translation', undefined>;
}

export const SmartRepliesBar: React.FC<SmartRepliesBarProps> = ({
  suggestions,
  onSelect,
  t,
}) => {
  if (suggestions.length === 0) return null;

  return (
    <div
      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar animate-in fade-in slide-in-from-bottom-1 duration-150"
      data-testid="smart-replies"
    >
      {suggestions.map((reply) => (
        <button
          key={reply}
          type="button"
          onClick={() => onSelect(reply)}
          className="shrink-0 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] px-3 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-text-primary)] active:scale-95"
        >
          {reply}
        </button>
      ))}
    </div>
  );
};