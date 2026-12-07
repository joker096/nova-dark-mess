import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useFocusTrap } from './useFocusTrap';

function FocusTrapHarness({ onEscape }: { onEscape?: () => void }) {
  const ref = useFocusTrap<HTMLDivElement>(true, onEscape);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-label="Test dialog">
      <button type="button">First action</button>
      <button type="button">Second action</button>
    </div>
  );
}

describe('useFocusTrap', () => {
  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
  });

  it('keeps the original body scroll state until the final nested trap closes', () => {
    document.body.style.overflow = 'scroll';
    const view = render(
      <>
        <FocusTrapHarness />
        <FocusTrapHarness />
      </>,
    );

    expect(document.body.style.overflow).toBe('hidden');
    view.rerender(<FocusTrapHarness />);
    expect(document.body.style.overflow).toBe('hidden');

    view.unmount();
    expect(document.body.style.overflow).toBe('scroll');
  });

  it('updates Escape handling without resetting the current focus', () => {
    const firstEscape = vi.fn();
    const latestEscape = vi.fn();
    const view = render(<FocusTrapHarness onEscape={firstEscape} />);
    const secondAction = screen.getByRole('button', { name: 'Second action' });

    secondAction.focus();
    view.rerender(<FocusTrapHarness onEscape={latestEscape} />);

    expect(document.activeElement).toBe(secondAction);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(firstEscape).not.toHaveBeenCalled();
    expect(latestEscape).toHaveBeenCalledTimes(1);
  });

  it('returns focus to the dialog if focus escapes before Tab navigation', () => {
    render(
      <>
        <button type="button">Outside action</button>
        <FocusTrapHarness />
      </>,
    );
    const firstAction = screen.getByRole('button', { name: 'First action' });
    screen.getByRole('button', { name: 'Outside action' }).focus();

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(firstAction);
  });
});
