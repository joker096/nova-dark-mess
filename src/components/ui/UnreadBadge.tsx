import React from 'react';
import { NOVA_TOUCH_TARGET } from '../lib/ui/designTokens';

interface UnreadBadgeProps {
  count: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'danger' | 'accent' | 'success';
  className?: string;
  animate?: boolean;
}

const sizeClasses = {
  sm: 'min-w-[1.125rem] h-[1.125rem] px-1 text-[10px]',
  md: 'min-w-[1.25rem] h-5 px-1.5 nova-caption',
  lg: 'min-w-[1.5rem] h-6 px-2 text-sm',
};

const variantClasses = {
  default: 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]',
  danger: 'bg-red-500 text-white',
  accent: 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30',
  success: 'bg-emerald-500 text-white',
};

export const UnreadBadge = React.memo(
  ({
    count,
    max = 99,
    size = 'md',
    variant = 'default',
    className = '',
    animate = true,
  }: UnreadBadgeProps) => {
    if (count <= 0) return null;

    const displayCount = count > max ? `${max}+` : count.toString();

    return (
      <span
        className={`
          inline-flex items-center justify-center rounded-full font-bold
          ${sizeClasses[size]}
          ${variantClasses[variant]}
          ${animate ? 'animate-badge-pulse' : ''}
          ${className}
        `}
        aria-label={`${count} unread messages`}
        role="status"
      >
        {displayCount}
      </span>
    );
  }
);

UnreadBadge.displayName = 'UnreadBadge';