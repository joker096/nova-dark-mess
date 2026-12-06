import React, { forwardRef, type SelectHTMLAttributes, type Ref, type ChangeEvent } from 'react';

export interface NovaSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  className?: string;
  onChange?: (value: string) => void;
  value?: string;
  multiple?: boolean;
}

export const NovaSelect = forwardRef<HTMLSelectElement, NovaSelectProps>(
  ({ options, placeholder, className = '', children, onChange, value, multiple, ...props }, ref: Ref<HTMLSelectElement>) => {
    const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
      if (multiple) {
        const selectedValues = Array.from(e.target.selectedOptions, (opt) => opt.value);
        onChange?.(selectedValues.join(','));
      } else {
        onChange?.(e.target.value);
      }
    };
    return (
      <select
        ref={ref}
        value={value}
        onChange={handleChange}
        multiple={multiple}
        className={`
          w-full rounded-xl border border-[var(--nova-border-color)]
          bg-[var(--nova-surface-raised)] px-3 py-2
          text-sm text-[var(--nova-text-primary)]
          placeholder-[var(--nova-text-muted)]
          focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]
          transition-colors
          appearance-none
          ${multiple ? '' : 'bg-[url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23888\' stroke-width=\'2\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")] bg-[right_0.75rem_center] bg-no-repeat pr-10'}
          ${className}
        `}
        {...props}
      >
        {placeholder && !multiple && (
          <option value="" disabled selected hidden>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
    );
  }
);

NovaSelect.displayName = 'NovaSelect';