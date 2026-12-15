import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useMediaZoom } from './useMediaZoom';

describe('useMediaZoom', () => {
  it('toggles between fit and 2x zoom on double click', () => {
    const { result } = renderHook(() => useMediaZoom({ enabled: true }));

    act(() => result.current.handleZoomDoubleClick());
    expect(result.current.zoom).toEqual({ scale: 2, x: 0, y: 0 });

    act(() => result.current.handleZoomDoubleClick());
    expect(result.current.zoom).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it('clamps toolbar zoom to the supported 1x–4x range in quarter steps', () => {
    const { result } = renderHook(() => useMediaZoom({ enabled: true }));

    act(() => result.current.setZoomScale(8));
    expect(result.current.zoom.scale).toBe(4);

    act(() => result.current.setZoomScale(0.2));
    expect(result.current.zoom).toEqual({ scale: 1, x: 0, y: 0 });

    act(() => result.current.setZoomScale(2.37));
    expect(result.current.zoom.scale).toBe(2.25);
  });

  it('resets zoom when switching from a photo to a video', () => {
    const { result, rerender } = renderHook(({ enabled }) => useMediaZoom({ enabled }), {
      initialProps: { enabled: true },
    });

    act(() => result.current.setZoomScale(3));
    expect(result.current.zoom.scale).toBe(3);

    rerender({ enabled: false });
    expect(result.current.zoom).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it('resets zoom and pan when the active photo changes', () => {
    const { result, rerender } = renderHook(({ resetKey }) => useMediaZoom({ enabled: true, resetKey }), {
      initialProps: { resetKey: 'photo-1' },
    });

    act(() => result.current.setZoomScale(3));
    expect(result.current.zoom.scale).toBe(3);

    rerender({ resetKey: 'photo-2' });
    expect(result.current.zoom).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it('does not zoom when the active media is a video', () => {
    const { result } = renderHook(() => useMediaZoom({ enabled: false }));

    act(() => result.current.handleZoomDoubleClick());
    expect(result.current.zoom).toEqual({ scale: 1, x: 0, y: 0 });
  });
});
