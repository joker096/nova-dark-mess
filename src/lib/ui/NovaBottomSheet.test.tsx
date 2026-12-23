/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaBottomSheet } from './NovaBottomSheet';

describe('NovaBottomSheet', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('renders the accessible sheet and its content', () => {
    render(
      <NovaBottomSheet isOpen onClose={vi.fn()} title="Sheet title" subtitle="Sheet subtitle">
        <p data-testid="sheet-content">Sheet body</p>
      </NovaBottomSheet>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Sheet title' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Sheet subtitle')).toBeInTheDocument();
    expect(screen.getByTestId('sheet-content')).toBeInTheDocument();
  });

  it('keeps panel clicks contained and closes from the backdrop', () => {
    const onClose = vi.fn();
    render(
      <NovaBottomSheet isOpen onClose={onClose} title="Dismissible sheet">
        <button type="button">Inside action</button>
      </NovaBottomSheet>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Inside action' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('dialog', { name: 'Dismissible sheet' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('disables snap-back transitions when reduced motion is preferred', () => {
    render(
      <NovaBottomSheet isOpen onClose={vi.fn()} data-testid="sheet-panel">
        <p>Reduced motion content</p>
      </NovaBottomSheet>,
    );

    expect((screen.getByTestId('sheet-panel') as HTMLDivElement).style.transition).toBe('none');
  });

  it('disables backdrop and close-control transitions for reduced-motion users', () => {
    render(
      <NovaBottomSheet
        isOpen
        onClose={vi.fn()}
        title="Reduced motion sheet"
        showCloseButton
        closeLabel="Close sheet"
      >
        <p>Content</p>
      </NovaBottomSheet>,
    );

    expect(screen.getByRole('dialog', { name: 'Reduced motion sheet' }).querySelector('.absolute.inset-0')?.getAttribute('class'))
      .toContain('transition-none');
    expect(screen.getByRole('button', { name: 'Close sheet' }).className)
      .toContain('transition-none');
  });

  it('retains a short snap-back transition when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <NovaBottomSheet isOpen onClose={vi.fn()} data-testid="sheet-panel">
        <p>Motion content</p>
      </NovaBottomSheet>,
    );

    expect((screen.getByTestId('sheet-panel') as HTMLDivElement).style.transition)
      .toBe('transform 0.2s cubic-bezier(0.22, 0.8, 0.24, 1)');
  });

  it('keeps native HTML drag callbacks on the sheet panel', () => {
    const onDrag = vi.fn();
    render(
      <NovaBottomSheet
        isOpen
        onClose={vi.fn()}
        data-testid="sheet-panel"
        onDrag={onDrag}
      >
        <p>Drag-enabled content</p>
      </NovaBottomSheet>,
    );

    fireEvent.drag(screen.getByTestId('sheet-panel'));
    expect(onDrag).toHaveBeenCalledOnce();
  });

  it('renders nothing while closed', () => {
    const { container } = render(
      <NovaBottomSheet isOpen={false} onClose={vi.fn()}>
        <p>Hidden sheet</p>
      </NovaBottomSheet>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('Hidden sheet')).toBeNull();
  });
});
