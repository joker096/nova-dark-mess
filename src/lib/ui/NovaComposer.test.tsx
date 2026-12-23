/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaComposer } from './NovaComposer';

describe('NovaComposer', () => {
  it('hides attachment controls when no attachment action is available', () => {
    render(<NovaComposer value="" onChange={vi.fn()} onSend={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Attach' })).toBeNull();
  });

  it('places the reply preview above the composer controls', () => {
    render(
      <NovaComposer
        value=""
        onChange={vi.fn()}
        onSend={vi.fn()}
        onAttach={vi.fn()}
        replyTo={{ id: 'message-1', name: 'Alex', text: 'Original message' }}
      />,
    );

    const preview = screen.getByText('Original message');
    const previewRow = preview.parentElement?.parentElement?.parentElement;
    const composer = previewRow?.parentElement;
    expect(composer).toHaveClass('flex', 'flex-col', 'items-stretch', 'relative');
    expect(previewRow?.nextElementSibling).toContainElement(screen.getByRole('button', { name: 'Attach' }));
  });

  it('uses accessible touch-sized attachment and emoji controls', () => {
    render(<NovaComposer value="" onChange={vi.fn()} onSend={vi.fn()} onAttach={vi.fn()} onVoiceStart={vi.fn()} />);
    for (const label of ['Attach', 'Emoji', 'Voice message']) {
      const button = screen.getByRole('button', { name: label });
      expect(button).toHaveClass('min-h-11', 'min-w-11');
      expect(button).toHaveClass('focus-visible:ring-2');
    }
  });

  it('disables input and control transitions and emoji scaling for reduced motion', () => {
    const { rerender } = render(
      <NovaComposer
        value=""
        onChange={vi.fn()}
        onSend={vi.fn()}
        onAttach={vi.fn()}
        onVoiceStart={vi.fn()}
      />,
    );

    const attach = screen.getByRole('button', { name: 'Attach' });
    const emoji = screen.getByRole('button', { name: 'Emoji' });
    const voice = screen.getByRole('button', { name: 'Voice message' });
    const input = screen.getByRole('textbox');

    expect(attach.className).toContain('motion-reduce:transition-none');
    expect(emoji.className).toContain('motion-reduce:transition-none');
    expect(attach.className).toContain('motion-reduce:active:scale-100');
    expect(voice.className).toContain('motion-reduce:transition-none');
    expect(input.className).toContain('motion-reduce:transition-none');

    fireEvent.click(emoji);
    const emojiChoice = screen.getByRole('button', { name: '😀' });
    expect(emojiChoice.className).toContain('motion-reduce:transition-none');
    expect(emojiChoice.className).toContain('motion-reduce:hover:scale-100');

    rerender(
      <NovaComposer
        value="draft"
        onChange={vi.fn()}
        onSend={vi.fn()}
        showVoice={false}
      />,
    );
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send.className).toContain('motion-reduce:transition-none');
    expect(send.className).toContain('motion-reduce:active:scale-100');
  });

  it('keeps the voice control mounted through a complete pointer recording gesture', () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    render(
      <NovaComposer
        value=""
        onChange={vi.fn()}
        onSend={vi.fn()}
        onVoiceStart={onVoiceStart}
        onVoiceEnd={onVoiceEnd}
      />,
    );
    const voice = screen.getByRole('button', { name: 'Voice message' });
    fireEvent.pointerDown(voice, { pointerId: 1, pointerType: 'touch' });
    expect(onVoiceStart).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Stop voice message' })).toBe(voice);
    fireEvent.pointerUp(voice, { pointerId: 1, pointerType: 'touch' });
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Voice message' })).toBe(voice);
  });

  it('closes the emoji panel after inserting a selection', () => {
    const onChange = vi.fn();
    render(<NovaComposer value="" onChange={onChange} onSend={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Emoji' }));
    expect(screen.getByRole('group', { name: 'Emoji picker' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '😀' }));
    expect(onChange).toHaveBeenCalledWith('😀');
    expect(screen.queryByRole('group', { name: 'Emoji picker' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Emoji' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not send when Enter is used to confirm an IME composition', () => {
    const onSend = vi.fn();
    render(<NovaComposer value="draft" onChange={vi.fn()} onSend={onSend} showVoice={false} />);
    const input = screen.getByRole('textbox');

    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', isComposing: true, keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', isComposing: false, keyCode: 13 });
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(input).toHaveAttribute('dir', 'auto');
  });

  it('does not expose a send action for an empty draft', () => {
    render(<NovaComposer value="   " onChange={vi.fn()} onSend={vi.fn()} showVoice={false} />);
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
  });
});
