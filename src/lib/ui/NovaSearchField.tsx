import { forwardRef, type InputHTMLAttributes, useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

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
      placeholder,
      value,
      onChange,
      onFocus,
      onBlur,
      showCancel = false,
      cancelLabel,
      clearLabel,
      onCancel,
      autoFocus = false,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const { t } = useLanguage();
    const resolvedPlaceholder = placeholder ?? t('common.search');
    const resolvedCancelLabel = cancelLabel ?? t('common.cancel');
    const resolvedClearLabel = clearLabel ?? t('common.clearSearch');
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
        className={`relative flex h-12 min-h-12 min-w-0 items-center rounded-[15px] border border-transparent bg-[linear-gradient(var(--bg-surface),var(--bg-surface))_padding-box,linear-gradient(115deg,var(--nova-accent-gradient-from),var(--nova-accent-color)_58%,var(--nova-accent-gradient-to))_border-box] shadow-[0_2px_10px_rgba(16,34,39,0.06)] transition-[box-shadow,filter] duration-200 motion-reduce:transition-none ${
          isDisabled
            ? 'opacity-55'
            : isFocused
              ? 'shadow-[0_0_0_3px_color-mix(in_srgb,var(--nova-accent-color)_13%,transparent),0_8px_22px_rgba(16,34,39,0.10)]'
              : 'hover:brightness-[1.015]'
        } ${className ?? ''}`}
      >
        <span className="pointer-events-none absolute left-2 flex h-9 w-9 items-center justify-center text-[var(--nova-accent-color)]" aria-hidden="true">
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
          placeholder={resolvedPlaceholder}
          aria-label={props['aria-label'] ?? resolvedPlaceholder}
          enterKeyHint="search"
          className="h-11 min-h-11 min-w-0 flex-1 appearance-none border-0 bg-transparent py-2 pl-11 pr-1 text-[15px] font-medium leading-5 tracking-[0.005em] text-[var(--text-primary)] shadow-none outline-none placeholder:font-normal placeholder:text-[var(--text-tertiary)] focus:border-0 focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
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
                className="flex h-12 w-12 min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-[background,color,transform] duration-150 hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] active:scale-95"
                aria-label={resolvedClearLabel}
                title={resolvedClearLabel}
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}

            {showCancel && onCancel && (
              <button
                type="button"
                disabled={isDisabled}
                onClick={onCancel}
                className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-[var(--nova-accent-color)] transition-colors hover:bg-[var(--nova-accent-color)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
              >
                {resolvedCancelLabel}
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
