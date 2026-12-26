import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface ComposerActionTransitionProps {
  mode: 'voice' | 'send';
  children: ReactNode;
}

/**
 * Keeps the composer action in one anchored slot while switching between
 * voice recording and sending. The child action remains responsible for
 * its existing input, pointer and accessibility behavior.
 */
export function ComposerActionTransition({
  mode,
  children,
}: ComposerActionTransitionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={mode}
        data-testid="composer-action-transition"
        data-mode={mode}
        data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9, y: 3 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.92, y: -2, pointerEvents: "none" }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 560, damping: 38, mass: 0.48 }
        }
        className="relative shrink-0"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
