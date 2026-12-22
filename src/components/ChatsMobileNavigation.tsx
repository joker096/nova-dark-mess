import type { ComponentType, SVGProps } from 'react';

export type PrimaryNavKey = 'chats' | 'channels' | 'movies' | 'profile';

export type PrimaryNavItem = {
  key: PrimaryNavKey;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  active: boolean;
  onClick?: () => void;
  badge?: number;
  badgeLabel?: string;
};

interface PrimaryNavigationProps {
  items: PrimaryNavItem[];
}

/**
 * Velvet Monolith — Primary bottom navigation (4 tabs).
 * Chats | Channels | Movies | Profile
 * Labels always visible, active tab highlighted with bordeaux capsule.
 */
export function PrimaryNavigation({ items }: PrimaryNavigationProps) {
  return (
    <div className="absolute bottom-0 safe-bottom-nav inset-x-0 z-30 flex justify-center px-3 pointer-events-none lg:hidden">
      <nav
        data-testid="primary-navigation"
        aria-label="Primary navigation"
        className="nova-primary-nav pointer-events-auto grid w-full max-w-xl grid-cols-4 gap-1 p-1.5"
      >
        {items.map(({ key, label, icon: Icon, active, onClick, badge, badgeLabel }) => (
          <button
            key={key}
            data-testid={`primary-nav-${key}`}
            type="button"
            onClick={onClick}
            disabled={!onClick}
            aria-label={badge !== undefined && badge > 0 && badgeLabel ? `${label}, ${badgeLabel}` : label}
            aria-current={active ? 'page' : undefined}
            className={`group relative flex flex-col items-center justify-center h-[56px] min-h-[56px] min-w-[56px] gap-1 rounded-[var(--radius-xl)] border transition-[background,border-color,color,box-shadow,transform] duration-200 motion-reduce:transition-none cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-text,var(--nova-accent-color))] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas)] disabled:cursor-not-allowed disabled:opacity-45 ${
              active
                ? 'bg-[var(--accent-soft)] text-[var(--nova-accent-text,var(--nova-accent-color))] shadow-[0_4px_12px_color-mix(in_srgb,var(--nova-accent-color)_15%,transparent)]'
                : 'bg-transparent text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <Icon
              aria-hidden="true"
              className={`h-5.5 w-5.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                active ? 'scale-[1.06]' : 'group-hover:scale-[1.08]'
              }`}
              strokeWidth={active ? 2.25 : 1.75}
              fill="none"
              style={active ? { filter: 'drop-shadow(0 0 10px color-mix(in srgb, var(--nova-accent-color) 30%, transparent))' } : undefined}
            />
            <span className={`text-[11px] font-medium leading-none transition-opacity duration-150 ${active ? 'opacity-100' : 'opacity-100'}`}>
              {label}
            </span>
            {badge !== undefined && badge > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[16px] h-[16px] items-center justify-center rounded-full bg-[var(--unread-badge-bg)] text-[var(--unread-badge-text)] text-[10px] font-bold px-1.5"
                aria-hidden="true"
              >
                {badge > 99 ? '99+' : badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Legacy export for backward compatibility. */
export type ChatsMobileNavigationItem = PrimaryNavItem;
export type ChatsMobileNavigationProps = PrimaryNavigationProps;
export const ChatsMobileNavigation = PrimaryNavigation;