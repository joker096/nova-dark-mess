import { forwardRef, type HTMLAttributes } from 'react';

interface NovaBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  value: string | number;
  max?: number;
  variant?: 'default' | 'muted' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
}

function formatBadgeValue(value: string | number, max: number): string {
  if (typeof value === 'number') {
    if (value === 0) return '';
    if (value > max) {
      if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
      if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
      return `${max}+`;
    }
    return String(value);
  }
  return String(value);
}

export const NovaBadge = forwardRef<HTMLSpanElement, NovaBadgeProps>(
  ({
    value,
    max = 99,
    variant = 'default',
    size = 'md',
    dot = false,
    className,
    style,
    children,
    ...props
  }, ref) => {
    const displayValue = formatBadgeValue(value, max);

    const variantClasses = {
      default: 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)]',
      muted: 'bg-[var(--nova-text-disabled)] text-[var(--nova-text-primary)]',
      success: 'bg-[var(--nova-success-soft)] text-[var(--nova-success)]',
      warning: 'bg-[var(--nova-warning-soft)] text-[var(--nova-warning)]',
      danger: 'bg-[var(--nova-danger-soft)] text-[var(--nova-danger)]',
    };

    const sizeClasses = {
      sm: 'min-w-[1.125rem] h-5 px-1.5 nova-caption',
      md: 'min-w-[1.25rem] h-5 px-1.5 nova-caption',
      lg: 'min-w-[1.375rem] h-6 px-2 text-xs',
    };

    const dotClasses = {
      sm: 'w-1.5 h-1.5',
      md: 'w-2 h-2',
      lg: 'w-2.5 h-2.5',
    };

    if (dot) {
      return (
        <span
          ref={ref}
          className={`inline-flex items-center justify-center rounded-full ${variantClasses[variant]} ${dotClasses[size]} ${className ?? ''}`}
          style={style}
          {...props}
        >
          {children}
        </span>
      );
    }

    return (
      <span
        ref={ref}
        className={`inline-flex items-center justify-center rounded-full font-bold ${variantClasses[variant]} ${sizeClasses[size]} ${className ?? ''}`}
        style={style}
        {...props}
      >
        {displayValue}
      </span>
    );
  },
);

NovaBadge.displayName = 'NovaBadge';

export type { NovaBadgeProps };
