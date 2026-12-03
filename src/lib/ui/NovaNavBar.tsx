import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { IconArrowLeft as ArrowLeft } from '@tabler/icons-react';
import { NovaIconButton } from './NovaIconButton';

interface NovaNavBarProps extends HTMLAttributes<HTMLDivElement> {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  backLabel?: string;
  title?: string;
  subtitle?: string;
  showDivider?: boolean;
}

export const NovaNavBar = forwardRef<HTMLDivElement, NovaNavBarProps>(
  ({
    left,
    center,
    right,
    showBack = false,
    onBack,
    backLabel = 'Back',
    title,
    subtitle,
    showDivider = true,
    className,
    children,
    style,
    ...props
  }, ref) => {
    const backButton = showBack && (
      <NovaIconButton
        label={backLabel}
        icon={<ArrowLeft />}
        size={36}
        variant="ghost"
        onClick={onBack}
      />
    );

    const titleElement = title && (
      <div className="min-w-0 flex flex-col">
        <h1 className="text-[1.0625rem] sm:text-base font-semibold leading-tight tracking-tight text-[var(--nova-text-primary)] truncate">
          {title}
        </h1>
        {subtitle && (
          <span className="text-xs leading-tight text-[var(--nova-text-tertiary)] truncate">
            {subtitle}
          </span>
        )}
      </div>
    );

    return (
      <header
        ref={ref}
        className={`flex items-center justify-between gap-2 min-h-[52px] pt-[var(--nova-safe-top)] px-2.5 sm:px-4 bg-[var(--nova-canvas)]/90 backdrop-blur-xl shrink-0 ${showDivider ? 'border-b border-[var(--nova-border-divider)]' : ''} ${className ?? ''}`}
        style={style}
        {...props}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {backButton}
          {left}
          {!center && titleElement}
        </div>

        {center && (
          <div className="flex items-center justify-center min-w-0 px-2">
            {center}
          </div>
        )}

        <div className="flex items-center gap-0.5 shrink-0 justify-end">
          {right}
        </div>

        {children}
      </header>
    );
  }
);

NovaNavBar.displayName = 'NovaNavBar';

export type { NovaNavBarProps };
