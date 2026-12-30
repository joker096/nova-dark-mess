import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findEndIndexAtOffset, findFirstItemAtOffset, VirtualizedList } from './VirtualizedList';

describe('VirtualizedList offset lookup', () => {
  const offsets = [0, 40, 100, 145, 220, 300];

  it('finds the first row whose bottom is after the scroll offset', () => {
    expect(findFirstItemAtOffset(offsets, 0)).toBe(0);
    expect(findFirstItemAtOffset(offsets, 40)).toBe(1);
    // Offset 101 is inside row 2 (100..145), not row 3.
    expect(findFirstItemAtOffset(offsets, 100)).toBe(2);
    expect(findFirstItemAtOffset(offsets, 101)).toBe(2);
    expect(findFirstItemAtOffset(offsets, 145)).toBe(3);
    expect(findFirstItemAtOffset(offsets, 300)).toBe(5);
  });

  it('finds the exclusive end row for the visible content range', () => {
    expect(findEndIndexAtOffset(offsets, 40, 0)).toBe(1);
    expect(findEndIndexAtOffset(offsets, 100, 1)).toBe(2);
    expect(findEndIndexAtOffset(offsets, 180, 2)).toBe(4);
    expect(findEndIndexAtOffset(offsets, 500, 2)).toBe(5);
  });

  it('removes follow-bottom padding only from the actual final item', () => {
    const items = Array.from({ length: 30 }, (_, index) => ({
      id: `message-${index + 1}`,
      text: `Message ${index + 1}`,
    }));
    const renderList = (listItems: typeof items) => render(
      React.createElement(VirtualizedList<{ id: string; text: string }>, {
        items: listItems,
        itemHeight: 40,
        height: 120,
        ariaLabel: 'Follow-bottom message list',
        getItemKey: (item: (typeof items)[number]) => item.id,
        followBottom: true,
        renderItem: (item: (typeof items)[number]) => React.createElement('p', null, item.text),
      }),
    );

    const virtualized = renderList(items);
    const partialRows = within(screen.getByRole('list', { name: 'Follow-bottom message list' }))
      .getAllByRole('listitem');
    expect(partialRows.length).toBeLessThan(items.length);
    // The final DOM row is an overscan row, not the final item in the data.
    expect(partialRows[partialRows.length - 1]).toHaveClass('pb-3');
    virtualized.unmount();

    renderList(items.slice(0, 3));
    const completeRows = within(screen.getByRole('list', { name: 'Follow-bottom message list' }))
      .getAllByRole('listitem');
    expect(completeRows[0]).toHaveClass('pb-3');
    expect(completeRows[1]).toHaveClass('pb-3');
    expect(completeRows[2]).toHaveClass('pb-0');
  });

  it('uses the latest DOM scrollTop when scroll events are coalesced into one frame', () => {
    const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
    const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    }) as typeof globalThis.requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => {
      frames.delete(id);
    }) as typeof globalThis.cancelAnimationFrame;
    const flushFrames = () => {
      let turns = 0;
      while (frames.size > 0 && turns < 10) {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach((callback) => callback(16));
        turns += 1;
      }
      expect(frames.size).toBe(0);
    };
    const items = Array.from({ length: 40 }, (_, index) => ({
      id: 'coalesced-' + (index + 1),
      text: 'Message ' + (index + 1),
    }));
    const rendered = render(
      React.createElement(VirtualizedList<{ id: string; text: string }>, {
        items,
        itemHeight: 40,
        height: 100,
        ariaLabel: 'Coalesced scroll list',
        getItemKey: (item) => item.id,
        followBottom: false,
        renderItem: (item) => React.createElement('p', null, item.text),
      }),
    );

    try {
      const scroller = screen.getByRole('list', { name: 'Coalesced scroll list' });
      let scrollTop = 0;
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => 100 });
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, get: () => 1600 });
      Object.defineProperty(scroller, 'scrollTop', {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => { scrollTop = value; },
      });

      act(() => {
        // Two native scroll events arrive before the single scheduled RAF.
        // The virtual window must use the latest DOM position, not the first.
        scrollTop = 400;
        fireEvent.scroll(scroller);
        scrollTop = 600;
        fireEvent.scroll(scroller);
        flushFrames();
      });

      const firstRenderedRow = within(scroller).getAllByRole('listitem')[0];
      expect(scrollTop).toBe(600);
      expect(firstRenderedRow).toHaveAttribute('aria-posinset', '16');
    } finally {
      rendered.unmount();
      globalThis.requestAnimationFrame = originalRequestAnimationFrame;
      globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
    }
  });

  it('remeasures asynchronous row resizes without overriding reader scroll intent', () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
    const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
    const observers: Array<{
      callback: ResizeObserverCallback;
      targets: Set<Element>;
    }> = [];
    class ControlledResizeObserver {
      targets = new Set<Element>();
      constructor(public callback: ResizeObserverCallback) {
        observers.push(this);
      }
      observe(target: Element) {
        this.targets.add(target);
      }
      unobserve(target: Element) {
        this.targets.delete(target);
      }
      disconnect() {
        this.targets.clear();
      }
      takeRecords(): ResizeObserverEntry[] {
        return [];
      }
    }

    const frames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    globalThis.ResizeObserver = ControlledResizeObserver as unknown as typeof ResizeObserver;
    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    }) as typeof globalThis.requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => {
      frames.delete(id);
    }) as typeof globalThis.cancelAnimationFrame;

    const flushFrames = () => {
      let turns = 0;
      while (frames.size > 0 && turns < 10) {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach((callback) => callback(16));
        turns += 1;
      }
      expect(frames.size).toBe(0);
    };

    const items = Array.from({ length: 10 }, (_, index) => ({
      id: `follow-${index + 1}`,
      text: `Message ${index + 1}`,
    }));
    const rendered = render(
      React.createElement(VirtualizedList<{ id: string; text: string }>, {
        items,
        itemHeight: 40,
        height: 100,
        ariaLabel: 'Measured follow-bottom list',
        getItemKey: (item) => item.id,
        followBottom: true,
        renderItem: (item) => React.createElement('p', null, item.text),
      }),
    );

    try {
      const scroller = screen.getByRole('list', { name: 'Measured follow-bottom list' });
      const content = scroller.firstElementChild;
      const observedRows = scroller.querySelectorAll('[role="listitem"]');
      const observedRow = observedRows[observedRows.length - 1] as HTMLDivElement | undefined;
      if (!content || !observedRow) throw new Error('Expected the final rendered row and content spacer');

      let scrollHeight = 300;
      let scrollTop = 0;
      let rowHeight = 40;
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => 100 });
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, get: () => scrollHeight });
      Object.defineProperty(scroller, 'scrollTop', {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => { scrollTop = value; },
      });
      Object.defineProperty(observedRow, 'offsetHeight', {
        configurable: true,
        get: () => rowHeight,
      });

      const contentObserver = observers.find((observer) => observer.targets.has(content as Element));
      const getRowObserver = () => observers.find((observer) => observer.targets.has(observedRow as Element));
      expect(contentObserver).toBeDefined();
      expect(getRowObserver()).toBeDefined();

      act(() => {
        // The estimated content grows after a variable-height row is measured.
        scrollHeight = 420;
        contentObserver?.callback(
          [{ target: content as Element } as ResizeObserverEntry],
          contentObserver as unknown as ResizeObserver,
        );
        getRowObserver()?.callback(
          [{ target: observedRow as Element } as ResizeObserverEntry],
          getRowObserver() as unknown as ResizeObserver,
        );
        flushFrames();
      });
      expect(scroller.scrollTop).toBe(320);

      act(() => {
        // A mounted row can grow after its first measurement; the observer
        // must update the cached height and follow the newly extended bottom.
        rowHeight = 68;
        scrollHeight = 448;
        getRowObserver()?.callback(
          [{ target: observedRow as Element } as ResizeObserverEntry],
          getRowObserver() as unknown as ResizeObserver,
        );
        flushFrames();
      });
      expect(scroller.scrollTop).toBe(348);

      act(() => {
        fireEvent.wheel(scroller);
        // Only 10 px above the bottom: explicit user intent must still win
        // over the list's 80 px near-bottom tolerance.
        scrollTop = 338;
        fireEvent.scroll(scroller);
        flushFrames();
      });
      expect(scroller.scrollTop).toBe(338);

      act(() => {
        // Further late row growth must not pull a reader back to the bottom.
        rowHeight = 80;
        scrollHeight = 460;
        getRowObserver()?.callback(
          [{ target: observedRow as Element } as ResizeObserverEntry],
          getRowObserver() as unknown as ResizeObserver,
        );
        flushFrames();
      });
      expect(scroller.scrollTop).toBe(338);
    } finally {
      rendered.unmount();
      globalThis.ResizeObserver = originalResizeObserver;
      globalThis.requestAnimationFrame = originalRequestAnimationFrame;
      globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
    }
  });


  it('follows an appended message after the new virtual row is measured', () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
    const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
    const observers: Array<{ callback: ResizeObserverCallback; targets: Set<Element> }> = [];
    class ControlledResizeObserver {
      targets = new Set<Element>();
      constructor(public callback: ResizeObserverCallback) { observers.push(this); }
      observe(target: Element) { this.targets.add(target); }
      unobserve(target: Element) { this.targets.delete(target); }
      disconnect() { this.targets.clear(); }
      takeRecords(): ResizeObserverEntry[] { return []; }
    }
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    globalThis.ResizeObserver = ControlledResizeObserver as unknown as typeof ResizeObserver;
    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    }) as typeof globalThis.requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => { frames.delete(id); }) as typeof globalThis.cancelAnimationFrame;
    const flushFrames = () => {
      let turns = 0;
      while (frames.size > 0 && turns < 10) {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach((callback) => callback(16));
        turns += 1;
      }
      expect(frames.size).toBe(0);
    };
    const makeItems = (count: number) => Array.from({ length: count }, (_, index) => ({
      id: `append-${index + 1}`,
      text: `Message ${index + 1}`,
    }));
    const props = (items: ReturnType<typeof makeItems>) => ({
      items,
      itemHeight: 40,
      height: 80,
      ariaLabel: 'Appending message list',
      getItemKey: (item: (typeof items)[number]) => item.id,
      followBottom: true,
      renderItem: (item: (typeof items)[number]) => React.createElement('p', null, item.text),
    });
    const rendered = render(React.createElement(VirtualizedList, props(makeItems(3))));
    try {
      const scroller = screen.getByRole('list', { name: 'Appending message list' });
      let scrollHeight = 120;
      let scrollTop = 40;
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => 80 });
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, get: () => scrollHeight });
      Object.defineProperty(scroller, 'scrollTop', {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => { scrollTop = value; },
      });
      fireEvent.scroll(scroller);
      expect(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight).toBe(0);

      rendered.rerender(React.createElement(VirtualizedList, props(makeItems(4))));
      scrollHeight = 160;
      const newRow = scroller.querySelector('[aria-posinset="4"]') as HTMLDivElement | null;
      if (!newRow) throw new Error('Expected the appended message row to be mounted');
      Object.defineProperty(newRow, 'offsetHeight', { configurable: true, get: () => 40 });
      const rowObserver = observers.find((observer) => observer.targets.has(newRow));
      expect(rowObserver).toBeDefined();

      act(() => {
        rowObserver?.callback(
          [{ target: newRow } as unknown as ResizeObserverEntry],
          rowObserver as unknown as ResizeObserver,
        );
        flushFrames();
      });
      expect(scroller.scrollTop).toBe(80);
      expect(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight).toBe(0);
    } finally {
      rendered.unmount();
      globalThis.ResizeObserver = originalResizeObserver;
      globalThis.requestAnimationFrame = originalRequestAnimationFrame;
      globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
    }
  });



  it('starts at the latest item when a follow-bottom list first mounts', () => {
    const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
    const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    }) as typeof globalThis.requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => { frames.delete(id); }) as typeof globalThis.cancelAnimationFrame;
    const flushFrames = () => {
      let turns = 0;
      while (frames.size > 0 && turns < 10) {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach((callback) => callback(16));
        turns += 1;
      }
      expect(frames.size).toBe(0);
    };
    const items = Array.from({ length: 20 }, (_, index) => ({
      id: `initial-${index + 1}`,
      text: `Message ${index + 1}`,
    }));
    const rendered = render(
      React.createElement(VirtualizedList<{ id: string; text: string }>, {
        items,
        itemHeight: 40,
        height: 100,
        ariaLabel: 'Initial follow-bottom list',
        getItemKey: (item) => item.id,
        followBottom: true,
        renderItem: (item) => React.createElement('p', null, item.text),
      }),
    );
    try {
      const scroller = screen.getByRole('list', { name: 'Initial follow-bottom list' });
      let scrollTop = 0;
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => 100 });
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, get: () => 800 });
      Object.defineProperty(scroller, 'scrollTop', {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => { scrollTop = value; },
      });
      act(() => flushFrames());
      expect(scroller.scrollTop).toBe(700);
    } finally {
      rendered.unmount();
      globalThis.requestAnimationFrame = originalRequestAnimationFrame;
      globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
    }
  });

  it('synchronizes the virtual window when browser scroll anchoring already reached the resized bottom', () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
    const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
    const observers: Array<{ callback: ResizeObserverCallback; targets: Set<Element> }> = [];
    class ControlledResizeObserver {
      targets = new Set<Element>();
      constructor(public callback: ResizeObserverCallback) { observers.push(this); }
      observe(target: Element) { this.targets.add(target); }
      unobserve(target: Element) { this.targets.delete(target); }
      disconnect() { this.targets.clear(); }
      takeRecords(): ResizeObserverEntry[] { return []; }
    }
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrameId = 1;
    globalThis.ResizeObserver = ControlledResizeObserver as unknown as typeof ResizeObserver;
    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    }) as typeof globalThis.requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((id: number) => { frames.delete(id); }) as typeof globalThis.cancelAnimationFrame;
    const flushFrames = () => {
      let turns = 0;
      while (frames.size > 0 && turns < 10) {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach((callback) => callback(16));
        turns += 1;
      }
      expect(frames.size).toBe(0);
    };
    const items = Array.from({ length: 20 }, (_, index) => ({ id: 'anchored-' + (index + 1) }));
    const rendered = render(
      React.createElement(VirtualizedList<{ id: string }>, {
        items,
        itemHeight: 40,
        height: 100,
        ariaLabel: 'Browser-anchored follow-bottom list',
        getItemKey: (item) => item.id,
        followBottom: true,
        renderItem: (item) => React.createElement('p', null, item.id),
      }),
    );

    try {
      const scroller = screen.getByRole('list', { name: 'Browser-anchored follow-bottom list' });
      expect(scroller).toHaveStyle({ overflowAnchor: 'none' });
      let scrollHeight = 800;
      let scrollTop = 0;
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => 100 });
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, get: () => scrollHeight });
      Object.defineProperty(scroller, 'scrollTop', {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => { scrollTop = value; },
      });

      act(() => flushFrames());
      expect(scroller.scrollTop).toBe(700);
      expect(within(scroller).getAllByRole('listitem')[0]).toHaveAttribute('aria-posinset', '18');

      const lastRow = scroller.querySelector('[aria-posinset="20"]') as HTMLDivElement | null;
      if (!lastRow) throw new Error('Expected the final virtual row to be mounted');
      Object.defineProperty(lastRow, 'offsetHeight', { configurable: true, get: () => 140 });
      const rowObserver = observers.find((observer) => observer.targets.has(lastRow));
      expect(rowObserver).toBeDefined();

      act(() => {
        // The final row really grows by 100 px. The browser has already
        // applied native scroll anchoring, but React has not received a scroll
        // event; the row observer must update measured offsets and sync state.
        scrollHeight = 900;
        scrollTop = 800;
        rowObserver?.callback(
          [{ target: lastRow } as unknown as ResizeObserverEntry],
          rowObserver as unknown as ResizeObserver,
        );
        flushFrames();
      });

      expect(scroller.scrollTop).toBe(800);
      expect(within(scroller).getAllByRole('listitem')[0]).toHaveAttribute('aria-posinset', '20');
    } finally {
      rendered.unmount();
      globalThis.ResizeObserver = originalResizeObserver;
      globalThis.requestAnimationFrame = originalRequestAnimationFrame;
      globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
    }
  });
});