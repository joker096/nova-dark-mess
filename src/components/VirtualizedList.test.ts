import React from 'react';
import { render, screen, within } from '@testing-library/react';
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
});
