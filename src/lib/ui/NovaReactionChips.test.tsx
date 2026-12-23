/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaReactionChips } from './NovaReactionChips';

describe('NovaReactionChips', () => {
  it('disables hover and press scaling for reduced-motion users', () => {
    render(
      <NovaReactionChips
        reactions={[{ emoji: '👍', count: 2 }]}
        onReactionClick={vi.fn()}
      />,
    );

    const chip = screen.getByRole('button', { name: '👍 2 reactions' });
    expect(chip.className).toContain('motion-reduce:transition-none');
    expect(chip.className).toContain('motion-reduce:hover:scale-100');
    expect(chip.className).toContain('motion-reduce:active:scale-100');
  });

  it('keeps reaction selection and the existing visible-count limit', () => {
    const onReactionClick = vi.fn();
    render(
      <NovaReactionChips
        reactions={[
          { emoji: '👍', count: 2 },
          { emoji: '❤️', count: 1, fromMe: true },
          { emoji: '🔥', count: 4 },
        ]}
        onReactionClick={onReactionClick}
        maxVisible={2}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '👍 2 reactions' }));
    expect(onReactionClick).toHaveBeenCalledWith('👍');
    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
