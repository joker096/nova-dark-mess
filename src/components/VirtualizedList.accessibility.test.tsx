import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { VirtualizedList } from './VirtualizedList';

describe('VirtualizedList accessibility', () => {
  it('exposes a labelled, focusable list and the logical positions of rendered rows', () => {
    const items = Array.from({ length: 30 }, (_, index) => ({
      id: `message-${index + 1}`,
      text: `Message ${index + 1}`,
    }));

    render(
      <VirtualizedList
        items={items}
        itemHeight={40}
        height={120}
        ariaLabel="Message list"
        getItemKey={(item) => item.id}
        renderItem={(item) => <p>{item.text}</p>}
      />,
    );

    const list = screen.getByRole('list', { name: 'Message list' });
    expect(list).toHaveAttribute('tabindex', '0');

    const rows = within(list).getAllByRole('listitem');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(items.length);
    expect(rows[0]).toHaveAttribute('aria-posinset', '1');
    expect(rows[0]).toHaveAttribute('aria-setsize', '30');
    expect(rows[0]).toHaveTextContent('Message 1');
  });
});
