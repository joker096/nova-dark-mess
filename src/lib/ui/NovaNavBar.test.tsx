/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaNavBar } from './NovaNavBar';

describe('NovaNavBar reduced motion', () => {
  it('removes the back button transition while preserving navigation', () => {
    const onBack = vi.fn();
    render(<NovaNavBar title="Chats" showBack onBack={onBack} />);

    const back = screen.getByRole('button', { name: 'Back' });
    expect(back.className).toContain('motion-reduce:transition-none');
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledOnce();
  });
});
