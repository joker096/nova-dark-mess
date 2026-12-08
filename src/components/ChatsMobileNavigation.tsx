import type { ComponentType, SVGProps } from 'react';

export type ChatsMobileNavigationItem = {
  key: 'chats' | 'channel' | 'folders' | 'settings';
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  active: boolean;
  onClick?: () => void;
};

interface ChatsMobileNavigationProps {
  items: ChatsMobileNavigationItem[];
}

/**
 * Icon-only primary navigation for the mobile chats surface.
 * Keeps navigation rendering and accessibility behavior out of ChatsScreen.
 */
export function ChatsMobileNavigation({ items }: ChatsMobileNavigationProps) {
  return (
    <div className="absolute bottom-0 safe-bottom-nav inset-x-0 z-30 flex justify-center px-3 pointer-events-none lg:hidden">
      <nav
        data-testid="chats-mobile-nav"
        aria-label="Primary navigation"
        className="pointer-events-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-[26px] border border-[var(--nova-border-subtle)] bg-[linear-gradient(145deg,rgba(37,24,34,0.96),rgba(17,14,20,0.97))] p-1.5 shadow-[0_14px_42px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,225,235,0.07)] backdrop-blur-2xl"
      >
        {items.map(({ key, label, icon: Icon, active, onClick }) => (
          <button
            key={key}
            data-testid={`chats-mobile-nav-${key}`}
            type="button"
            onClick={onClick}
            disabled={!onClick}
            title={label}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={`group relative flex h-[54px] min-w-0 items-center justify-center rounded-[19px] border transition-[background,border-color,color,box-shadow,transform] duration-200 motion-reduce:transition-none cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-text,var(--nova-accent-color))] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100c12] disabled:cursor-not-allowed disabled:opacity-45 ${
              active
                ? 'border-transparent bg-transparent text-[var(--nova-accent-text,var(--nova-accent-color))] shadow-none'
                : 'border-transparent bg-transparent text-[var(--nova-text-muted)] hover:border-[var(--nova-border-subtle)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-secondary)]'
            }`}
            style={active ? {
              borderColor: 'color-mix(in srgb, var(--nova-accent-color) 35%, transparent)',
              background: 'radial-gradient(ellipse at 50% 115%, color-mix(in srgb, var(--nova-accent-color) 30%, transparent), transparent 72%), linear-gradient(145deg, color-mix(in srgb, var(--nova-accent-color) 48%, transparent), color-mix(in srgb, var(--nova-accent-color) 25%, transparent))',
              color: 'var(--nova-accent-text, var(--nova-accent-color))',
              boxShadow: '0 5px 18px color-mix(in srgb, var(--nova-accent-color) 20%, transparent), inset 0 1px 0 rgba(255,220,232,0.12)',
            } : undefined}
          >
            <Icon
              aria-hidden="true"
              className={`h-[23px] w-[23px] shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                active ? 'scale-[1.04]' : 'group-hover:scale-[1.06]'
              }`}
              strokeWidth={active ? 2.15 : 1.8}
              fill="none"
              style={active ? { filter: 'drop-shadow(0 0 9px color-mix(in srgb, var(--nova-accent-color) 28%, transparent))' } : undefined}
            />
            {active && (
              <span
                aria-hidden="true"
                className="absolute bottom-[5px] h-[3px] w-3 rounded-full"
                style={{ backgroundColor: "var(--nova-accent-color)", boxShadow: "0 0 9px color-mix(in srgb, var(--nova-accent-color) 55%, transparent)" }}
              />
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
