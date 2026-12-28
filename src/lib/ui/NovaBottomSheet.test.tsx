import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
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

  it('forwards its ref to the focus-trapped sheet panel', () => {
    const ref = createRef<HTMLDivElement>();
    renderWithLanguage(
      <NovaBottomSheet ref={ref} isOpen onClose={vi.fn()} title="Options">
        Sheet body
      </NovaBottomSheet>,
    );

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveAttribute('tabindex', '-1');
    expect(ref.current).toHaveTextContent('Sheet body');
  });

  it('dismisses only after a downward drag of the handle crosses the threshold', () => {
    const onClose = vi.fn();
    renderWithLanguage(
      <NovaBottomSheet isOpen onClose={onClose} title="Options">
        <div data-testid="sheet-body">Sheet body</div>
      </NovaBottomSheet>,
    );

    const handle = screen.getByTestId('nova-bottom-sheet-drag-handle');
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 180 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientY: 180 });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.pointerDown(handle, { pointerId: 2, button: 0, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 2, clientY: 230 });
    fireEvent.pointerUp(handle, { pointerId: 2, clientY: 230 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not treat scrolling the sheet body as a dismiss gesture', () => {
    const onClose = vi.fn();
    renderWithLanguage(
      <NovaBottomSheet isOpen onClose={onClose} title="Options">
        <div data-testid="sheet-body">Scrollable sheet body</div>
      </NovaBottomSheet>,
    );

    const body = screen.getByTestId('sheet-body');
    fireEvent.pointerDown(body, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerMove(body, { pointerId: 1, clientY: 260 });
    fireEvent.pointerUp(body, { pointerId: 1, clientY: 260 });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('cancels an active drag without dismissing on pointer cancellation', () => {
    const onClose = vi.fn();
    renderWithLanguage(
      <NovaBottomSheet isOpen onClose={onClose} title="Options">
        Sheet body
      </NovaBottomSheet>,
    );

    const handle = screen.getByTestId('nova-bottom-sheet-drag-handle');
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 260 });
    fireEvent.pointerCancel(handle, { pointerId: 1, clientY: 260 });

    expect(onClose).not.toHaveBeenCalled();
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
