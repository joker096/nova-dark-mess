import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';

interface NovaNavBarProps extends HTMLAttributes<HTMLDivElement> {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  backLabel?: string;
  title?: string;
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
    showDivider = true,
    className,
    children,
    style,
    ...props
  }, ref) => {
    const backButton = showBack && (
      <button
        type="button"
        onClick={onBack}
        className="nova-nav-back flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d6d6d6] text-[#2b2b2b] transition-opacity motion-reduce:transition-none hover:opacity-85 active:opacity-70"
        aria-label={backLabel}
      >
        <ChevronLeft className="w-5 h-5 shrink-0" />
      </button>
    );

    const titleElement = title && (
      <h1 className="text-[20px] font-semibold leading-[26px] tracking-[-0.011em] text-[var(--nova-accent-text,var(--nova-accent-color))] truncate">
        {title}
      </h1>
    );

    return (
      <header
        ref={ref}
        className={`flex items-center justify-between h-[56px] px-[var(--space-screen)] bg-[var(--bg-screen)] ${className ?? ''}`}
        style={style}
        {...props}
      >
        <div className="flex items-center gap-2 min-w-0">
          {backButton}
          {left}
        </div>

        <div className="flex items-center justify-center flex-1 min-w-0 px-4">
          {center ?? titleElement}
        </div>

        <div className="flex items-center gap-2 min-w-0 justify-end">
          {right}
        </div>

        {children}
      </header>
    );
  }
);

NovaNavBar.displayName = 'NovaNavBar';

export type { NovaNavBarProps };