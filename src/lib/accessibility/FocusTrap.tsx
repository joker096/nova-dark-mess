import React, { useEffect, useRef, useCallback } from 'react';

interface FocusTrapProps {
  /** Whether the focus trap is active */
  active?: boolean;
  /** Callback when focus trap activates */
  onActivate?: () => void;
  /** Callback when focus trap deactivates */
  onDeactivate?: () => void;
  /** Whether to focus the first focusable element on mount */
  autoFocus?: boolean;
  /** Whether to restore focus to the element that had focus before trap */
  restoreFocus?: boolean;
  /** Children to render - must be a single element that will receive the ref */
  children: React.ReactElement;
}

/**
 * FocusTrap - Traps focus within a container for accessibility.
 * Essential for modals, dialogs, and drawers.
 * Children must be a single element (not a fragment) that will receive the focus trap ref.
 */
export const FocusTrap: React.FC<FocusTrapProps> = ({
  active = true,
  onActivate,
  onDeactivate,
  autoFocus = true,
  restoreFocus = true,
  children,
}) => {
  const containerRef = useRef<HTMLElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const focusableElementsRef = useRef<HTMLElement[]>([]);

  const getFocusableElements = useCallback(() => {
    if (!containerRef.current) return [];
    const focusableSelectors = [
      'button:not([disabled]):not([aria-hidden="true"])',
      '[href]:not([aria-hidden="true"])',
      'input:not([disabled]):not([type="hidden"]):not([aria-hidden="true"])',
      'select:not([disabled]):not([aria-hidden="true"])',
      'textarea:not([disabled]):not([aria-hidden="true"])',
      '[tabindex]:not([tabindex="-1"]):not([aria-hidden="true"])',
      '[role="button"]:not([aria-disabled="true"]):not([aria-hidden="true"])',
      '[role="menuitem"]:not([aria-disabled="true"]):not([aria-hidden="true"])',
      '[role="tab"]:not([aria-disabled="true"]):not([aria-hidden="true"])',
      '[role="option"]:not([aria-disabled="true"]):not([aria-hidden="true"])',
    ].join(', ');

    return Array.from(
      containerRef.current.querySelectorAll<HTMLElement>(focusableSelectors)
    ).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
    });
  }, []);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!active || event.key !== 'Tab') return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement as HTMLElement;

      if (event.shiftKey) {
        // Shift + Tab: moving backwards
        if (activeElement === firstElement || !containerRef.current?.contains(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: moving forwards
        if (activeElement === lastElement || !containerRef.current?.contains(activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    },
    [active, getFocusableElements]
  );

  useEffect(() => {
    if (!active) return;

    // Store the previously focused element
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Get focusable elements
    focusableElementsRef.current = getFocusableElements();

    // Focus first element if autoFocus
    if (autoFocus && focusableElementsRef.current.length > 0) {
      // Small delay to ensure DOM is ready
      requestAnimationFrame(() => {
        focusableElementsRef.current[0]?.focus();
      });
    }

    onActivate?.();

    // Add keydown listener
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (restoreFocus && previousActiveElement.current) {
        // Restore focus to previous element
        requestAnimationFrame(() => {
          previousActiveElement.current?.focus();
        });
      }
      onDeactivate?.();
    };
  }, [active, autoFocus, restoreFocus, getFocusableElements, handleKeyDown, onActivate, onDeactivate]);

  // Update focusable elements when children change
  useEffect(() => {
    if (active) {
      focusableElementsRef.current = getFocusableElements();
    }
  }, [active, children, getFocusableElements]);

  // Clone the child element and inject the ref
  if (!React.isValidElement(children)) {
    throw new Error('FocusTrap children must be a single React element');
  }

  return React.cloneElement(children, {
    ref: containerRef,
  } as React.Attributes);
};

export default FocusTrap;