/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithLanguage } from '../../test/renderWithLanguage';
import { NovaComposer } from './NovaComposer';

describe('NovaComposer', () => {
  it('hides attachment controls when no attachment action is available', () => {
    renderWithLanguage(<NovaComposer value="" onChange={vi.fn()} onSend={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();
  });

  it('places the reply preview above the composer controls', () => {
    renderWithLanguage(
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
    expect(previewRow?.nextElementSibling).toContainElement(screen.getByRole('button', { name: 'Attach file' }));
  });

  it('uses accessible touch-sized attachment and emoji controls', () => {
    renderWithLanguage(<NovaComposer value="" onChange={vi.fn()} onSend={vi.fn()} onAttach={vi.fn()} onVoiceStart={vi.fn()} />);
    for (const label of ['Attach file', 'Emojis', 'Record voice message']) {
      const button = screen.getByRole('button', { name: label });
      expect(button).toHaveClass('min-h-11', 'min-w-11');
      expect(button).toHaveClass('focus-visible:ring-2');
    }
  });

  it('keeps the voice control mounted through a complete pointer recording gesture', () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    renderWithLanguage(
      <NovaComposer
        value=""
        onChange={vi.fn()}
        onSend={vi.fn()}
        onVoiceStart={onVoiceStart}
        onVoiceEnd={onVoiceEnd}
      />,
    );
    const voice = screen.getByRole('button', { name: 'Record voice message' });
    fireEvent.pointerDown(voice, { pointerId: 1, pointerType: 'touch' });
    expect(onVoiceStart).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Stop and preview' })).toBe(voice);
    fireEvent.pointerUp(voice, { pointerId: 1, pointerType: 'touch' });
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Record voice message' })).toBe(voice);
  });

  it('closes the emoji panel after inserting a selection', () => {
    const onChange = vi.fn();
    renderWithLanguage(<NovaComposer value="" onChange={onChange} onSend={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Emojis' }));
    expect(screen.getByRole('group', { name: 'Emojis' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '😀' }));
    expect(onChange).toHaveBeenCalledWith('😀');
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Emojis' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('uses the localized default placeholder', () => {
    renderWithLanguage(<NovaComposer value="" onChange={vi.fn()} onSend={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'Type a message...' })).toBeInTheDocument();
  });

  it('preserves an explicit placeholder override', () => {
    renderWithLanguage(<NovaComposer value="" onChange={vi.fn()} onSend={vi.fn()} placeholder="Write to Alex" />);
    expect(screen.getByRole('textbox', { name: 'Write to Alex' })).toBeInTheDocument();
  });

  it('uses the localized send action label for non-empty drafts', () => {
    renderWithLanguage(<NovaComposer value="Hello" onChange={vi.fn()} onSend={vi.fn()} showVoice={false} />);
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument();
  });
  it('does not send when Enter is used to confirm an IME composition', () => {
    const onSend = vi.fn();
    renderWithLanguage(<NovaComposer value="draft" onChange={vi.fn()} onSend={onSend} showVoice={false} />);
    const input = screen.getByRole('textbox');

    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', isComposing: true, keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', isComposing: false, keyCode: 13 });
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(input).toHaveAttribute('dir', 'auto');
  });

  it('does not expose a send action for an empty draft', () => {
    renderWithLanguage(<NovaComposer value="   " onChange={vi.fn()} onSend={vi.fn()} showVoice={false} />);
    expect(screen.queryByRole('button', { name: 'Send message' })).toBeNull();
  });
});
