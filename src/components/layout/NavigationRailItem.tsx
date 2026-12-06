import React from 'react';
import { NovaTooltip, TOUCH_TARGET } from '../../lib/ui';
import { UnreadBadge } from '../ui/UnreadBadge';
import type { TFunction } from 'i18next';

interface NavigationRailItemProps {
  icon: React.ReactNode;
  activeIcon?: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  badgeCount?: number;
  tooltipLabel?: string;
  ariaLabel?: string;
}

export const NavigationRailItem = React.memo(
  ({
    icon,
    activeIcon,
    label,
    isActive,
    onClick,
    badgeCount,
    tooltipLabel,
    ariaLabel,
  }: NavigationRailItemProps) => {
    const content = (
      <button
        onClick={onClick}
        className={`${TOUCH_TARGET.base} rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
          isActive
            ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
            : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]'
        }`}
        title={label}
        aria-label={ariaLabel ?? label}
      >
        {isActive && activeIcon ? activeIcon : icon}
        {isActive && <span className="absolute inset-0 rounded-2xl bg-[var(--nova-accent-color)]/10" aria-hidden="true" />}
        {badgeCount && badgeCount > 0 && (
          <UnreadBadge count={badgeCount} max={99} size="sm" variant="accent" className="absolute -top-0.5 -right-0.5" animate />
        )}
        {isActive && <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />}
      </button>
    );

    if (tooltipLabel) {
      return <NovaTooltip label={tooltipLabel}>{content}</NovaTooltip>;
    }
    return content;
  }
);

NavigationRailItem.displayName = 'NavigationRailItem';