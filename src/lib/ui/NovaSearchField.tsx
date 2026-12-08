import { forwardRef, type HTMLAttributes, useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface NovaSearchFieldProps extends Omit<HTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  showCancel?: boolean;
  cancelLabel?: string;
  clearLabel?: string;
  onCancel?: () => void;
  autoFocus?: boolean;
}

export const NovaSearchField = forwardRef<HTMLInputElement, NovaSearchFieldProps>(
  (
    {
      placeholder = 'Search',
      value,
      onChange,
      onFocus,
      onBlur,
      showCancel = false,
      cancelLabel = 'Cancel',
      clearLabel = 'Clear search',
      onCancel,
      autoFocus = false,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      if (autoFocus) inputRef.current?.focus();
    }, [autoFocus]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value);
    const handleFocus = () => {
      setIsFocused(true);
      onFocus?.();
    };
    const handleBlur = () => {
      setIsFocused(false);
      onBlur?.();
    };
    const handleClear = () => {
      onChange('');
      inputRef.current?.focus();
    };

    return (
      <div
        className={`relative flex min-h-12 min-w-0 items-center rounded-2xl border border-[var(--border)] bg-[var(--bg-field)] transition-[border-color,background-color,box-shadow] duration-150 motion-reduce:transition-none ${
          isFocused
            ? 'border-[var(--nova-accent-color)] bg-[var(--bg-surface)] ring-2 ring-[var(--nova-accent-color)]/20'
            : 'hover:border-[var(--border-strong)]'
        } ${className ?? ''}`}
        style={style}
      >
        <span className="pointer-events-none absolute left-2 flex h-10 w-10 items-center justify-center text-[var(--text-secondary)]" aria-hidden="true">
          <Search className="h-5 w-5" />
        </span>

        <input
          ref={(element) => {
            inputRef.current = element;
            if (typeof ref === 'function') ref(element);
            else if (ref) ref.current = element;
          }}
          {...props}
          type="search"
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-label={props['aria-label'] ?? placeholder}
          enterKeyHint="search"
          className="min-h-11 min-w-0 flex-1 appearance-none bg-transparent py-2.5 pl-12 pr-2 text-base leading-6 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none [&::-webkit-search-cancel-button]:hidden"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />

        {(value.length > 0 || (showCancel && onCancel)) && (
          <div data-testid="search-trailing-actions" className="mr-1 flex shrink-0 items-center gap-0.5">
            {value.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-95"
                aria-label={clearLabel}
                title={clearLabel}
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}

            {showCancel && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-[var(--nova-accent-color)] transition-colors hover:bg-[var(--nova-accent-color)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
              >
                {cancelLabel}
              </button>
            )}
          </div>
        )}
      </div>
    );
  },
);

NovaSearchField.displayName = 'NovaSearchField';

export type { NovaSearchFieldProps };
