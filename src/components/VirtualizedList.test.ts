import { describe, expect, it } from 'vitest';
import { findEndIndexAtOffset, findFirstItemAtOffset } from './VirtualizedList';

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
});
