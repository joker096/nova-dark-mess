/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NovaTooltip } from './NovaTooltip';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../../hooks/usePlatform', () => ({
  usePlatform: () => ({ isApple: false }),
}));

describe('NovaTooltip', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    vi.useRealTimers();
  });

  it('shows immediately on keyboard focus without entrance animation when reduced motion is preferred', () => {
    render(
      <NovaTooltip label="Help">
        <button type="button">Help action</button>
      </NovaTooltip>,
    );

    fireEvent.focus(screen.getByRole('button', { name: 'Help action' }));
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Help');
    expect(tooltip.className).not.toContain('animate-in');
  });

  it('keeps the short fade when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <NovaTooltip label="Help">
        <button type="button">Help action</button>
      </NovaTooltip>,
    );

    fireEvent.focus(screen.getByRole('button', { name: 'Help action' }));
    expect(screen.getByRole('tooltip').className).toContain('animate-in fade-in duration-100');
  });

  it('retains the pointer hover delay and hides when the pointer leaves', () => {
    vi.useFakeTimers();
    render(
      <NovaTooltip label="Help" delay={400}>
        <button type="button">Help action</button>
      </NovaTooltip>,
    );

    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Help action' }), { pointerType: 'mouse' });
    expect(screen.queryByRole('tooltip')).toBeNull();

    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByRole('tooltip')).toHaveTextContent('Help');

    fireEvent.pointerLeave(screen.getByRole('button', { name: 'Help action' }), { pointerType: 'mouse' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('hides on Escape', () => {
    render(
      <NovaTooltip label="Help">
        <button type="button">Help action</button>
      </NovaTooltip>,
    );

    const button = screen.getByRole('button', { name: 'Help action' });
    fireEvent.focus(button);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
