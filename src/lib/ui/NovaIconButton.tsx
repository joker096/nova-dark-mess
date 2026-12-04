import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import {IconLoader2 as Loader2} from '@tabler/icons-react';
import { useShortcutLabel } from '../../hooks/useShortcuts';
import { formatCount } from './formatCount';
import { haptics } from './haptics';

export type IconButtonSize = 32 | 36 | 44;
export type IconButtonVariant = 'ghost' | 'subtle' | 'primary' | 'danger';

export interface NovaIconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Required: icon-only buttons must be announced. */
  label: string;
  icon: ReactNode;
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  /** Number shown in the corner badge; `0`/`undefined` hides it. */
  badge?: number;
  /** Test ID for the badge element (for testing). */
  badgeTestId?: string;
  /** Highlights the button as the current section. */
  active?: boolean;
  loading?: boolean;
  /** Shortcut combo such as `mod+k`, rendered for the current platform. */
  shortcut?: string;
  /** Renders the shortcut text next to the icon (wide layouts only). */
  showShortcut?: boolean;
  /** Haptic feedback type on press. Default: 'light' */
  haptic?: keyof typeof haptics;
}

const SIZES: Record<IconButtonSize, string> = {
  32: 'w-10 h-10 sm:w-11 sm:h-11 min-h-[44px]',
  36: 'w-10 h-10 sm:w-11 sm:h-11 min-h-[44px]',
  44: 'w-10 h-10 sm:w-11 sm:h-11 min-h-[44px]',
};

const ICON_SIZES: Record<IconButtonSize, string> = {
  32: 'w-4 h-4 sm:w-5 sm:h-5',
  36: 'w-4 h-4 sm:w-5 sm:h-5',
  44: 'w-5 h-5 sm:w-6 sm:h-6',
};

const ICON_WRAPPERS: Record<IconButtonSize, string> = {
  32: '[&>svg]:w-4 [&>svg]:h-4 [&>svg]:sm:w-5 [&>svg]:sm:h-5',
  36: '[&>svg]:w-4 [&>svg]:h-4 [&>svg]:sm:w-5 [&>svg]:sm:h-5',
  44: '[&>svg]:w-5 [&>svg]:h-5 [&>svg]:sm:w-6 [&>svg]:sm:h-6',
};

const VARIANTS: Record<IconButtonVariant, string> = {
  ghost:
    'bg-transparent text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)]',
  subtle:
    'bg-[var(--nova-surface-raised)] border border-[var(--nova-border-strong)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-hover)]',
  primary:
    'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30 hover:brightness-110',
  danger:
    'bg-transparent text-[var(--nova-danger)] hover:text-[var(--nova-danger)] hover:bg-[var(--nova-danger-soft)]',
};

export const NovaIconButton = forwardRef<HTMLButtonElement, NovaIconButtonProps>(function NovaIconButton(
  {
    label,
    icon,
    size = 36,
    variant = 'ghost',
    badge,
    badgeTestId,
    active = false,
    loading = false,
    shortcut,
    showShortcut = false,
    className = '',
    disabled,
    type = 'button',
    haptic = 'light',
    ...rest
  },
  ref,
) {
  const shortcutLabel = useShortcutLabel(shortcut ?? '');
  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (!isDisabled) {
      haptics[haptic]?.();
    }
  };

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      aria-busy={loading || undefined}
      disabled={isDisabled}
      onMouseDown={handlePress}
      onTouchStart={handlePress}
      className={[
        'relative shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full',
        'transition cursor-pointer active:scale-95',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        SIZES[size],
        VARIANTS[variant],
        active && size !== 44 ? 'text-[var(--nova-text-primary)] bg-[var(--nova-surface-raised)]' : '',
        showShortcut && shortcutLabel ? 'px-3 w-auto' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={`inline-flex items-center justify-center ${ICON_WRAPPERS[size]} ${loading ? 'opacity-0' : ''}`}>
        {icon}
      </span>
      {showShortcut && shortcutLabel && (
        <span className="nova-caption font-semibold text-[var(--nova-text-secondary)]">{shortcutLabel}</span>
      )}
      {loading && <Loader2 className={`absolute animate-spin ${ICON_SIZES[size]}`} aria-hidden="true" />}
      {badge !== undefined && badge > 0 && (
        <span
          data-testid={badgeTestId}
          className="absolute -top-0.5 -right-0.5 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] nova-caption font-bold leading-[1.125rem] text-center shadow-sm"
          aria-hidden="true"
        >
          {formatCount(badge, { max: 99 })}
        </span>
      )}
    </button>
  );
});










