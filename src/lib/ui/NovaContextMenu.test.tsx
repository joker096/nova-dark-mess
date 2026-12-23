/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ContextMenuItem } from './NovaContextMenu';
import { NovaContextMenu } from './NovaContextMenu';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

const createItems = () => [
  {
    key: 'reply',
    label: 'Reply',
    onClick: vi.fn(),
  },
] satisfies ContextMenuItem[];

describe('NovaContextMenu', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('renders without entrance animation when reduced motion is preferred', () => {
    render(
      <NovaContextMenu
        isOpen
        onClose={vi.fn()}
        items={createItems()}
        position={{ x: 16, y: 24 }}
      />,
    );

    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(menu.className).not.toContain('animate-in');
  });

  it('disables context-menu item transitions for reduced-motion users', () => {
    render(
      <NovaContextMenu
        isOpen
        onClose={vi.fn()}
        items={createItems()}
        position={{ x: 16, y: 24 }}
      />,
    );

    expect(screen.getByRole('menuitem', { name: 'Reply' }).className)
      .toContain('motion-reduce:transition-none');
  });

  it('uses the restrained entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <NovaContextMenu
        isOpen
        onClose={vi.fn()}
        items={createItems()}
        position={{ x: 16, y: 24 }}
      />,
    );

    expect(screen.getByRole('menu').className).toContain('animate-in fade-in-20 zoom-in-95');
  });

  it('runs the selected item and closes the menu', () => {
    const onClose = vi.fn();
    const items = createItems();
    render(
      <NovaContextMenu
        isOpen
        onClose={onClose}
        items={items}
        position={{ x: 16, y: 24 }}
      />,
    );

    fireEvent.click(screen.getByRole('menuitem', { name: 'Reply' }));
    expect(items[0].onClick).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes on Escape and outside pointer interaction', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <NovaContextMenu
        isOpen
        onClose={onClose}
        items={createItems()}
        position={{ x: 16, y: 24 }}
      />,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    onClose.mockClear();
    rerender(
      <NovaContextMenu
        isOpen
        onClose={onClose}
        items={createItems()}
        position={{ x: 16, y: 24 }}
      />,
    );
    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <NovaContextMenu isOpen={false} onClose={vi.fn()} items={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
