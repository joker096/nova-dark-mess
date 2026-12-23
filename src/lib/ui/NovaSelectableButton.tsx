import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';

interface NovaSelectableButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  label?: string;
  accent?: boolean;
}

const BASE =
  'relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45';

const VARIANT_CONFIG = {
  selectedAccent:
    'border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/12 text-[var(--text-primary)] shadow-sm shadow-[var(--nova-accent-color)]/10',
  selectedNeutral:
    'border-[var(--border-strong)] bg-[var(--bg-surface-2)] text-[var(--text-primary)] shadow-sm',
  unselected:
    'border-[var(--border)] bg-[var(--bg-surface-2)]/45 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]',
};

export const NovaSelectableButton = forwardRef<HTMLButtonElement, NovaSelectableButtonProps>(
  (
    {
      selected = false,
      disabled = false,
      icon,
      label,
      accent = true,
      className,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const variantClasses = selected
      ? accent
        ? VARIANT_CONFIG.selectedAccent
        : VARIANT_CONFIG.selectedNeutral
      : VARIANT_CONFIG.unselected;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        aria-pressed={selected}
        aria-label={props['aria-label'] ?? (!children ? label : undefined)}
        className={`${BASE} ${variantClasses} ${className ?? ''}`.trim()}
        {...props}
      >
        {icon && (
          <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center [&>svg]:h-[18px] [&>svg]:w-[18px]">
            {icon}
          </span>
        )}
        {label && <span className="max-w-full truncate text-[11px] font-medium leading-4">{label}</span>}
        {children}
      </button>
    );
  },
);

NovaSelectableButton.displayName = 'NovaSelectableButton';

export type { NovaSelectableButtonProps };
