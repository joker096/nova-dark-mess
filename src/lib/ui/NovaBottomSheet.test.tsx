import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithLanguage } from '../../test/renderWithLanguage';
import { NovaBottomSheet } from './NovaBottomSheet';

describe('NovaBottomSheet', () => {
  it('applies a caller-provided max height as a runtime style', () => {
    renderWithLanguage(
      <NovaBottomSheet isOpen onClose={vi.fn()} title="Options" maxHeight="70vh" className="sheet-content-test">
        Sheet body
      </NovaBottomSheet>,
    );

    const panel = screen.getByRole('dialog', { name: 'Options' }).querySelector('.sheet-content-test');
    expect(panel).toHaveStyle({ maxHeight: '70vh' });
  });

  it('keeps the close action at least 44px and exposes its label override', () => {
    renderWithLanguage(
      <NovaBottomSheet isOpen onClose={vi.fn()} title="Options" showCloseButton closeLabel="Close options">
        Sheet body
      </NovaBottomSheet>,
    );

    const closeButton = screen.getByRole('button', { name: 'Close options' });
    expect(closeButton.className).toContain('w-11 h-11 min-w-11 min-h-11');
    expect(closeButton.className).toContain('focus-visible:ring-2');
  });

  it('uses the localized common close label when no override is supplied', () => {
    renderWithLanguage(
      <NovaBottomSheet isOpen onClose={vi.fn()} title="Options" showCloseButton>
        Sheet body
      </NovaBottomSheet>,
    );

    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});
