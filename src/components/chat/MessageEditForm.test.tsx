/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MessageEditForm } from './MessageEditForm';

const translate = (key: string) => key;

describe('MessageEditForm', () => {
  it('updates text and saves with the button', () => {
    const onChange = vi.fn();
    const onSave = vi.fn();
    render(
      <MessageEditForm value="Draft" translate={translate} onChange={onChange} onSave={onSave} onCancel={vi.fn()} />,
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    expect(onChange).toHaveBeenCalledWith('Updated');
    expect(onSave).toHaveBeenCalledOnce();
  });

  it('keeps the editor and both actions touch-friendly with visible keyboard focus', () => {
    render(
      <MessageEditForm
        value="Draft"
        translate={translate}
        onChange={vi.fn()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    const input = screen.getByRole('textbox');
    expect(input.className).toContain('min-h-11');
    expect(input.className).toContain('focus-visible:ring-2');
    for (const action of screen.getAllByRole('button')) {
      expect(action.className).toContain('min-h-11');
      expect(action.className).toContain('min-w-11');
      expect(action.className).toContain('focus-visible:ring-2');
    }
  });

  it('saves on Enter but preserves newlines on Shift+Enter', () => {
    const onSave = vi.fn();
    render(
      <MessageEditForm value="Draft" translate={translate} onChange={vi.fn()} onSave={onSave} onCancel={vi.fn()} />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSave).toHaveBeenCalledOnce();
  });

  it('cancels on Escape and from the cancel button', () => {
    const onCancel = vi.fn();
    render(
      <MessageEditForm value="Draft" translate={translate} onChange={vi.fn()} onSave={vi.fn()} onCancel={onCancel} />,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
