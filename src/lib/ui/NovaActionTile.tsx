import { forwardRef, type HTMLAttributes } from 'react';

interface NovaActionTileProps extends HTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  size?: number;
  iconSize?: number;
}

export const NovaActionTile = forwardRef<HTMLButtonElement, NovaActionTileProps>(
  (
    {
      icon,
      label,
      onClick,
      disabled = false,
      size = 38,
      iconSize = 22,
      className,
      style,
      ...props
    },
    ref,
  ) => (
    <button
      {...props}
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={props['aria-label'] ?? label}
      className={`flex min-h-16 min-w-11 flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-center transition-[background-color,color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] ${
        disabled
          ? 'cursor-not-allowed opacity-45'
          : 'cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-field)] active:scale-[0.97]'
      } ${className ?? ''}`}
      style={{
        ...(style as React.CSSProperties),
        width: size,
        minWidth: Math.max(44, size),
        minHeight: Math.max(64, size + 30),
      } as React.CSSProperties}
    >
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center text-[var(--text-primary)] [&>svg]:max-h-full [&>svg]:max-w-full"
        style={{ width: iconSize, height: iconSize } as React.CSSProperties}
      >
        {icon}
      </span>
      <span className="max-w-full truncate text-[12px] font-medium leading-4 text-[var(--text-primary)]">
        {label}
      </span>
    </button>
  ),
);

NovaActionTile.displayName = 'NovaActionTile';

export type { NovaActionTileProps };
