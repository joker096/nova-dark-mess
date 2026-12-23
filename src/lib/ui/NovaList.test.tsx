/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaListGroup, NovaListRow } from './NovaList';

describe('NovaListRow reduced motion', () => {
  it('removes row color transitions while preserving active and click behavior', () => {
    const onClick = vi.fn();
    render(
      <NovaListGroup>
        <NovaListRow title="Privacy" active onClick={onClick} />
      </NovaListGroup>,
    );

    const row = screen.getByRole('button', { name: 'Privacy' });
    expect(row.className).toContain('motion-reduce:transition-none');
    expect(row.className).toContain('bg-[var(--bg-field)]');
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
