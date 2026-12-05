import { forwardRef, type HTMLAttributes, type ReactNode, useState, useRef, useEffect } from 'react';
import { IconSearch as Search, IconX as X } from '@tabler/icons-react';
import { ICON_SIZE } from './designTokens';

interface NovaSearchFieldProps extends Omit<HTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  showCancel?: boolean;
  cancelLabel?: string;
  onCancel?: () => void;
  autoFocus?: boolean;
  size?: 'sm' | 'md';
  rightSlot?: ReactNode;
  inputClassName?: string;
}

export const NovaSearchField = forwardRef<HTMLInputElement, NovaSearchFieldProps>(
  ({
    placeholder = 'Search',
    value,
    onChange,
    onFocus,
    onBlur,
    showCancel = false,
    cancelLabel = 'Cancel',
    onCancel,
    autoFocus = false,
    size = 'md',
    rightSlot,
    inputClassName,
    className,
    style,
    ...props
  }, ref) => {
    const [_isFocused, setIsFocused] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      if (autoFocus && inputRef.current) {
        inputRef.current.focus();
      }
    }, [autoFocus]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e.target.value);
    };

    const handleFocus = (_e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      onFocus?.();
    };

    const handleBlur = (_e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      onBlur?.();
    };

    const handleClear = () => {
      onChange('');
      inputRef.current?.focus();
    };

    const heightClass = size === 'sm' ? 'h-[var(--field-height-sm)]' : 'h-[var(--field-height-md)]';

    return (
      <div
        ref={wrapperRef}
        className={`relative flex items-center gap-1.5 bg-[var(--field-bg)] border border-[var(--field-border)] focus-within:border-[var(--field-border-focus)] focus-within:bg-[var(--field-bg-focus)] rounded-[var(--field-radius)] px-3 transition-all duration-[var(--motion-base)] ${heightClass} ${className ?? ''}`}
        style={style}
      >
        <Search className="${ICON_SIZE.base} shrink-0 pointer-events-none text-[var(--nova-text-secondary)]" aria-hidden="true" />

        <input
          ref={(el) => {
            inputRef.current = el;
            if (ref) {
              if (typeof ref === 'function') ref(el);
              else ref.current = el;
            }
          }}
          type="search"
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          data-inline-focus="true"
          className={`min-w-0 flex-1 bg-transparent text-[var(--nova-text-primary)] placeholder-[var(--nova-text-secondary)] text-sm sm:text-base leading-snug outline-none ${inputClassName ?? ''}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          {...props}
        />

        {rightSlot}

        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition-colors cursor-pointer"
            aria-label="Clear search"
          >
            <X className="${ICON_SIZE.base}" />
          </button>
        )}

        {showCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="ml-1 px-2 py-1 text-sm font-medium text-[var(--nova-brand-accent)] transition-colors hover:opacity-70 shrink-0 cursor-pointer"
          >
            {cancelLabel}
          </button>
        )}
      </div>
    );
  }
);

NovaSearchField.displayName = 'NovaSearchField';

export type { NovaSearchFieldProps };
