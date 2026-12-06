import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { haptics } from './haptics';

interface NovaButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ghost' | 'accent' | 'accent-ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'xs';
  badge?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  block?: boolean;
  className?: string;
  children?: React.ReactNode;
  loading?: boolean;
  haptic?: 'light' | 'medium' | 'heavy' | 'soft' | 'rigid';
  tone?: 'default' | 'danger';
}

const SIZE_CONFIG: Record<string, { btn: string; icon: string; gap: string }> = {
  xs: { btn: 'h-11 min-w-[44px] min-h-[44px] px-2', icon: 'w-3 h-3', gap: 'gap-1' },
  sm: { btn: 'h-11 min-w-[44px] min-h-[44px] px-3', icon: 'w-3.5 h-3.5', gap: 'gap-1.5' },
  md: { btn: 'h-11 min-w-[44px] min-h-[44px] px-4', icon: 'w-4 h-4', gap: 'gap-2' },
  lg: { btn: 'h-12 min-w-[48px] min-h-[48px] px-5', icon: 'w-4.5 h-4.5', gap: 'gap-2' },
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#ff4e18)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)]';

const VARIANT_CONFIG: Record<string, Record<string, string>> = {
  ghost: {
    default: 'bg-white/5 hover:bg-[var(--nova-accent-color,#ff4e18)]/20 border border-white/10 hover:border-[var(--nova-accent-color,#ff4e18)]/40 text-white/70 hover:text-[var(--nova-accent-color,#ff4e18)]',
    danger: 'bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-white/70 hover:text-red-400',
  },
  // `text-[#ffffff]` (not `text-white`) on purpose: the light theme remaps
  // `text-white` to dark ink, and the accent-fill exception only matches the
  // accent class without its fallback value.
  accent: {
    default: 'bg-[var(--nova-accent-color,#ff4e18)] text-[#ffffff] border border-[var(--nova-accent-color,#ff4e18)] shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30 hover:brightness-110 hover:shadow-lg active:brightness-95',
    danger: 'bg-red-500 text-white border border-red-500 shadow-md shadow-red-500/30 hover:brightness-110 hover:shadow-lg active:brightness-95',
  },
  'accent-ghost': {
    default: 'bg-[var(--nova-accent-color,#ff4e18)]/20 border border-[var(--nova-accent-color,#ff4e18)]/50 text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff4e18)]/30',
    danger: 'bg-red-500/20 border border-red-500/50 text-red-400 hover:bg-red-500/30',
  },
  danger: {
    default: 'bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 hover:border-red-500/50',
    danger: 'bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 hover:border-red-500/50',
  },
};

const BASE =
  'flex items-center justify-center cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed';

export const NovaButton = forwardRef<HTMLButtonElement, NovaButtonProps>(
  ({
    variant = 'ghost',
    size = 'md',
    badge,
    leftIcon,
    rightIcon,
    block = false,
    className,
    children,
    loading = false,
    type = 'button',
    disabled,
    haptic = 'light',
    tone = 'default',
    ...props
  }, ref) => {
    const { btn, gap } = SIZE_CONFIG[size];
    const variantClasses = VARIANT_CONFIG[variant]?.[tone] || VARIANT_CONFIG[variant]?.default || '';
    const isDisabled = disabled || loading;
    const blockClasses = block
      ? 'w-full rounded-xl px-4 py-2.5 text-left min-w-[88px]'
      : 'rounded-lg';

    const handlePress = () => {
      if (!isDisabled) {
        haptics[haptic]?.();
      }
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        onMouseDown={handlePress}
        onTouchStart={handlePress}
        className={`${BASE} ${FOCUS} ${btn} ${gap} ${blockClasses} ${variantClasses} ${className ?? ''}`.trim()}
        {...props}
      >
        {loading ? (
          <span className="relative flex items-center justify-center">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </span>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0" aria-hidden="true">{leftIcon}</span>}
            <span className="flex-1 truncate">{children}</span>
            {rightIcon && <span className="flex-shrink-0" aria-hidden="true">{rightIcon}</span>}
            {badge && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center bg-[var(--nova-accent-color,#ff4e18)] text-white shadow-sm">
                {badge}
              </span>
            )}
          </>
        )}
      </button>
    );
  },
);

NovaButton.displayName = 'NovaButton';

export type { NovaButtonProps };
