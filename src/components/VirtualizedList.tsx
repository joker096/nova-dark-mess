import React, { useRef, useState, useCallback, useLayoutEffect, useMemo } from 'react';

/** Find the first row whose bottom edge is after the requested scroll offset. */
export function findFirstItemAtOffset(prefixOffsets: readonly number[], offset: number): number {
  let low = 0;
  let high = Math.max(0, prefixOffsets.length - 1);
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (prefixOffsets[middle + 1] <= offset) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** Find the exclusive row end covering the requested content offset. */
export function findEndIndexAtOffset(prefixOffsets: readonly number[], offset: number, startIndex: number): number {
  let low = Math.min(prefixOffsets.length - 1, startIndex + 1);
  let high = prefixOffsets.length - 1;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (prefixOffsets[middle] < offset) low = middle + 1;
    else high = middle;
  }
  return low;
}

export interface VirtualizedListProps<T> {
  items: T[];
  /**
   * Estimated height of a single row in px. Rendered rows are measured and
   * their real heights are used; unrendered rows fall back to this estimate.
   * For variable-height content (e.g. message bubbles) pass a reasonable
   * average — the list self-corrects as rows scroll into view.
   */
  itemHeight: number;
  /** Pixel height of the visible viewport (the scroller). */
  height: number;
  /** Key for each item; used to identify rows across renders. */
  getItemKey?: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Accessible name for the scrollable list, announced by screen readers. */
  ariaLabel: string;
  overscan?: number;
  /** Keep the viewport pinned to the last row while measured row heights settle. */
  followBottom?: boolean;
  className?: string;
  /**
   * Forward a ref to the scroll container so the parent can read
   * `scrollHeight`/`scrollTop` or imperatively scroll (e.g. "jump to
   * bottom").
   */
  containerRef?: React.RefObject<HTMLDivElement | null>;
  /** Extra scroll handler (in addition to the internal windowing one). */
  onScroll?: (event: React.UIEvent<HTMLDivElement>) => void;
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Windowed list: renders only the visible slice plus overscan to keep the DOM
 * and reflow cost low for long lists.
 *
 * Rendered rows are measured after paint and their measured heights are used
 * for layout, so the component works for both fixed-height rows and
 * variable-height rows (message bubbles, etc.). Unrendered rows are estimated
 * from `itemHeight`.
 */
export function VirtualizedList<T>({
  items,
  itemHeight,
  height,
  getItemKey,
  renderItem,
  ariaLabel,
  overscan = 6,
  followBottom = false,
  className,
  containerRef,
  onScroll,
  onClick,
}: VirtualizedListProps<T>) {
  const innerContainerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const followingBottomRef = useRef(followBottom);
  const previousFollowBottomRef = useRef(followBottom);
  const lastUserScrollIntentAtRef = useRef(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [recompute, setRecompute] = useState(0);
  const [viewport, setViewport] = useState(height);

  // Measured row heights (by index). Rows render in a top-down slice so an
  // index is stable and measuring them doesn't shift the viewport.
  const heightsRef = useRef<Map<string, number>>(new Map());
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const scrollTicking = useRef(false);
  const scrollFrameRef = useRef<number | null>(null);
  const followBottomFrameRef = useRef<number | null>(null);
  const getItemKeyRef = useRef(getItemKey);
  getItemKeyRef.current = getItemKey;
  const onScrollRef = useRef(onScroll);

  // Keep the latest onScroll handler without recreating handleScroll (and thus
  // re-attaching the DOM listener) on every render when the parent passes an
  // inline arrow function.
  useLayoutEffect(() => {
    onScrollRef.current = onScroll;
  });

  const markUserScrollIntent = useCallback(() => {
    lastUserScrollIntentAtRef.current = Date.now();
  }, []);

  const scheduleFollowBottom = useCallback(() => {
    if (!followBottom || !followingBottomRef.current) return;
    if (followBottomFrameRef.current !== null) {
      cancelAnimationFrame(followBottomFrameRef.current);
    }
    followBottomFrameRef.current = requestAnimationFrame(() => {
      followBottomFrameRef.current = requestAnimationFrame(() => {
        followBottomFrameRef.current = null;
        const current = innerContainerRef.current;
        if (!current || !followingBottomRef.current) return;
        const bottom = Math.max(0, current.scrollHeight - current.clientHeight);
        if (Math.abs(current.scrollTop - bottom) > 1) {
          current.scrollTop = bottom;
          setScrollTop(current.scrollTop);
        }
      });
    });
  }, [followBottom]);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      onScrollRef.current?.(e);
      const node = e.currentTarget;
      const value = node.scrollTop;
      const distanceFromBottom = node.scrollHeight - value - node.clientHeight;
      const hasRecentUserScrollIntent = Date.now() - lastUserScrollIntentAtRef.current <= 1000;
      if (!followBottom) {
        followingBottomRef.current = false;
      } else if (hasRecentUserScrollIntent && distanceFromBottom > 1) {
        // Explicit reader input wins over the near-bottom tolerance. Even a
        // small upward scroll must not be undone by a later row measurement.
        followingBottomRef.current = false;
      } else if (distanceFromBottom <= Math.max(itemHeight, 80)) {
        followingBottomRef.current = true;
      }
      if (scrollTicking.current) return;
      scrollTicking.current = true;
      scrollFrameRef.current = requestAnimationFrame(() => {
        scrollFrameRef.current = null;
        scrollTicking.current = false;
        // Scroll events are coalesced to one animation frame. Read the live
        // DOM offset here rather than the first event's captured value: a
        // ResizeObserver or follow-bottom correction may have moved the
        // viewport again before this frame runs.
        const latestScrollTop = innerContainerRef.current?.scrollTop ?? value;
        setScrollTop((prev) => (prev === latestScrollTop ? prev : latestScrollTop));
      });
    },
    [followBottom, itemHeight],
  );

  useLayoutEffect(() => () => {
    if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);
    if (followBottomFrameRef.current !== null) cancelAnimationFrame(followBottomFrameRef.current);
  }, []);

  // The WebView can adjust scrollTop while rows or the viewport are being
  // remeasured without delivering a scroll event to the React handler. Keep the
  // virtual window aligned with the real scroll container after geometry changes.
  useLayoutEffect(() => {
    const node = innerContainerRef.current;
    if (!node) return;
    const currentScrollTop = node.scrollTop;
    setScrollTop((previous) => (previous === currentScrollTop ? previous : currentScrollTop));
  }, [items, recompute, viewport]);

  // Establish the initial bottom position as soon as the scroll viewport mounts.
  // Observers keep it pinned afterwards, but a stable first layout may not emit
  // a resize event (notably for preloaded bot conversations in Android WebView).
  useLayoutEffect(() => {
    if (followBottom && followingBottomRef.current) scheduleFollowBottom();
  }, [items, followBottom, scheduleFollowBottom]);


  const getMeasurementKey = useCallback(
    (index: number) => {
      const item = items[index];
      const key = getItemKeyRef.current?.(item, index);
      return key === undefined ? `index:${index}` : `key:${key}`;
    },
    [items],
  );

  // Track the visible viewport height from the DOM so the window follows
  // resizes (the list can flex-fill its parent).
  useLayoutEffect(() => {
    const node = innerContainerRef.current;
    if (!node) return;
    setViewport(node.clientHeight || height);
    const ro = new ResizeObserver(() => {
      const next = node.clientHeight || height;
      setViewport((prev) => (prev === next ? prev : next));
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [height]);

  // A chat can reach the estimated bottom before variable-height rows finish
  // measuring. Keep following that bottom while the spacer or viewport grows,
  // unless the reader has deliberately scrolled away from the latest message.
  useLayoutEffect(() => {
    if (!followBottom) return;
    const node = innerContainerRef.current;
    const content = contentRef.current;
    if (!node || !content) return;
    const ro = new ResizeObserver(() => scheduleFollowBottom());
    ro.observe(node);
    ro.observe(content);
    return () => ro.disconnect();
  }, [followBottom, scheduleFollowBottom]);

  useLayoutEffect(() => {
    const node = innerContainerRef.current;
    if (!followBottom) {
      followingBottomRef.current = false;
    } else if (!previousFollowBottomRef.current && node) {
      const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
      followingBottomRef.current = distanceFromBottom <= Math.max(itemHeight, 80);
    }
    previousFollowBottomRef.current = followBottom;
  }, [followBottom, itemHeight]);

  // Measure rendered rows after they mount and paint. A 0 height (e.g. under
  // jsdom, which has no layout) is treated as "not yet measured" so the row
  // falls back to the `itemHeight` estimate instead of collapsing the window.
  useLayoutEffect(() => {
    const wasFollowingBottom = Boolean(followBottom && innerContainerRef.current && followingBottomRef.current);
    const validKeys = new Set(items.map((_, index) => getMeasurementKey(index)));
    let changed = false;
    heightsRef.current.forEach((_, key) => {
      if (!validKeys.has(key)) {
        heightsRef.current.delete(key);
        changed = true;
      }
    });
    rowRefs.current.forEach((row, key) => {
      const measured = row.offsetHeight;
      if (measured <= 0) return;
      const cached = heightsRef.current.get(key);
      if (measured !== cached) {
        heightsRef.current.set(key, measured);
        changed = true;
      }
    });
    if (!changed) return;
    setRecompute((k) => k + 1);

    // Keep the previously established bottom-follow intent across successive
    // measurement passes. ResizeObserver above also catches later content-size
    // changes that can arrive after the initial measurement effect has run.
    if (wasFollowingBottom) scheduleFollowBottom();
  }, [items, recompute, getMeasurementKey, followBottom, scheduleFollowBottom]);



  const getItemSize = useCallback(
    (index: number) => heightsRef.current.get(getMeasurementKey(index)) ?? itemHeight,
    [getMeasurementKey, itemHeight],
  );

  // Prefix sums are rebuilt only when the data or measured row heights change.
  // Scrolling then uses binary search instead of scanning the full history on
  // every animation frame (important for chats with thousands of messages).
  const prefixOffsets = useMemo(() => {
    const offsets = new Array<number>(items.length + 1);
    offsets[0] = 0;
    for (let index = 0; index < items.length; index += 1) {
      offsets[index + 1] = offsets[index] + getItemSize(index);
    }
    return offsets;
  }, [items, getItemSize, recompute]);

  const { startIndex, endIndex, offsetY, totalHeight } = useMemo(() => {
    if (items.length === 0) {
      return { startIndex: 0, endIndex: 0, offsetY: 0, totalHeight: 0 };
    }

    const total = prefixOffsets[items.length];
    // A hidden or not-yet-measured viewport renders all rows instead of an
    // empty window; normal scrolling stays logarithmic after measurement.
    if (viewport <= 0) {
      return { startIndex: 0, endIndex: items.length, offsetY: 0, totalHeight: total };
    }

    const start = findFirstItemAtOffset(prefixOffsets, scrollTop);
    const visibleEnd = findEndIndexAtOffset(prefixOffsets, scrollTop + viewport + itemHeight, start);
    const end = Math.min(items.length, visibleEnd + overscan);

    return {
      startIndex: start,
      endIndex: end,
      offsetY: prefixOffsets[start],
      totalHeight: total,
    };
  }, [items.length, prefixOffsets, scrollTop, viewport, itemHeight, overscan]);


  // The spacer height is derived from cached measurements, so observing only
  // the spacer cannot detect a row whose own DOM height changes asynchronously
  // after its first measurement (for example, late text wrapping or media).
  // Observe the rendered rows directly and feed any new heights back into the
  // virtual offsets. This also re-pins readers who were already following the
  // latest message, while preserving explicit scroll-away intent.
  useLayoutEffect(() => {
    const observedRows = Array.from(rowRefs.current.entries());
    if (observedRows.length === 0) return;

    const rowKeys = new Map<HTMLDivElement, string>();
    observedRows.forEach(([key, row]) => rowKeys.set(row, key));
    const ro = new ResizeObserver((entries) => {
      const wasFollowingBottom = Boolean(
        followBottom && innerContainerRef.current && followingBottomRef.current,
      );
      let changed = false;

      entries.forEach((entry) => {
        const key = rowKeys.get(entry.target as HTMLDivElement);
        if (!key) return;
        const measured = (entry.target as HTMLDivElement).offsetHeight;
        if (measured <= 0 || measured === heightsRef.current.get(key)) return;
        heightsRef.current.set(key, measured);
        changed = true;
      });

      if (!changed) return;
      setRecompute((value) => value + 1);
      if (wasFollowingBottom) scheduleFollowBottom();
    });

    observedRows.forEach(([, row]) => ro.observe(row));
    return () => ro.disconnect();
  }, [items, startIndex, endIndex, followBottom, scheduleFollowBottom]);
  return (
    <div
      ref={(node) => {
        innerContainerRef.current = node;
        if (containerRef) containerRef.current = node;
      }}
      className={className}
      role="list"
      aria-label={ariaLabel}
      tabIndex={0}
      data-virtualized-scroll-top={scrollTop}
      data-virtualized-start-index={startIndex}
      data-virtualized-offset-y={offsetY}
      data-virtualized-total-height={totalHeight}
      style={{ overflow: 'auto' }}
      onScroll={handleScroll}
      onWheelCapture={markUserScrollIntent}
      onTouchMoveCapture={markUserScrollIntent}
      onPointerMoveCapture={(event) => {
        if (event.buttons > 0) markUserScrollIntent();
      }}
      onKeyDownCapture={(event) => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
          markUserScrollIntent();
        }
      }}
      onClick={onClick}
    >
      <div ref={contentRef} style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {items.slice(startIndex, endIndex).map((item, i) => {
            const index = startIndex + i;
            const itemKey = getItemKeyRef.current ? getItemKeyRef.current(item, index) : String(index);
            const measurementKey = getMeasurementKey(index);
            return (
              <div
                key={itemKey}
                ref={(node) => {
                  if (node) rowRefs.current.set(measurementKey, node);
                  else rowRefs.current.delete(measurementKey);
                }}
                className={followBottom && index === items.length - 1 ? 'pb-0' : 'pb-3'}
                role="listitem"
                aria-posinset={index + 1}
                aria-setsize={items.length}
              >
                {renderItem(item, index)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
