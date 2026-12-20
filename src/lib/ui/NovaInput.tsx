import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes } from 'react';

interface NovaInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  placeholder?: string;
  className?: string;
  helperText?: string;
  /** Control height and padding for compact forms, standard forms, or touch-first flows. */
  density?: 'compact' | 'regular' | 'comfortable';
}

const BASE_INPUT =
  'w-full min-w-0 bg-transparent text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none py-1';

const BASE_WRAPPER = 'flex flex-col gap-1.5';

const BASE_FIELD =
  'flex items-center gap-2 border transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--focus-ring)]/35 focus-within:border-[var(--focus-ring)]/60 focus-within:bg-[var(--accent-soft)]/20 focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20';

const FIELD_DENSITY: Record<NonNullable<NovaInputProps['density']>, string> = {
  compact: 'min-h-9 rounded-lg px-2.5 py-1',
  regular: 'min-h-10 rounded-[var(--nova-radius-md)] px-3 py-1.5',
  comfortable: 'min-h-11 rounded-[var(--nova-radius-lg)] px-3.5 py-2',
};

const INPUT_DENSITY: Record<NonNullable<NovaInputProps['density']>, string> = {
  compact: 'min-h-7 text-[13px]',
  regular: 'min-h-8 text-sm',
  comfortable: 'min-h-9 text-[15px]',
};

export const NovaInput = forwardRef<HTMLInputElement, NovaInputProps>(
  ({ label, error, placeholder, helperText, className, density = 'regular', id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? `nova-input-${generatedId}`;
    const descriptionIds = [
      error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined,
      props['aria-describedby'],
    ].filter(Boolean).join(' ') || undefined;

    return (
      <div className={BASE_WRAPPER}>
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-[var(--text-secondary)]">
            {label}
          </label>
        )}
        <div
          className={`${BASE_FIELD} ${FIELD_DENSITY[density]} ${error ? 'border-[var(--danger)] focus-within:border-[var(--danger)]/70 focus-within:ring-[var(--danger)]/15' : 'border-[var(--border)]'} ${className ?? ''}`.trim()}
        >
          <input
            {...props}
            ref={ref}
            id={inputId}
            placeholder={placeholder}
            data-inline-focus="true"
            className={`${BASE_INPUT} ${INPUT_DENSITY[density]}`}
            aria-invalid={error ? 'true' : props['aria-invalid'] ?? 'false'}
            aria-describedby={descriptionIds}
          />
        </div>
        {error && (
          <span id={`${inputId}-error`} role="alert" className="text-xs text-[var(--danger)]">
            {error}
          </span>
        )}
        {helperText && !error && (
          <span id={`${inputId}-helper`} className="text-xs text-[var(--text-tertiary)]">
            {helperText}
          </span>
        )}
      </div>
    );
  },
);

NovaInput.displayName = 'NovaInput';

export type { NovaInputProps };
