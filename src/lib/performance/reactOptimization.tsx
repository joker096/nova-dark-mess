/**
 * React Rendering Optimization Utilities
 *
 * Provides:
 * - Memoized component wrappers
 * - Stable callback/ref factories
 * - Custom comparison functions
 * - Render profiling helpers
 * - Virtualized list integration
 */

import React, { 
  memo, 
  useMemo, 
  useCallback, 
  useRef, 
  useEffect, 
  useState,
  type ComponentType,
  type ReactElement,
  type MemoExoticComponent,
} from 'react';

/**
 * Creates a memoized component with custom comparison
 */
export function createMemoComponent<T extends React.ComponentType<any>>(
  Component: T,
  arePropsEqual?: (prev: React.ComponentProps<T>, next: React.ComponentProps<T>) => boolean
): MemoExoticComponent<T> {
  return (memo as any)(Component, arePropsEqual) as MemoExoticComponent<T>;
}

/**
 * Shallow compare props (default React.memo behavior)
 */
export function shallowEqual<T extends object>(prev: T, next: T): boolean {
  const prevKeys = Object.keys(prev);
  const nextKeys = Object.keys(next);
  
  if (prevKeys.length !== nextKeys.length) return false;
  
  for (const key of prevKeys) {
    if (!nextKeys.includes(key)) return false;
    if (!Object.is((prev as any)[key], (next as any)[key])) return false;
  }
  
  return true;
}

/**
 * Deep compare props (use sparingly - expensive)
 */
export function deepEqual<T>(prev: T, next: T): boolean {
  return JSON.stringify(prev) === JSON.stringify(next);
}

/**
 * Custom comparison for common prop types
 */
export function createPropsComparator<T extends Record<string, any>>(
  comparators: Partial<Record<keyof T, (a: any, b: any) => boolean>>
): (prev: T, next: T) => boolean {
  return (prev, next) => {
    const allKeys = new Set([...Object.keys(prev), ...Object.keys(next)]);
    
    for (const key of allKeys) {
      const prevVal = prev[key];
      const nextVal = next[key];
      
      if (Object.is(prevVal, nextVal)) continue;
      
      const comparator = comparators[key as keyof T];
      if (comparator) {
        if (!comparator(prevVal, nextVal)) return false;
      } else if (!Object.is(prevVal, nextVal)) {
        return false;
      }
    }
    
    return true;
  };
}

/**
 * Stable callback factory - returns same function reference across renders
 * unless dependencies change
 */
export function useStableCallback<T extends (...args: any[]) => any>(
  callback: T,
  deps: React.DependencyList
): T {
  const ref = useRef(callback);
  const depsRef = useRef(deps);
  
  // Check if deps changed
  let depsChanged = deps.length !== depsRef.current.length;
  if (!depsChanged) {
    for (let i = 0; i < deps.length; i++) {
      if (!Object.is(deps[i], depsRef.current[i])) {
        depsChanged = true;
        break;
      }
    }
  }
  
  if (depsChanged) {
    ref.current = callback;
    depsRef.current = deps;
  }
  
  return useCallback(ref.current, deps);
}

/**
 * Stable ref factory - returns same ref object across renders
 */
export function useStableRef<T>(initialValue: T): React.MutableRefObject<T> {
  const ref = useRef(initialValue);
  return ref;
}

/**
 * Memoized computed value with custom equality check
 */
export function useMemoized<T>(
  factory: () => T,
  deps: React.DependencyList,
  isEqual?: (a: T, b: T) => boolean
): T {
  const ref = useRef<{ value: T; deps: React.DependencyList } | null>(null);
  
  if (!ref.current || deps.length !== ref.current.deps.length) {
    ref.current = { value: factory(), deps };
    return ref.current.value;
  }
  
  let depsChanged = false;
  for (let i = 0; i < deps.length; i++) {
    if (!Object.is(deps[i], ref.current.deps[i])) {
      depsChanged = true;
      break;
    }
  }
  
  if (depsChanged) {
    const newValue = factory();
    if (isEqual && ref.current.value !== undefined && isEqual(ref.current.value, newValue)) {
      // Value hasn't meaningfully changed
      return ref.current.value;
    }
    ref.current = { value: newValue, deps };
    return newValue;
  }
  
  return ref.current.value;
}

/**
 * Debounced state - delays state updates
 */
export function useDebouncedState<T>(
  initialValue: T | (() => T),
  delay: number
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value, delay]);
  
  return [debouncedValue, setValue];
}

/**
 * Throttled state - limits state update frequency
 */
export function useThrottledState<T>(
  initialValue: T | (() => T),
  limit: number
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState(initialValue);
  const [throttledValue, setThrottledValue] = useState(value);
  const lastUpdateRef = useRef(0);
  const pendingValueRef = useRef<T | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  
  const setThrottled = useCallback((newValue: React.SetStateAction<T>) => {
    const nextValue = newValue instanceof Function ? newValue(value) : newValue;
    pendingValueRef.current = nextValue;
    
    const now = Date.now();
    const timeSinceLastUpdate = now - lastUpdateRef.current;
    
    if (timeSinceLastUpdate >= limit) {
      lastUpdateRef.current = now;
      setThrottledValue(nextValue);
      setValue(nextValue);
    } else {
      setValue(nextValue);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (pendingValueRef.current !== null) {
          lastUpdateRef.current = Date.now();
          setThrottledValue(pendingValueRef.current);
          pendingValueRef.current = null;
        }
      }, limit - timeSinceLastUpdate);
    }
  }, [limit, value]);
  
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  
  return [throttledValue, setThrottled];
}

/**
 * Virtualized list item wrapper for stable keys
 */
export interface VirtualizedItemProps<T> {
  item: T;
  index: number;
  renderItem: (item: T, index: number) => ReactElement;
  getItemKey: (item: T, index: number) => string;
}

export function VirtualizedItem<T>({
  item,
  index,
  renderItem,
  getItemKey,
}: VirtualizedItemProps<T>) {
  const key = useMemo(() => getItemKey(item, index), [item, index, getItemKey]);
  const element = useMemo(() => renderItem(item, index), [item, index, renderItem]);
  
  return (
    <div 
      key={key} 
      style={{ contain: 'strict' }} 
      data-virtualized-index={index}
    >
      {element}
    </div>
  );
}

/**
 * Intersection Observer hook for lazy loading
 */
export function useIntersectionObserver(
  options: IntersectionObserverInit = {}
): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);
  
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setIsIntersecting(true);
      return;
    }
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
      },
      { rootMargin: '100px', threshold: 0.01, ...options }
    );
    
    observer.observe(element);
    return () => observer.disconnect();
  }, [options.rootMargin, options.threshold]);
  
  return [ref, isIntersecting];
}

/**
 * Render profiler component (development only)
 */
export function RenderProfiler<P extends object>(
  WrappedComponent: ComponentType<P>,
  name: string
): ComponentType<P> {
  const displayName = `RenderProfiler(${name})`;
  
  const ProfiledComponent: ComponentType<P> = (props) => {
    const renderCount = useRef(0);
    const lastProps = useRef<P | null>(null);
    
    renderCount.current++;
    
    if (process.env.NODE_ENV === 'development') {
      console.debug(
        `[RenderProfiler] ${name} rendered ${renderCount.current} times`,
        { 
          prevProps: lastProps.current, 
          nextProps: props,
          changed: lastProps.current 
            ? Object.keys(props).filter(key => !Object.is((props as any)[key], (lastProps.current as any)[key]))
            : 'initial'
        }
      );
    }
    
    lastProps.current = props;
    
    return <WrappedComponent {...props} />;
  };
  
  ProfiledComponent.displayName = displayName;
  
  return ProfiledComponent;
}

/**
 * Skip render if props are equal (similar to React.memo but with more control)
 */
export function useSkipRender<T extends object>(
  prevProps: T | null,
  nextProps: T,
  customEqual?: (a: T, b: T) => boolean
): boolean {
  if (!prevProps) return false;
  
  if (customEqual) return customEqual(prevProps, nextProps);
  
  return shallowEqual(prevProps, nextProps);
}

/**
 * Create a stable event handler that doesn't cause re-renders
 */
export function createStableHandler<T extends (...args: any[]) => any>(
  handler: T,
  deps: React.DependencyList = []
): T {
  const handlerRef = useRef(handler);
  const depsRef = useRef(deps);
  
  // Update ref when deps change
  useEffect(() => {
    handlerRef.current = handler;
    depsRef.current = deps;
  }, deps);
  
  return useCallback(
    ((...args: any[]) => handlerRef.current(...args)) as T,
    []
  );
}

/**
 * Batch multiple state updates
 */
export function useBatchedState<T>(
  initialValue: T
): [T, (updater: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState(initialValue);
  const pendingRef = useRef<Array<T | ((prev: T) => T)>>([]);
  const scheduledRef = useRef(false);
  
  const setBatched = useCallback((updater: T | ((prev: T) => T)) => {
    pendingRef.current.push(updater);
    
    if (!scheduledRef.current) {
      scheduledRef.current = true;
      Promise.resolve().then(() => {
        scheduledRef.current = false;
        const pending = pendingRef.current;
        pendingRef.current = [];
        
        setValue((prev) => {
          let result = prev;
          for (const updater of pending) {
            result = updater instanceof Function ? updater(result) : updater;
          }
          return result;
        });
      });
    }
  }, []);
  
  return [value, setBatched];
}

/**
 * Memoized selector for derived state
 */
export function createSelector<T, R>(
  selector: (state: T) => R,
  equalityFn: (a: R, b: R) => boolean = Object.is
): (state: T) => R {
  let lastState: T | null = null;
  let lastResult: R | null = null;
  
  return (state: T) => {
    if (lastState !== null && Object.is(lastState, state)) {
      return lastResult!;
    }
    
    const result = selector(state);
    
    if (lastResult !== null && equalityFn(lastResult, result)) {
      return lastResult;
    }
    
    lastState = state;
    lastResult = result;
    return result;
  };
}

/**
 * Lazy initializer for expensive initial state
 */
export function useLazyInitialState<T>(
  initializer: () => T
): T {
  const initialized = useRef(false);
  const stateRef = useRef<T | null>(null);
  
  if (!initialized.current) {
    stateRef.current = initializer();
    initialized.current = true;
  }
  
  return stateRef.current!;
}

/**
 * Optimized context provider that only re-renders consumers when value changes
 */
export function createOptimizedContext<T>(defaultValue: T) {
  const Context = React.createContext<T>(defaultValue);
  
  const Provider: React.FC<{ value: T; children: React.ReactNode }> = ({ 
    value, 
    children 
  }) => {
    const valueRef = useRef(value);
    
    // Only update context if value actually changed
    if (!Object.is(valueRef.current, value)) {
      valueRef.current = value;
    }
    
    return (
      <Context.Provider value={valueRef.current}>
        {children}
      </Context.Provider>
    );
  };
  
  const useContext = () => React.useContext(Context);
  
  return { Provider, useContext, Context };
}

/**
 * Hook to measure render time (development only)
 */
export function useRenderTimer(name: string): () => void {
  const startRef = useRef<number>(0);
  
  if (process.env.NODE_ENV === 'development') {
    startRef.current = performance.now();
    
    useEffect(() => {
      const duration = performance.now() - startRef.current;
      if (duration > 16) { // Log only slow renders (>1 frame)
        console.warn(`[RenderTimer] ${name} took ${duration.toFixed(2)}ms`);
      }
    });
  }
  
  return () => {
    if (process.env.NODE_ENV === 'development') {
      const duration = performance.now() - startRef.current;
      console.debug(`[RenderTimer] ${name} total: ${duration.toFixed(2)}ms`);
    }
  };
}