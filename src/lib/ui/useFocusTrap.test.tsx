import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useFocusTrap } from './useFocusTrap';

function makeFocusableVisible(...elements: HTMLElement[]) {
  for (const element of elements) {
    Object.defineProperty(element, 'offsetParent', {
      configurable: true,
      get: () => document.body,
    });
  }
}

function FocusTrapHarness({ onEscape, label = 'Test dialog', active = true }: { onEscape?: () => void; label?: string; active?: boolean }) {
  const ref = useFocusTrap<HTMLDivElement>(active, onEscape);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-label={label}>
      <button type="button">First action {label}</button>
      <button type="button">Second action {label}</button>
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

  it('keeps focus inside a child dialog if its parent unmounts first', () => {
    const view = render(
      <>
        <FocusTrapHarness key="parent" label="Parent dialog" />
        <FocusTrapHarness key="child" label="Child dialog" />
      </>,
    );

    view.rerender(<FocusTrapHarness key="child" label="Child dialog" />);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'First action Child dialog' }),
    );
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('updates Escape handling without resetting the current focus', () => {
    const firstEscape = vi.fn();
    const latestEscape = vi.fn();
    const view = render(<FocusTrapHarness onEscape={firstEscape} />);
    const secondAction = screen.getByRole('button', { name: 'Second action Test dialog' });

    secondAction.focus();
    view.rerender(<FocusTrapHarness onEscape={latestEscape} />);

    expect(document.activeElement).toBe(secondAction);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(firstEscape).not.toHaveBeenCalled();
    expect(latestEscape).toHaveBeenCalledTimes(1);
  });

  it('wraps Tab from the final action to the first action', () => {
    render(<FocusTrapHarness />);
    const firstAction = screen.getByRole('button', { name: 'First action Test dialog' });
    const secondAction = screen.getByRole('button', { name: 'Second action Test dialog' });
    makeFocusableVisible(firstAction, secondAction);

    secondAction.focus();
    fireEvent.keyDown(document, { key: 'Tab' });

    expect(document.activeElement).toBe(firstAction);
  });

  it('wraps Shift+Tab from the first action to the final action', () => {
    render(<FocusTrapHarness />);
    const firstAction = screen.getByRole('button', { name: 'First action Test dialog' });
    const secondAction = screen.getByRole('button', { name: 'Second action Test dialog' });
    makeFocusableVisible(firstAction, secondAction);

    firstAction.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });

    expect(document.activeElement).toBe(secondAction);
  });

  it('restores focus to the previously focused control after the final dialog closes', () => {
    const view = render(
      <>
        <button type="button">Outside action</button>
        <FocusTrapHarness active={false} />
      </>,
    );
    screen.getByRole('button', { name: 'Outside action' }).focus();

    view.rerender(
      <>
        <button type="button">Outside action</button>
        <FocusTrapHarness />
      </>,
    );
    expect(screen.getByRole('button', { name: 'First action Test dialog' })).toHaveFocus();

    view.rerender(<button type="button">Outside action</button>);
    expect(screen.getByRole('button', { name: 'Outside action' })).toHaveFocus();
  });

  it('returns focus to the dialog if focus escapes before Tab navigation', () => {
    render(
      <>
        <button type="button">Outside action</button>
        <FocusTrapHarness />
      </>,
    );
    const firstAction = screen.getByRole('button', { name: 'First action Test dialog' });
    screen.getByRole('button', { name: 'Outside action' }).focus();

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(firstAction);
  });
});
