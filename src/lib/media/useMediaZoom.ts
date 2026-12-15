import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent, WheelEvent } from 'react';

export interface MediaZoomState {
  scale: number;
  x: number;
  y: number;
}

interface UseMediaZoomOptions {
  enabled: boolean;
  /** Reset pan/zoom when the active media item changes. */
  resetKey?: string;
}

export const useMediaZoom = ({ enabled, resetKey }: UseMediaZoomOptions) => {
  const [zoom, setZoom] = useState<MediaZoomState>({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragPos = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const clampScale = useCallback(
    (value: number) => Math.min(4, Math.max(1, Math.round(value * 4) / 4)),
    [],
  );

  const setZoomScale = useCallback((value: number) => {
    const scale = Math.min(4, Math.max(1, Math.round(value * 4) / 4));
    setZoom({ scale, x: 0, y: 0 });
  }, []);

  const clampPosition = useCallback((scale: number, x: number, y: number) => {
    if (scale <= 1) return { x: 0, y: 0 };
    const container = containerRef.current;
    const image = imgRef.current;
    if (!container || !image) return { x: 0, y: 0 };
    // offsetWidth/Height are untransformed dimensions; getBoundingClientRect()
    // already includes the CSS scale and would apply the zoom factor twice.
    const maxX = Math.max(0, (image.offsetWidth * scale - container.clientWidth) / 2);
    const maxY = Math.max(0, (image.offsetHeight * scale - container.clientHeight) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const handleZoomWheel = useCallback((event: WheelEvent<HTMLDivElement>) => {
    if (!enabled) return;
    event.preventDefault();
    setZoom((previous) => ({
      scale: clampScale(previous.scale - event.deltaY * 0.002),
      x: 0,
      y: 0,
    }));
  }, [clampScale, enabled]);

  const handleZoomDoubleClick = useCallback(() => {
    if (!enabled) return;
    setZoom((previous) =>
      previous.scale > 1
        ? { scale: 1, x: 0, y: 0 }
        : { scale: 2, x: 0, y: 0 },
    );
  }, [enabled]);

  const handleZoomPointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (!enabled || zoom.scale <= 1) return;
    setDragging(true);
    dragStart.current = { x: event.clientX, y: event.clientY };
    dragPos.current = { x: zoom.x, y: zoom.y };
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is unavailable in some embedded WebViews.
      }
    }
  }, [enabled, zoom.scale, zoom.x, zoom.y]);

  const handleZoomPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const next = clampPosition(
      zoom.scale,
      dragPos.current.x + event.clientX - dragStart.current.x,
      dragPos.current.y + event.clientY - dragStart.current.y,
    );
    dragPos.current = next;
    setZoom((previous) => ({ ...previous, x: next.x, y: next.y }));
  }, [clampPosition, dragging, zoom.scale]);

  const handleZoomPointerUp = useCallback(() => setDragging(false), []);

  useEffect(() => {
    // A new item must never inherit the previous photo's zoom or pan offset.
    setZoom({ scale: 1, x: 0, y: 0 });
    setDragging(false);
  }, [enabled, resetKey]);

  return {
    zoom,
    dragging,
    imgRef,
    containerRef,
    setZoomScale,
    handleZoomWheel,
    handleZoomDoubleClick,
    handleZoomPointerDown,
    handleZoomPointerMove,
    handleZoomPointerUp,
  };
};
