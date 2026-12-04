import { useRef, useState, useCallback, useEffect } from 'react';
import type { MouseEvent, TouchEvent } from 'react';

interface RippleProps {
  children: React.ReactNode;
  color?: string;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onTouchStart?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEnd?: (e: React.TouchEvent<HTMLDivElement>) => void;
  disabled?: boolean;
  /** Ripple duration in ms */
  duration?: number;
  /** Ripple opacity */
  opacity?: number;
  /** Whether to center the ripple (for buttons) */
  centered?: boolean;
}

const DEFAULT_DURATION = 400;
const DEFAULT_OPACITY = 0.15;

export function Ripple({
  children,
  color = 'currentColor',
  className = '',
  onClick,
  onTouchStart,
  onTouchEnd,
  disabled = false,
  duration = DEFAULT_DURATION,
  opacity = DEFAULT_OPACITY,
  centered = false,
}: RippleProps) {
  const [ripples, setRipples] = useState<Array<{
    x: number;
    y: number;
    size: number;
    key: number;
  }>>([]);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const rippleKeyRef = useRef(0);

  const createRipple = useCallback(
    (x: number, y: number) => {
      if (disabled) return;
      
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const rippleX = centered ? rect.width / 2 : x - rect.left;
      const rippleY = centered ? rect.height / 2 : y - rect.top;

      const key = rippleKeyRef.current++;
      
      setRipples((prev) => [
        ...prev,
        { x: rippleX, y: rippleY, size, key },
      ]);

      // Clean up after animation
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.key !== key));
      }, duration);
    },
    [disabled, duration, centered]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (disabled || e.button !== 0) return;
      createRipple(e.clientX, e.clientY);
    },
    [createRipple, disabled]
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (disabled) return;
      const touch = e.touches[0];
      createRipple(touch.clientX, touch.clientY);
      onTouchStart?.(e);
    },
    [createRipple, disabled, onTouchStart]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      onTouchEnd?.(e);
    },
    [onTouchEnd]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!disabled) onClick?.(e);
    },
    [disabled, onClick]
  );

  return (
    <div
      ref={containerRef}
      className={[
        'relative overflow-hidden',
        className,
      ].join(' ')}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleClick}
      style={{ touchAction: 'manipulation' as const }}
    >
      {children}
      {ripples.map((ripple) => (
        <span
          key={ripple.key}
          className="absolute rounded-full pointer-events-none animate-ripple"
          style={{
            left: ripple.x - ripple.size / 2,
            top: ripple.y - ripple.size / 2,
            width: ripple.size,
            height: ripple.size,
            backgroundColor: color,
            opacity,
            transform: 'scale(0)',
            animationDuration: `${duration}ms`,
            animationTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        />
      ))}
    </div>
  );
}

/**
 * Hook to add ripple effect to any element
 */
export function useRipple(options: {
  color?: string;
  duration?: number;
  opacity?: number;
  centered?: boolean;
  disabled?: boolean;
} = {}) {
  const [ripples, setRipples] = useState<Array<{
    x: number;
    y: number;
    size: number;
    key: number;
  }>>([]);
  
  const rippleKeyRef = useRef(0);
  const elementRef = useRef<HTMLElement>(null);

  const triggerRipple = useCallback(
    (x: number, y: number) => {
      if (options.disabled) return;
      const element = elementRef.current;
      if (!element) return;

      const rect = element.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const rippleX = options.centered ? rect.width / 2 : x - rect.left;
      const rippleY = options.centered ? rect.height / 2 : y - rect.top;

      const key = rippleKeyRef.current++;
      
      setRipples((prev) => [
        ...prev,
        { x: rippleX, y: rippleY, size, key },
      ]);

      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.key !== key));
      }, options.duration ?? 400);
    }, [options]);

  return {
    ref: elementRef,
    ripples,
    triggerRipple,
  };
}

/**
 * CSS-in-JS styles for ripple animation (inject once)
 */
export const rippleStyles = `
@keyframes ripple {
  0% {
    transform: scale(0);
    opacity: var(--ripple-opacity, 0.15);
  }
  100% {
    transform: scale(1);
    opacity: 0;
  }
}

.animate-ripple {
  animation: ripple var(--ripple-duration, 400ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
`;

// Export default for convenience
export default Ripple;