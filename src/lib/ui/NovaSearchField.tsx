import { forwardRef, type InputHTMLAttributes, useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface NovaSearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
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
    const isDisabled = Boolean(props.disabled);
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
      if (isDisabled) return;
      onChange('');
      inputRef.current?.focus();
    };

    return (
      <div
        className={`relative flex h-10 min-h-10 min-w-0 items-center rounded-[var(--nova-radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] shadow-none transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${
          isDisabled
            ? 'opacity-55'
            : isFocused
              ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/15'
              : 'hover:border-[var(--border-strong)]'
        } ${className ?? ''}`}
      >
        <span className="pointer-events-none absolute left-1.5 flex h-8 w-8 items-center justify-center text-[var(--nova-accent-color)]" aria-hidden="true">
          <Search className="h-[18px] w-[18px]" strokeWidth={1.8} />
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
          className="h-9 min-h-9 min-w-0 flex-1 appearance-none border-0 bg-transparent py-1 pl-10 pr-1 text-sm font-normal leading-5 tracking-[0.005em] text-[var(--text-primary)] shadow-none outline-none placeholder:font-normal placeholder:text-[var(--text-tertiary)] focus:border-0 focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          style={style}
        />

        {(value.length > 0 || (showCancel && onCancel)) && (
          <div data-testid="search-trailing-actions" className="mr-1 flex shrink-0 items-center gap-0.5">
            {value.length > 0 && (
              <button
                type="button"
                disabled={isDisabled}
                onClick={handleClear}
                className="flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-[background,color,transform] duration-150 hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-95"
                aria-label={clearLabel}
                title={clearLabel}
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}

            {showCancel && onCancel && (
              <button
                type="button"
                disabled={isDisabled}
                onClick={onCancel}
                className="min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold text-[var(--nova-accent-color)] transition-colors hover:bg-[var(--nova-accent-color)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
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
