import React, { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';

interface NovaNavButtonProps extends HTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  icon?: React.ReactNode;
  label?: string;
}

const BASE =
  'flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 cursor-pointer active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)]';

const ACTIVE_STYLE =
  'bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] font-semibold';

const INACTIVE_STYLE =
  'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]';

export const NovaNavButton = forwardRef<HTMLButtonElement, NovaNavButtonProps>(
  ({ active = false, icon, label, className, children, ...props }, ref) => (
    <button
      {...props}
      ref={ref}
      type="button"
      aria-pressed={active}
      aria-label={props['aria-label'] ?? (!children ? label : undefined)}
      className={`${BASE} ${active ? ACTIVE_STYLE : INACTIVE_STYLE} ${className ?? ''}`.trim()}
    >
      {icon && (
        <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center">
          {icon}
        </span>
      )}
      {children ?? (label && <span className="max-w-full truncate text-[11px] font-medium leading-4">{label}</span>)}
    </button>
  ),
);

NovaNavButton.displayName = 'NovaNavButton';

export type { NovaNavButtonProps };
