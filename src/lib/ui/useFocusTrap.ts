import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Keeps Tab focus inside the dialog and closes it on Escape. */
const trapStack: symbol[] = [];
const trapContainers = new Map<symbol, HTMLElement>();
let originalBodyOverflow: string | null = null;

export function useFocusTrap<T extends HTMLElement>(
  active: boolean,
  onEscape?: () => void
) {
  const ref = useRef<T>(null);
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!active) return;
    const container = ref.current;
    if (!container) return;

    const id = Symbol('focus-trap');
    if (trapStack.length === 0) {
      originalBodyOverflow = document.body.style.overflow;
    }
    trapStack.push(id);
    trapContainers.set(id, container);
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusable = () => {
      const visible = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      return visible.length > 0 ? visible : Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    };

    // Do not move focus that is already inside the dialog (for example when
    // the dialog mounted asynchronously and the user focused a control first).
    if (!container.contains(document.activeElement)) {
      const initial = focusable()[0] ?? container;
      initial.focus({ preventScroll: true });
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (trapStack[trapStack.length - 1] !== id) return;

      if (event.key === 'Escape' && onEscapeRef.current) {
        event.preventDefault();
        event.stopPropagation();
        onEscapeRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;

      if (!container.contains(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && (current === first || current === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      const wasTopTrap = trapStack[trapStack.length - 1] === id;
      const index = trapStack.lastIndexOf(id);
      if (index !== -1) trapStack.splice(index, 1);
      trapContainers.delete(id);

      const nextTopContainer = trapContainers.get(trapStack[trapStack.length - 1]);
      if (nextTopContainer) {
        if (!previous?.isConnected || !nextTopContainer.contains(previous)) {
          const nextFocusTarget =
            nextTopContainer.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? nextTopContainer;
          nextFocusTarget.focus({ preventScroll: true });
        } else if (wasTopTrap) {
          previous.focus({ preventScroll: true });
        }
      } else {
        if (previous?.isConnected) previous.focus({ preventScroll: true });
        document.body.style.overflow = originalBodyOverflow ?? '';
        originalBodyOverflow = null;
      }
    };
  }, [active]);

  return ref;
}
