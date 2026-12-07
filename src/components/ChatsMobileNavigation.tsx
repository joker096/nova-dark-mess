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
            className={`group relative flex h-[54px] min-w-0 items-center justify-center rounded-[19px] border transition-[background,border-color,color,box-shadow,transform] duration-200 motion-reduce:transition-none cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e58aa5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100c12] disabled:cursor-not-allowed disabled:opacity-45 ${
              active
                ? 'border-[rgba(220,112,145,0.28)] bg-[radial-gradient(ellipse_at_50%_115%,rgba(193,61,98,0.30),transparent_72%),linear-gradient(145deg,rgba(116,35,65,0.50),rgba(61,27,45,0.34))] text-[#f0a0b5] shadow-[0_5px_18px_rgba(125,31,66,0.20),inset_0_1px_0_rgba(255,220,232,0.12)]'
                : 'border-transparent bg-transparent text-[#95838e] hover:border-[rgba(220,165,185,0.10)] hover:bg-[rgba(255,235,242,0.035)] hover:text-[#e0cbd4]'
            }`}
          >
            <Icon
              aria-hidden="true"
              className={`h-[23px] w-[23px] shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                active ? 'scale-[1.04] drop-shadow-[0_0_9px_rgba(218,104,139,0.28)]' : 'group-hover:scale-[1.06]'
              }`}
              strokeWidth={active ? 2.15 : 1.8}
              fill="none"
            />
            {active && (
              <span
                aria-hidden="true"
                className="absolute bottom-[5px] h-[3px] w-3 rounded-full bg-gradient-to-r from-[#a83258] via-[#e17b98] to-[#a83258] shadow-[0_0_9px_rgba(225,123,152,0.55)]"
              />
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
