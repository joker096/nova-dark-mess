import { useCallback, useEffect, useRef } from 'react';

/**
 * Owns timeout handles created by one mounted component and guarantees that
 * pending callbacks are cancelled when the component unmounts.
 */
export function useManagedTimeouts() {
  const handlesRef = useRef<Set<number>>(new Set());

  const scheduleTimeout = useCallback((callback: () => void, delay: number) => {
    const handle = window.setTimeout(() => {
      handlesRef.current.delete(handle);
      callback();
    }, delay);
    handlesRef.current.add(handle);
    return handle;
  }, []);

  const cancelScheduledTimeout = useCallback((handle: number | null | undefined) => {
    if (handle == null) return;
    window.clearTimeout(handle);
    handlesRef.current.delete(handle);
  }, []);

  useEffect(() => () => {
    handlesRef.current.forEach((handle) => window.clearTimeout(handle));
    handlesRef.current.clear();
  }, []);

  return { scheduleTimeout, cancelScheduledTimeout };
}
