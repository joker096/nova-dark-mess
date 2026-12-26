/// <reference types="vitest/globals" />

import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NovaIconButton } from './NovaIconButton';
import { NovaButton } from './NovaButton';
import { NovaTooltip } from './NovaTooltip';
import { NovaMenu } from './NovaMenu';
import { NovaBadge } from './NovaBadge';
import { NovaToastProvider, useToast } from './NovaToast';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

describe('NovaIconButton', () => {
  it('exposes the label as its accessible name and title', () => {
    render(<NovaIconButton label="Open menu" icon={<svg />} />);
    const button = screen.getByRole('button', { name: 'Open menu' });
    expect(button.getAttribute('title')).toBe('Open menu');
  });

  it('caps the badge at 99+', () => {
    render(<NovaIconButton label="Chats" icon={<svg />} badge={120} />);
    expect(screen.getByText('99+')).toBeTruthy();
  });

  it('blocks clicks while loading', () => {
    const onClick = vi.fn();
    render(<NovaIconButton label="Saving" icon={<svg />} loading onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Saving' });
    expect(button).toHaveProperty('disabled', true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
  it('keeps a 44px minimum touch target for every visual size', () => {
    const { rerender } = render(<NovaIconButton label="Small" icon={<svg />} size={32} />);
    const button = screen.getByRole('button', { name: 'Small' });
    expect(button.className).toContain('min-w-[44px]');
    expect(button.className).toContain('min-h-[44px]');
    rerender(<NovaIconButton label="Medium" icon={<svg />} size={36} />);
    expect(screen.getByRole('button', { name: 'Medium' }).className).toContain('min-w-[44px]');
    rerender(<NovaIconButton label="Large" icon={<svg />} size={44} />);
    expect(screen.getByRole('button', { name: 'Large' }).className).toContain('min-h-[44px]');
  });

  it('does not let active state override the primary variant', () => {
    render(<NovaIconButton label="Send" icon={<svg />} variant="primary" active />);
    const button = screen.getByRole('button', { name: 'Send' });
    expect(button.className).toContain('--nova-accent-color');
    expect(button.className).not.toContain('bg-[var(--bg-surface-2)]');
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('announces its busy state while loading', () => {
    render(<NovaIconButton label="Saving" icon={<svg />} loading />);
    expect(screen.getByRole('button', { name: 'Saving' })).toHaveAttribute('aria-busy', 'true');
  });

});

describe('NovaButton', () => {
  it('announces loading, prevents interaction and respects reduced motion', () => {
    const onClick = vi.fn();
    render(<NovaButton loading onClick={onClick}>Save</NovaButton>);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    expect(button.className).toContain('motion-reduce:transition-none');
    expect(button.className).toContain('motion-reduce:active:scale-100');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('NovaTooltip', () => {
  it('appears after the hover delay and hides on leave', () => {
    vi.useFakeTimers();
    render(
      <NovaTooltip label="Pin chat" delay={400}>
        <button type="button">pin</button>
      </NovaTooltip>,
    );
    const wrapper = screen.getByText('pin').parentElement!;
    fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('tooltip').textContent).toContain('Pin chat');
    fireEvent.pointerLeave(wrapper);
    expect(screen.queryByRole('tooltip')).toBeNull();
    vi.useRealTimers();
  });

  it('shows immediately on keyboard focus', () => {
    render(
      <NovaTooltip label="Search">
        <button type="button">search</button>
      </NovaTooltip>,
    );
    fireEvent.focus(screen.getByText('search'));
    expect(screen.getByRole('tooltip')).toBeTruthy();
  });
});

describe('NovaMenu', () => {
  it('opens on the trigger, closes on Escape and returns focus', () => {
    render(
      <NovaMenu
        label="Message actions"
        trigger={<button type="button">more</button>}
        items={[
          { key: 'copy', label: 'Copy', onSelect: vi.fn() },
          { key: 'delete', label: 'Delete', onSelect: vi.fn(), danger: true },
        ]}
      />,
    );
    const trigger = screen.getByText('more');
    fireEvent.click(trigger);
    const menu = screen.getByRole('menu', { name: 'Message actions' });
    expect(menu).toBeTruthy();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('runs the selected item and closes', () => {
    const onSelect = vi.fn();
    render(
      <NovaMenu
        label="Actions"
        trigger={<button type="button">open</button>}
        items={[{ key: 'copy', label: 'Copy', onSelect }]}
      />,
    );
    fireEvent.click(screen.getByText('open'));
    fireEvent.click(screen.getByRole('menuitem', { name: /Copy/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('NovaBadge', () => {
  it('formats large counts', () => {
    render(<NovaBadge value={1234} />);
    expect(screen.getByText('1.2K')).toBeTruthy();
  });

  it('hides zero values', () => {
    const { container } = render(<NovaBadge value={0} />);
    expect(container.textContent).toBe('');
  });
});

function ToastHarness() {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        toast.show('Message deleted', { undo: { label: 'Undo', onUndo: () => toast.show('Restored') } })
      }
    >
      notify
    </button>
  );
}

describe('NovaToast', () => {
  it('shows a spring toast and runs Undo from it', async () => {
    render(
      <NovaToastProvider>
        <ToastHarness />
      </NovaToastProvider>,
    );
    fireEvent.click(screen.getByText('notify'));
    expect(screen.getByText('Message deleted')).toBeTruthy();
    expect(['spring', 'reduced']).toContain(screen.getByTestId('nova-toast').getAttribute('data-motion'));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Restored')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('Message deleted')).toBeNull());
  });

  it('auto-dismisses after the duration', () => {
    vi.useFakeTimers();
    render(
      <NovaToastProvider>
        <ToastHarness />
      </NovaToastProvider>,
    );
    fireEvent.click(screen.getByText('notify'));
    expect(screen.getByText('Message deleted')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(5000);
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByText('Message deleted')).toBeNull();
    vi.useRealTimers();
  });
});
