import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';

interface NovaButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ghost' | 'accent' | 'accent-ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  badge?: React.ReactNode;
  block?: boolean;
  className?: string;
  children?: React.ReactNode;
  loading?: boolean;
}

const SIZE_CONFIG: Record<string, string> = {
  sm: 'min-h-11 min-w-11 px-3 py-2 text-sm',
  md: 'min-h-11 min-w-11 px-4 py-2.5 text-sm',
  lg: 'min-h-[52px] min-w-[52px] px-5 py-3 text-base',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)]';

const VARIANT_CONFIG: Record<string, string> = {
  ghost:
    'bg-[var(--bg-surface-2)] border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]',
  accent:
    'bg-[linear-gradient(115deg,var(--nova-accent-gradient-from),var(--nova-accent-color)_58%,var(--nova-accent-gradient-to))] text-[var(--text-on-accent)] border border-[var(--nova-accent-color)]/70 shadow-[0_5px_16px_color-mix(in_srgb,var(--nova-accent-color)_22%,transparent),inset_0_1px_0_rgba(255,255,255,0.16)] hover:brightness-110 hover:shadow-lg active:brightness-95',
  'accent-ghost':
    'bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/35 text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/15',
  danger:
    'bg-[var(--danger-soft)] border border-[var(--danger)]/25 text-[var(--danger)] hover:bg-[var(--danger)]/15 hover:border-[var(--danger)]/45',
};

const BASE =
  'relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed';

export const NovaButton = forwardRef<HTMLButtonElement, NovaButtonProps>(
  (
    {
      variant = 'ghost',
      size = 'md',
      badge,
      block = false,
      className,
      children,
      loading = false,
      type = 'button',
      disabled,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    const blockClasses = block
      ? 'w-full min-w-[88px] justify-start rounded-xl px-4 py-2.5 text-left'
      : '';

    return (
      <button
        {...props}
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        className={[BASE, FOCUS, SIZE_CONFIG[size] ?? SIZE_CONFIG.md, blockClasses, VARIANT_CONFIG[variant] ?? VARIANT_CONFIG.ghost, variant === 'accent' ? 'nova-action-cta' : '', className].filter(Boolean).join(' ')}
      >
        {loading && (
          <svg
            className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {loading ? <span className="sr-only">{children}</span> : children}
        {badge !== undefined && badge !== null && badge !== false && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--nova-accent-color)] px-1 text-[9px] font-bold text-[var(--text-on-accent)] shadow-sm"
          >
            {badge}
          </span>
        )}
      </button>
    );
  },
);

NovaButton.displayName = 'NovaButton';

export type { NovaButtonProps };
