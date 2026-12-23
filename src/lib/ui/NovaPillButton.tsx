import { forwardRef, type HTMLAttributes } from 'react';
import { Check, Loader2 } from 'lucide-react';

interface NovaPillButtonProps extends HTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'invited';
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export const NovaPillButton = forwardRef<HTMLButtonElement, NovaPillButtonProps>(
  (
    {
      variant = 'default',
      children,
      onClick,
      disabled = false,
      loading = false,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const isInvited = variant === 'invited';
    const isDisabled = disabled || loading;

    return (
      <button
        {...props}
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-transparent px-4 py-2 text-sm font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] ${
          isInvited
            ? 'bg-[var(--c-primary-soft)] text-[var(--c-primary)]'
            : 'bg-[var(--bg-field)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-2)]'
        } ${
          isDisabled
            ? 'cursor-not-allowed opacity-45'
            : 'cursor-pointer hover:shadow-sm active:scale-[0.98] motion-reduce:active:scale-100'
        } ${className ?? ''}`}
        style={style}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : isInvited ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : null}
        {children}
      </button>
    );
  },
);

NovaPillButton.displayName = 'NovaPillButton';

export type { NovaPillButtonProps };
