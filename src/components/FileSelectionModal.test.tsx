/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileSelectionModal } from './FileSelectionModal';

vi.mock('./ModalOverlay', () => ({
  ModalOverlay: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? <div>{children}</div> : null,
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: () => null,
}));

describe('FileSelectionModal', () => {
  it('does not present fabricated media or preselect a sample attachment', () => {
    render(
      <FileSelectionModal
        isOpen
        onClose={vi.fn()}
        onSendAttachment={vi.fn()}
        onStageAttachment={vi.fn()}
      />,
    );

    expect(screen.getByText('Photos (0)')).toBeInTheDocument();
    expect(screen.getByText('Documents (0)')).toBeInTheDocument();
    expect(screen.getByText('No files selected')).toBeInTheDocument();
    expect(screen.queryByText("Harry's Bar Patio")).not.toBeInTheDocument();
    expect(screen.queryByText('Summer_Trip_Schedule.pdf')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Attach' })).toBeDisabled();
  });
});
