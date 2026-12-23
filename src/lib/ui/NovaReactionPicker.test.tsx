/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaReactionPicker } from './NovaReactionPicker';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

const renderPicker = (onSelect = vi.fn()) => {
  render(
    <NovaReactionPicker
      trigger={<button type="button">React</button>}
      label="Reactions"
      emojis={['❤️', '🔥', '👍']}
      onSelect={onSelect}
    />,
  );
  return onSelect;
};

describe('NovaReactionPicker', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('opens without entrance animation when reduced motion is preferred', () => {
    renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'React' }));

    const picker = screen.getByRole('dialog', { name: 'Reactions' });
    const heart = screen.getByRole('button', { name: '❤️' });
    expect(picker.className).not.toContain('animate-in');
    expect(heart.className).toContain('motion-reduce:transition-none');
    expect(heart.className).toContain('motion-reduce:active:scale-100');

    const withCustom = screen.getByRole('button', { name: 'React' });
  });

  it('uses a short fade and scale entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'React' }));

    expect(screen.getByRole('dialog', { name: 'Reactions' }).className)
      .toContain('animate-in fade-in-20 zoom-in-95 duration-150');
  });

  it('makes the custom emoji submit control transition-safe', () => {
    motionPreference.reduced = true;
    render(
      <NovaReactionPicker
        trigger={<button type="button">React</button>}
        label="Reactions"
        emojis={['❤️']}
        onSelect={vi.fn()}
        allowCustom
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'React' }));
    expect(screen.getByRole('button', { name: 'Add' }).className).toContain('motion-reduce:transition-none');
  });

  it('selects a reaction and returns focus to the trigger', () => {
    const onSelect = renderPicker();
    const trigger = screen.getByRole('button', { name: 'React' });
    fireEvent.click(trigger);

    fireEvent.click(screen.getByRole('button', { name: '🔥' }));
    expect(onSelect).toHaveBeenCalledWith('🔥');
    expect(screen.queryByRole('dialog', { name: 'Reactions' })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('supports arrow navigation and Escape dismissal', () => {
    renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'React' }));

    const first = screen.getByRole('button', { name: '❤️' });
    const second = screen.getByRole('button', { name: '🔥' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(second).toHaveFocus();

    fireEvent.keyDown(second, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Reactions' })).toBeNull();
    expect(screen.getByRole('button', { name: 'React' })).toHaveFocus();
  });
});
