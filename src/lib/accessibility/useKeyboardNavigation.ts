import { useCallback, useRef, useEffect } from 'react';

interface UseKeyboardNavigationOptions<T extends HTMLElement = HTMLElement> {
  /** Container ref */
  containerRef: React.RefObject<T>;
  /** Items selector within container */
  itemSelector?: string;
  /** Orientation */
  orientation?: 'vertical' | 'horizontal' | 'both';
  /** Whether navigation is enabled */
  enabled?: boolean;
  /** Callback when selection changes */
  onSelectionChange?: (index: number, element: HTMLElement) => void;
  /** Callback when Enter/Space is pressed on selected item */
  onActivate?: (index: number, element: HTMLElement) => void;
  /** Whether to loop navigation */
  loop?: boolean;
  /** Initial selected index */
  initialIndex?: number;
}

/**
 * Keyboard navigation hook for lists, menus, grids.
 * Supports arrow keys, Home/End, and Enter/Space activation.
 */
export function useKeyboardNavigation<T extends HTMLElement = HTMLElement>({
  containerRef,
  itemSelector = '[role="option"], [role="menuitem"], [role="tab"], button, a, [tabindex]:not([tabindex="-1"])',
  orientation = 'vertical',
  enabled = true,
  onSelectionChange,
  onActivate,
  loop = true,
  initialIndex = -1,
}: UseKeyboardNavigationOptions<T>) {
  const selectedIndexRef = useRef(initialIndex);
  const itemsRef = useRef<HTMLElement[]>([]);

  const getItems = useCallback(() => {
    if (!containerRef.current) return [];
    return Array.from(containerRef.current.querySelectorAll<HTMLElement>(itemSelector)).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
    });
  }, [containerRef, itemSelector]);

  const updateItems = useCallback(() => {
    itemsRef.current = getItems();
  }, [getItems]);

  const focusItem = useCallback(
    (index: number) => {
      const items = itemsRef.current;
      if (items.length === 0) return false;

      let newIndex = index;
      if (loop) {
        newIndex = ((index % items.length) + items.length) % items.length;
      } else {
        newIndex = Math.max(0, Math.min(index, items.length - 1));
      }

      const item = items[newIndex];
      if (item) {
        item.focus();
        selectedIndexRef.current = newIndex;
        onSelectionChange?.(newIndex, item);
        return true;
      }
      return false;
    },
    [loop, onSelectionChange]
  );

  const _handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const items = itemsRef.current;
      if (items.length === 0) return;

      let newIndex = selectedIndexRef.current;
      let handled = false;

      switch (event.key) {
        case 'ArrowDown':
          if (orientation === 'vertical' || orientation === 'both') {
            handled = true;
            newIndex = selectedIndexRef.current + 1;
          }
          break;
        case 'ArrowUp':
          if (orientation === 'vertical' || orientation === 'both') {
            handled = true;
            newIndex = selectedIndexRef.current - 1;
          }
          break;
        case 'ArrowRight':
          if (orientation === 'horizontal' || orientation === 'both') {
            handled = true;
            newIndex = selectedIndexRef.current + 1;
          }
          break;
        case 'ArrowLeft':
          if (orientation === 'horizontal' || orientation === 'both') {
            handled = true;
            newIndex = selectedIndexRef.current - 1;
          }
          break;
        case 'Home':
          handled = true;
          newIndex = 0;
          break;
        case 'End':
          handled = true;
          newIndex = items.length - 1;
          break;
        case 'Enter':
        case ' ': {
          handled = true;
          const currentItem = items[selectedIndexRef.current];
          if (currentItem) {
            onActivate?.(selectedIndexRef.current, currentItem);
            currentItem.click();
          }
          break;
        }
        case 'Escape':
          // Let parent handle escape (close modal, etc.)
          break;
        default:
          return;
      }

      if (handled) {
        event.preventDefault();
        if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Escape') {
          focusItem(newIndex);
        }
      }
    },
    [enabled, orientation, loop, focusItem, onActivate]
  );

  // Update items on mount and when container changes
  useEffect(() => {
    updateItems();
    if (initialIndex >= 0 && itemsRef.current.length > 0) {
      focusItem(initialIndex);
    }
  }, [updateItems, initialIndex, focusItem]);

  // Update items when children might have changed
  useEffect(() => {
    const observer = new MutationObserver(() => {
      updateItems();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current, { childList: true, subtree: true });
    }

    return () => observer.disconnect();
  }, [containerRef, updateItems]);

  return {
    selectedIndex: selectedIndexRef.current,
    focusItem,
    focusFirst: () => focusItem(0),
    focusLast: () => focusItem(itemsRef.current.length - 1),
    focusNext: () => focusItem(selectedIndexRef.current + 1),
    focusPrevious: () => focusItem(selectedIndexRef.current - 1),
    items: itemsRef.current,
  };
}

/**
 * Hook for managing focus restoration.
 * Saves focus when element mounts, restores when unmounts.
 */
export function useFocusRestore(enabled = true) {
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    previousActiveElement.current = document.activeElement as HTMLElement;

    return () => {
      if (previousActiveElement.current && document.body.contains(previousActiveElement.current)) {
        requestAnimationFrame(() => {
          previousActiveElement.current?.focus();
        });
      }
    };
  }, [enabled]);

  return previousActiveElement;
}

/**
 * Hook for auto-focusing an element on mount.
 */
export function useAutoFocus<T extends HTMLElement = HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (enabled && ref.current) {
      ref.current.focus();
    }
  }, [enabled]);

  return ref;
}

/**
 * Hook for trapping focus within a container (alternative to FocusTrap component).
 */
export function useFocusTrap(containerRef: React.RefObject<HTMLElement>, active = true) {
  useEffect(() => {
    if (!active || !containerRef.current) return;

    const container = containerRef.current;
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

    const getFocusableElements = () =>
      Array.from(container.querySelectorAll<HTMLElement>(focusableSelectors)).filter((el) => {
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
      });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement as HTMLElement;

      if (event.shiftKey) {
        if (activeElement === firstElement || !container.contains(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        if (activeElement === lastElement || !container.contains(activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Focus first element
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      requestAnimationFrame(() => focusableElements[0].focus());
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, active]);
}

export default useKeyboardNavigation;