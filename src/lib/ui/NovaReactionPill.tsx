
import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';

export interface NovaReactionPillProps extends HTMLAttributes<HTMLButtonElement> {
  emoji: string;
  count: number;
  selected?: boolean;
  'aria-label'?: string;
  onClick?: () => void;
}

export const NovaReactionPill = forwardRef<HTMLButtonElement, NovaReactionPillProps>(
  ({ emoji, count, selected = false, 'aria-label': ariaLabel, onClick, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        aria-pressed={selected}
        aria-label={ariaLabel ?? `${emoji} reaction, ${count} people reacted`}
        onClick={onClick}
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition ${
          selected
            ? 'bg-[var(--nova-accent-color)] text-white'
            : 'bg-white/5 hover:bg-white/10 text-white/80'
        }`}
        {...props}
      >
        <span>{emoji}</span>
        <span>{count}</span>
      </button>
    );
  },
);

NovaReactionPill.displayName = 'NovaReactionPill';
