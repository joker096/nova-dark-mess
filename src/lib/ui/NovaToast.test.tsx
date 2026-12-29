import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NovaToastProvider, useToast } from './NovaToast';

function ToastHarness({ onUndo }: { onUndo: () => void }) {
  const toast = useToast();
  return <button type="button" onClick={() => toast.show('Saved successfully', {
    duration: 60_000,
    undo: { label: 'Undo', onUndo },
  })}>Show toast</button>;
}

describe('NovaToast compact surface', () => {
  it('uses a low-blur toast with accessible undo and dismiss controls', () => {
    const onUndo = vi.fn();
    render(<NovaToastProvider><ToastHarness onUndo={onUndo} /></NovaToastProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    const card = screen.getByRole('status');
    expect(card.className).toContain('rounded-[10px]');
    expect(card.className).toContain('backdrop-blur-[2px]');
    expect(card.className).toContain('motion-reduce:animate-none');
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(undo.className).toContain('min-h-11');
    expect(undo.className).toContain('rounded-[8px]');
    const dismiss = screen.getByRole('button', { name: 'Dismiss notification' });
    expect(dismiss.className).toContain('h-11 w-11');
    expect(dismiss.className).toContain('rounded-[8px]');
    fireEvent.click(undo);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
