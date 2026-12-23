import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, MouseEvent } from 'react';

interface NovaToggleProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  label?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<string, string> = {
  sm: 'w-7 h-4',
  md: 'w-9 h-5',
  lg: 'w-11 h-6',
};

const THUMB_SIZES: Record<string, string> = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

const TRACK_PADDING: Record<string, string> = {
  sm: 'px-0.5',
  md: 'px-0.5',
  lg: 'px-1',
};

export const NovaToggle = forwardRef<HTMLButtonElement, NovaToggleProps>(
  (
    {
      label,
      checked = false,
      onChange,
      onClick,
      disabled = false,
      type = 'button',
      size = 'md',
      className,
      ...props
    },
    ref,
  ) => {
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (!event.defaultPrevented) onChange?.(!checked);
    };

    const trackSize = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;
    const thumbSize = THUMB_SIZES[size] ?? THUMB_SIZES.md;
    const trackPadding = TRACK_PADDING[size] ?? TRACK_PADDING.md;

    return (
      <button
        {...props}
        ref={ref}
        type={type}
        role="switch"
        aria-checked={checked}
        aria-label={label ?? props['aria-label']}
        disabled={disabled}
        onClick={handleClick}
        className={`min-h-11 w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors group cursor-pointer hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none ${className ?? ''}`.trim()}
      >
        {label && (
          <span className="text-[13px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors motion-reduce:transition-none">
            {label}
          </span>
        )}
        <span
          aria-hidden="true"
          className={`relative ${trackSize} shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none flex items-center ${trackPadding} ${
            checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
          }`}
        >
          <span
            className={`${thumbSize} rounded-full bg-[var(--text-on-accent)] shadow-md transition-transform duration-200 motion-reduce:transition-none ${
              checked ? 'translate-x-full' : 'translate-x-0'
            }`}
          />
        </span>
      </button>
    );
  },
);

NovaToggle.displayName = 'NovaToggle';

export type { NovaToggleProps };
