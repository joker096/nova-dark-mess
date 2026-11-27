import { forwardRef, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import {IconChevronRight as ChevronRight} from '@tabler/icons-react';
import { Avatar } from './Avatar';
import { NovaBadge } from './NovaBadge';

interface NovaListGroupProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'inset';
}

export const NovaListGroup = forwardRef<HTMLDivElement, NovaListGroupProps>(
  ({ children, variant = 'default', className, style, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`bg-[var(--nova-surface)] rounded-[var(--nova-radius-card)] border border-[var(--nova-border-divider)] overflow-hidden ${
          variant === 'inset' ? 'mx-[var(--nova-space-screen)]' : ''
        } ${className ?? ''}`}
        style={style}
        {...props}
      >
        {children}
      </div>
    );
  }
);

NovaListGroup.displayName = 'NovaListGroup';

interface NovaListRowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'ref'> {
  icon?: ReactNode;
  iconBgColor?: string;
  title?: string;
  subtitle?: string;
  rightContent?: ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  destructive?: boolean;
  inset?: boolean;
  active?: boolean;
}

export const NovaListRow = ({
  icon,
  iconBgColor,
  title,
  subtitle,
  rightContent,
  chevron = false,
  onClick,
  destructive = false,
  inset = false,
  active = false,
  className,
  style,
  children,
  ref,
  ...props
}: NovaListRowProps & { ref?: Ref<HTMLDivElement | HTMLButtonElement> }) => {
  const rowClassName = `flex items-center gap-3 px-[var(--nova-space-screen)] py-3.5 transition-colors ${
    inset ? 'border-t border-[var(--nova-border-divider)]' : 'first:border-t-0 border-t border-[var(--nova-border-divider)]'
  } ${
    onClick
      ? 'cursor-pointer active:bg-[var(--nova-surface-raised)]'
      : ''
  } ${destructive ? 'text-[var(--nova-danger)]' : ''} ${active ? 'bg-[var(--nova-surface-raised)]' : ''} ${className ?? ''}`;
  // `style` comes from the typed props; it must not be read back from the rest
  // object, where only the attributes that were not destructured remain.
  const rowStyle = {
    ...(style as React.CSSProperties),
    paddingLeft: inset ? 'calc(var(--nova-space-screen) + 56px)' : 'var(--nova-space-screen)',
  } as React.CSSProperties;

  const content = (
    <>
        {icon && (
          <div
            className="w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: iconBgColor ?? 'var(--nova-icon-1)',
            } as React.CSSProperties}
          >
            {icon}
          </div>
        )}
        {!icon && <div className="w-7 shrink-0" />}

        <div className="flex-1 min-w-0">
          <p className="text-[16px] font-medium leading-[24px] text-[var(--nova-text-primary)] truncate">
            {title}
          </p>
          {subtitle && (
            <p className="text-[14px] font-normal leading-[20px] text-[var(--nova-text-secondary)] truncate">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightContent}
          {chevron && (
            <ChevronRight
              className="w-5 h-5 text-[var(--nova-text-secondary)] shrink-0"
              aria-hidden="true"
            />
          )}
        </div>

        {children}
    </>
  );

  // Events are typed against <div>; spreading them onto <button> narrows the
  // element type and fails. The interactive row therefore only takes the
  // button-safe props, while the static row keeps the full div prop set.
  if (onClick) {
    return (
      <button
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ref={ref as any}
        type="button"
        onClick={onClick}
        className={rowClassName}
        style={rowStyle}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      className={rowClassName}
      style={rowStyle}
      {...props}
    >
      {content}
    </div>
  );
};

NovaListRow.displayName = 'NovaListRow';

interface NovaListSectionHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  inset?: boolean;
  icon?: React.ReactNode;
}

export const NovaListSectionHeader = forwardRef<HTMLDivElement, NovaListSectionHeaderProps>(
  ({ title, inset = false, icon, className, style, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`flex items-center gap-2 px-[var(--nova-space-screen)] py-2 text-[13px] font-semibold uppercase tracking-wider text-[var(--nova-text-secondary)] bg-[var(--nova-surface-raised)] ${inset ? 'ml-[calc(var(--nova-space-screen)+56px)]' : ''} ${className ?? ''}`}
        style={style}
        {...props}
      >
        {icon && <span className="w-5 h-5 text-[var(--nova-brand-primary)]">{icon}</span>}
        {title}
      </div>
    );
  }
);

NovaListSectionHeader.displayName = 'NovaListSectionHeader';

export type { NovaListGroupProps, NovaListRowProps, NovaListSectionHeaderProps };









