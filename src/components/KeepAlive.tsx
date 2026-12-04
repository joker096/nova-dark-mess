import React, { useEffect, useRef, useState, useCallback } from 'react';
import { usePrefersReducedMotion } from '../lib/accessibility/useA11y';

export interface KeepAliveProps {
  /** Whether this screen is the one currently on show. */
  active: boolean;
  children: React.ReactNode;
  /** Extra classes for the screen wrapper (usually sizing/layout classes). */
  className?: string;
  /** Animation direction when this screen becomes active: 'enter' | 'exit' | 'none' */
  animation?: 'enter' | 'exit' | 'none';
  /** Called when enter animation completes */
  onEnterComplete?: () => void;
  /** Called when exit animation completes */
  onExitComplete?: () => void;
}

/**
 * Keeps a screen mounted after its first visit and only toggles visibility.
 *
 * Re-mounting a screen is what made tab and chat switches feel slow: ChatScreen
 * and ChannelScreen are thousands of lines with dozens of effects, so every
 * return to them cost a long task plus a full layout pass. A kept-alive screen
 * renders once; afterwards a switch is a style change.
 *
 * A hidden screen is `inert` and `aria-hidden`, so it can neither take focus
 * nor be announced while another screen is showing.
 *
 * While hidden the screen is also *frozen*: its last rendered element is kept
 * and handed back to React unchanged, so an unrelated App state update does
 * not re-render a screen the user cannot see. On reactivation the fresh element
 * is used, which catches the screen up in a single render.
 *
 * Hidden screens are stacked (absolute, inset-0) and merely made invisible
 * rather than `display:none`: their layout stays warm, so showing one again is
 * a paint, not a full relayout of a thousand-node subtree.
 *
 * Slide transitions: when `animation` prop is provided, the component animates
 * enter/exit with a slide-from-right (enter) or slide-to-left (exit) transition.
 */
export function KeepAlive({ 
  active, 
  children, 
  className,
  animation = 'none',
  onEnterComplete,
  onExitComplete,
}: KeepAliveProps) {
  const frozenRef = useRef<React.ReactNode>(children);
  if (active) frozenRef.current = children;
  const content = active ? children : frozenRef.current;

  const prefersReducedMotion = usePrefersReducedMotion();
  const shouldAnimate = animation !== 'none' && !prefersReducedMotion;

  const [isAnimating, setIsAnimating] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Blur any focused element inside before hiding to avoid aria-hidden conflict
  useEffect(() => {
    if (!active && containerRef.current) {
      const focusedEl = containerRef.current.querySelector('[tabindex]:focus, button:focus, input:focus, a:focus, [contenteditable]:focus') as HTMLElement;
      if (focusedEl) {
        focusedEl.blur();
      }
    }
  }, [active]);

  // Handle enter animation
  useEffect(() => {
    if (!active || !shouldAnimate) return;
    
    setIsAnimating(true);
    const timer = setTimeout(() => {
      setIsAnimating(false);
      onEnterComplete?.();
    }, 250); // Match --motion-enter

    return () => clearTimeout(timer);
  }, [active, shouldAnimate, onEnterComplete]);

  // Handle exit animation
  useEffect(() => {
    if (active || !shouldAnimate) {
      setIsExiting(false);
      return;
    }
    
    setIsExiting(true);
    const timer = setTimeout(() => {
      setIsExiting(false);
      onExitComplete?.();
    }, 200); // Match --motion-exit

    return () => clearTimeout(timer);
  }, [active, shouldAnimate, onExitComplete]);

  const getAnimationClasses = useCallback(() => {
    if (!shouldAnimate) return '';
    
    if (active) {
      if (isAnimating) {
        return 'animate-in slide-in-from-right-full duration-[var(--motion-enter)] ease-[var(--ease-decelerate)]';
      }
      return '';
    } else {
      if (isExiting) {
        return 'animate-out slide-out-to-left-full duration-[var(--motion-exit)] ease-[var(--ease-standard)]';
      }
      return 'pointer-events-none invisible';
    }
  }, [active, shouldAnimate, isAnimating, isExiting]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        visibility: active || isExiting ? 'visible' : 'hidden',
        pointerEvents: active ? undefined : 'none',
      }}
      aria-hidden={active ? undefined : true}
      inert={active ? undefined : true}
      data-keepalive={active ? 'active' : isExiting ? 'exiting' : 'hidden'}
    >
      <div
        className={`${getAnimationClasses()} w-full h-full flex flex-col will-change-transform will-change-opacity`}
        style={{ 
          transformOrigin: 'center center',
          backfaceVisibility: 'hidden',
        }}
      >
        {content}
      </div>
    </div>
  );
}

/**
 * Remembers every screen that has been visited, in visit order, and always
 * includes the currently active one so its first frame renders immediately
 * instead of waiting for an effect to update the list.
 */
export function useSeenScreens<T extends string>(active: T, initial: T[] = []): T[] {
  const [seen, setSeen] = useState<T[]>(() =>
    initial.includes(active) ? initial : [...initial, active],
  );

  const effective = seen.includes(active) ? seen : [...seen, active];

  useEffect(() => {
    if (seen.includes(active)) return;
    setSeen((previous) =>
      previous.includes(active) ? previous : [...previous, active],
    );
  }, [active, seen]);

  return effective;
}
