/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaBottomSheet } from './NovaBottomSheet';

describe('NovaBottomSheet', () => {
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
