import { forwardRef, useState, useEffect } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { formatCount } from './formatCount';
import { haptics } from './haptics';

export interface NovaReactionPillProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Single emoji shown before the counter. */
  emoji: string;
  count: number;
  /** Marks the pill as reacted by the current user. */
  selected?: boolean;
  className?: string;
  /** Haptic type on press. Default: 'light' */
  haptic?: keyof typeof haptics;
}

/**
 * One reaction chip, shared by chat messages and channel posts.
 *
 * Selected pills use the accent token, so a reaction never needs its own color.
 */
export const NovaReactionPill = forwardRef<HTMLButtonElement, NovaReactionPillProps>(
  function NovaReactionPill(
    { emoji, count, selected = false, className = '', type = 'button', haptic = 'light', ...rest },
    ref,
  ) {
    const [displayCount, setDisplayCount] = useState(count);

    // Animate count changes with a tween
    useEffect(() => {
      if (displayCount !== count) {
        const start = displayCount;
        const end = count;
        const duration = 300;
        const startTime = Date.now();

        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          // Ease-out cubic
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplayCount(Math.round(start + (end - start) * eased));
          if (progress < 1) {
            requestAnimationFrame(animate);
          }
        };
        animate();
      }
    }, [count, displayCount]);

    const handlePress = () => {
      haptics[haptic]?.();
    };

    return (
      <button
        {...rest}
        ref={ref}
        type={type}
        aria-pressed={selected}
        onMouseDown={handlePress}
        onTouchStart={handlePress}
        className={[
          'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-[transform,background-color,border-color] duration-[var(--motion-fast)] ease-[var(--ease-spring)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]',
          'active:scale-95 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed',
          selected
            ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/20 font-semibold text-[var(--nova-text-on-accent)]'
            : 'border-[var(--nova-border-strong)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-hover)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="text-[13px] leading-none" aria-hidden="true">
          {emoji}
        </span>
        <span className="text-[11px] font-medium tabular-nums">{formatCount(displayCount)}</span>
      </button>
    );
  },
);