/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useManagedTimeouts } from './useManagedTimeouts';

describe('useManagedTimeouts', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs a scheduled callback once and allows cancellation', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useManagedTimeouts());
    const callback = vi.fn();
    let cancelled: number | undefined;

    act(() => {
      result.current.scheduleTimeout(callback, 100);
      cancelled = result.current.scheduleTimeout(callback, 200);
      result.current.cancelScheduledTimeout(cancelled);
    });

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(callback).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('cancels all pending callbacks on unmount', () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useManagedTimeouts());
    const callback = vi.fn();

    act(() => {
      result.current.scheduleTimeout(callback, 100);
      result.current.scheduleTimeout(callback, 200);
    });

    unmount();
    act(() => {
      vi.runOnlyPendingTimers();
    });
    expect(callback).not.toHaveBeenCalled();
  });
});
