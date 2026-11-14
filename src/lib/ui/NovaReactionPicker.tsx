
import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NovaIconButton } from './NovaIconButton';
import { useShortcuts, useShortcutLabel } from '../../hooks/useShortcuts';
import { Smile } from 'lucide-react';

export interface NovaReactionPickerProps {
  /** Element that opens the picker; it receives the click and aria wiring. */
  trigger: ReactElement;
  /** Accessible name of the popup. */
  label: string;
  /** List of emojis to display in the picker. */
  emojis: string[];
  onSelect: (emoji: string) => void;
  align?: 'start' | 'end';
}

/**
 * Portaled emoji picker shared by message actions and channel posts.
 *
 * Portal keeps the popup out of scroll containers, focus returns to the
 * trigger on close, and arrow keys move between rows.
 */
export function NovaReactionPicker({
  trigger,
  label,
  emojis,
  onSelect,
  align = 'end',
}: NovaReactionPickerProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const pickerId = useId();

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setPosition(null);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const pickerWidth = pickerRef.current?.offsetWidth ?? 200;
    const pickerHeight = pickerRef.current?.offsetHeight ?? 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const anchorLeft = align === 'end' ? rect.right - pickerWidth : rect.left;
    const left = Math.min(Math.max(anchorLeft, 8), Math.max(8, viewportWidth - pickerWidth - 8));
    const openUpwards = rect.bottom + 6 + pickerHeight > viewportHeight - 8;
    const next = openUpwards
      ? { bottom: viewportHeight - rect.top + 6, left }
      : { top: rect.bottom + 6, left };
    setPosition((current) =>
      current &&
      current.left === next.left &&
      current.top === next.top &&
      current.bottom === next.bottom
        ? current
        : next,
    );
  }, [open, align, position?.left, position?.top, position?.bottom]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (pickerRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      close(false);
    };

    const focusFirst = () => {
      const rows = pickerRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
      rows?.[0]?.focus();
    };
    const frame = requestAnimationFrame(focusFirst);

    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [open, close]);

  const onPickerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      pickerRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [],
    );
    const index = buttons.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const numCols = 8; // Assuming 8 columns for emoji grid
      let nextIndex = index;

      if (event.key === 'ArrowDown') nextIndex = (index + numCols) % buttons.length;
      if (event.key === 'ArrowUp') nextIndex = (index - numCols + buttons.length) % buttons.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + buttons.length) % buttons.length;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % buttons.length;
      
      buttons[nextIndex]?.focus();
      return;
    }
    if (event.key === 'Tab') {
      close(false);
    }
  };

  const triggerNode = cloneElement(trigger as ReactElement<Record<string, unknown>>, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const innerRef = (trigger as unknown as { ref?: unknown }).ref;
      if (typeof innerRef === 'function') (innerRef as (node: HTMLElement | null) => void)(node);
    },
    onClick: (event: React.MouseEvent) => {
      event.stopPropagation();
      (trigger.props as { onClick?: (event: React.MouseEvent) => void }).onClick?.(event);
      setOpen((current) => !current);
    },
    'aria-haspopup': 'listbox',
    'aria-expanded': open,
    'aria-controls': open ? pickerId : undefined,
  });

  return (
    <>
      {triggerNode}
      {open &&
        position &&
        createPortal(
          <div
            ref={pickerRef}
            id={pickerId}
            role="listbox"
            aria-label={label}
            onKeyDown={onPickerKeyDown}
            className="fixed z-[90] min-w-[280px] rounded-xl border border-white/10 bg-[#141520] p-1 shadow-2xl shadow-black/80"
            style={{
              top: position.top,
              bottom: position.bottom,
              left: position.left,
              transform: align === 'end' ? 'translateX(-100%)' : undefined,
            }}
          >
            <div className="grid grid-cols-8 gap-1 p-2">
              {emojis.map((emoji) => (
                <NovaIconButton
                  key={emoji}
                  icon={<span className="text-xl leading-none">{emoji}</span>}
                  label={emoji}
                  onClick={() => {
                    onSelect(emoji);
                    close();
                  }}
                  className="w-8 h-8 flex items-center justify-center text-xl transition hover:bg-white/10 rounded-lg"
                />
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
