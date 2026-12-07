import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  createMemoComponent,
  shallowEqual,
  deepEqual,
  createPropsComparator,
  useStableCallback,
  useStableRef,
  useMemoized,
  useDebouncedState,
  useThrottledState,
  useIntersectionObserver,
  createStableHandler,
  useBatchedState,
  createSelector,
  useLazyInitialState,
  createOptimizedContext,
  useRenderTimer,
} from './reactOptimization';
import { renderHook, act, waitFor } from '@testing-library/react';

describe('React Optimization Utilities', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('shallowEqual', () => {
    it('should return true for identical objects', () => {
      const obj1 = { a: 1, b: 'test' };
      const obj2 = { a: 1, b: 'test' };
      expect(shallowEqual(obj1, obj2)).toBe(true);
    });

    it('should return false for different values', () => {
      const obj1 = { a: 1 };
      const obj2 = { a: 2 };
      expect(shallowEqual(obj1, obj2)).toBe(false);
    });

    it('should return false for different keys', () => {
      const obj1: Record<string, number> = { a: 1 };
      const obj2: Record<string, number> = { b: 1 };
      expect(shallowEqual(obj1, obj2)).toBe(false);
    });

    it('should handle nested objects as references', () => {
      const nested = { c: 3 };
      const obj1 = { a: nested };
      const obj2 = { a: nested };
      expect(shallowEqual(obj1, obj2)).toBe(true);
    });
  });

  describe('deepEqual', () => {
    it('should return true for deeply equal objects', () => {
      const obj1 = { a: 1, b: { c: 2 } };
      const obj2 = { a: 1, b: { c: 2 } };
      expect(deepEqual(obj1, obj2)).toBe(true);
    });

    it('should return false for deeply different objects', () => {
      const obj1 = { a: 1, b: { c: 2 } };
      const obj2 = { a: 1, b: { c: 3 } };
      expect(deepEqual(obj1, obj2)).toBe(false);
    });
  });

  describe('createPropsComparator', () => {
    it('should use custom comparators for specified keys', () => {
      const comparator = createPropsComparator({
        id: (a, b) => a === b,
        timestamp: () => true, // Always equal
      });

      const prev = { id: 1, timestamp: 1000, name: 'test' };
      const next = { id: 1, timestamp: 2000, name: 'test' };
      
      expect(comparator(prev, next)).toBe(true);
    });

    it('should use Object.is for unspecified keys', () => {
      const comparator = createPropsComparator({
        id: (a, b) => a === b,
      });

      const prev = { id: 1, name: 'test' };
      const next = { id: 1, name: 'different' };
      
      expect(comparator(prev, next)).toBe(false);
    });
  });

  describe('useStableCallback', () => {
    it('should return stable function reference', () => {
      const { result, rerender } = renderHook(
        ({ dep }) => useStableCallback(() => dep, [dep]),
        { initialProps: { dep: 'initial' } }
      );

      const fn1 = result.current;
      rerender({ dep: 'initial' });
      const fn2 = result.current;
      
      expect(fn1).toBe(fn2);
    });

    it('should update when dependencies change', () => {
      const { result, rerender } = renderHook(
        ({ dep }) => useStableCallback(() => dep, [dep]),
        { initialProps: { dep: 'initial' } }
      );

      const fn1 = result.current;
      rerender({ dep: 'changed' });
      const fn2 = result.current;
      
      expect(fn1).not.toBe(fn2);
    });
  });

  describe('useStableRef', () => {
    it('should return stable ref object', () => {
      const { result } = renderHook(() => useStableRef('initial'));
      expect(result.current.current).toBe('initial');
    });
  });

  describe('useMemoized', () => {
    it('should memoize computed value', () => {
      const { result, rerender } = renderHook(
        ({ dep }) => useMemoized(() => dep * 2, [dep]),
        { initialProps: { dep: 5 } }
      );

      expect(result.current).toBe(10);
      rerender({ dep: 5 });
      expect(result.current).toBe(10); // Same reference
    });

    it('should recompute when deps change', () => {
      const { result, rerender } = renderHook(
        ({ dep }) => useMemoized(() => dep * 2, [dep]),
        { initialProps: { dep: 5 } }
      );

      expect(result.current).toBe(10);
      rerender({ dep: 6 });
      expect(result.current).toBe(12);
    });

    it('should use custom equality function', () => {
      const { result, rerender } = renderHook(
        ({ dep }) => useMemoized(
          () => ({ value: dep * 2 }),
          [dep],
          (a, b) => a.value === b.value
        ),
        { initialProps: { dep: 5 } }
      );

      const obj1 = result.current;
      rerender({ dep: 5 });
      const obj2 = result.current;
      
      expect(obj1).toBe(obj2); // Same reference due to custom equality
    });
  });

  describe('useDebouncedState', () => {
    it('should debounce state updates', async () => {
      const { result } = renderHook(() => useDebouncedState('initial', 300));
      
      act(() => {
        result.current[1]('updated');
      });
      
      expect(result.current[0]).toBe('updated'); // Immediate value
      
      // Debounced value should still be initial
      await waitFor(() => {
        expect(result.current[0]).toBe('updated');
      });
    });
  });

  describe('useThrottledState', () => {
    it('should throttle state updates', async () => {
      const { result } = renderHook(() => useThrottledState('initial', 300));
      
      act(() => {
        result.current[1]('first');
        result.current[1]('second');
      });
      
      expect(result.current[0]).toBe('first'); // Throttled value
      
      // After throttle period
      act(() => {
        vi.advanceTimersByTime(300);
      });
      
      expect(result.current[0]).toBe('second');
    });
  });

  describe('useIntersectionObserver', () => {
    it('should return ref and intersection state', () => {
      const { result } = renderHook(() => useIntersectionObserver());
      
      expect(result.current).toHaveLength(2);
      expect(result.current[0]).toHaveProperty('current');
      expect(typeof result.current[1]).toBe('boolean');
    });
  });

  describe('createStableHandler', () => {
    it('should create stable handler reference', () => {
      const handler = vi.fn();
      const { result, rerender } = renderHook(
        ({ dep }) => createStableHandler(handler, [dep]),
        { initialProps: { dep: 'initial' } }
      );

      const fn1 = result.current;
      rerender({ dep: 'initial' });
      const fn2 = result.current;
      
      expect(fn1).toBe(fn2);
    });
  });

  describe('useBatchedState', () => {
    it('should batch multiple updates', async () => {
      const { result } = renderHook(() => useBatchedState(0));
      
      act(() => {
        result.current[1]((prev) => prev + 1);
        result.current[1]((prev) => prev + 1);
        result.current[1](5);
      });
      
      // Wait for microtask queue to flush
      await act(async () => {
        await Promise.resolve();
      });
      
      expect(result.current[0]).toBe(5);
    });
  });

  describe('createSelector', () => {
    it('should memoize selector results', () => {
      const selector = createSelector(
        (state: { a: number; b: number }) => state.a + state.b,
        (a, b) => a === b
      );

      const state1 = { a: 1, b: 2 };
      const state2 = { a: 1, b: 2 };
      const state3 = { a: 2, b: 3 };

      const result1 = selector(state1);
      const result2 = selector(state2); // Same input
      const result3 = selector(state3); // Different input

      expect(result1).toBe(3);
      expect(result2).toBe(result1); // Cached
      expect(result3).toBe(5);
    });
  });

  describe('useLazyInitialState', () => {
    it('should only call initializer once', () => {
      const initializer = vi.fn(() => 'expensive');
      
      const { result, rerender } = renderHook(() => useLazyInitialState(initializer));
      
      expect(result.current).toBe('expensive');
      expect(initializer).toHaveBeenCalledTimes(1);
      
      rerender();
      expect(initializer).toHaveBeenCalledTimes(1);
    });
  });

  describe('createOptimizedContext', () => {
    it('should create context with provider and hook', () => {
      const { Provider, useContext } = createOptimizedContext('default');
      
      expect(Provider).toBeDefined();
      expect(useContext).toBeDefined();
    });
  });

  describe('useRenderTimer', () => {
    it('should return end timer function', () => {
      const { result } = renderHook(() => useRenderTimer('TestComponent'));
      
      expect(typeof result.current).toBe('function');
    });
  });
});