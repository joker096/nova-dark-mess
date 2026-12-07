import React, { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';

interface NovaNavButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  icon?: React.ReactNode;
  /** Accessible name and tooltip for the destination. */
  label?: string;
  /** Opt in to a visible text label; navigation is icon-only by default. */
  showLabel?: boolean;
}

const BASE =
  'inline-flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl p-2 cursor-pointer select-none transition-[background-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#ff4e18)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100';

const ACTIVE_STYLE =
  'bg-[var(--nova-accent-color,#ff4e18)]/12 text-[var(--nova-accent-color,#ff4e18)]';

const INACTIVE_STYLE =
  'bg-transparent text-[var(--text-secondary)] hover:bg-white/[0.05] hover:text-[var(--text-primary)]';

export const NovaNavButton = forwardRef<HTMLButtonElement, NovaNavButtonProps>(
  ({ active = false, icon, label, showLabel = false, className, children, title, ...props }, ref) => {
    const accessibleLabel = label ?? title;
    const visibleLabel = children ?? label;

    return (
      <button
        ref={ref}
        type="button"
        aria-label={accessibleLabel}
        aria-pressed={active}
        title={title ?? label}
        className={`${BASE} ${active ? ACTIVE_STYLE : INACTIVE_STYLE} ${className ?? ''}`.trim()}
        {...props}
      >
        {icon && (
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center [&>svg]:h-5 [&>svg]:w-5 [&>svg]:fill-none [&>svg]:stroke-current [&>svg]:stroke-[1.8]"
          >
            {icon}
          </span>
        )}
        {showLabel && visibleLabel ? (
          <span className="max-w-16 truncate text-[10px] font-medium leading-tight">{visibleLabel}</span>
        ) : null}
      </button>
    );
  },
);

NovaNavButton.displayName = 'NovaNavButton';

export type { NovaNavButtonProps };
