/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NewConversationModal } from './NewConversationModal';

const baseProps = {
  isOpen: true,
  dialogRef: createRef<HTMLDivElement>(),
  title: 'New conversation',
  anonymousLabel: 'Share contact',
  newGroupLabel: 'New group',
  cancelLabel: 'Cancel',
  directChatLabel: 'Add by fingerprint or link',
  directChatPlaceholder: 'Paste a Nova fingerprint or invite link',
  directChatSubmitLabel: 'Open personal chat',
  directChatErrorFallback: 'Something went wrong.',
  directChatInvalidError: 'That Nova ID or invite link is not valid. Check it and try again.',
  directChatDescription: 'Start an encrypted personal chat with a Nova ID.',
  directChatHintTitle: 'Where do I get this?',
  directChatHintBody: 'Ask the person to share their Nova ID or invite link.',
  directChatExample: 'nova_pk_…',
  contactsImportLabel: 'Import address book (.vcf)',
  contactsImportDescription: 'Imports names locally; it does not start a secure chat.',
  newGroupDescription: 'Start a group conversation.',
  anonymousDescription: 'Start a separate anonymous conversation.',
  onClose: vi.fn(),
  onCreateGroup: vi.fn(),
  onImportVCF: vi.fn(),
  onAddDirectChat: vi.fn().mockResolvedValue(undefined),
};

describe('NewConversationModal', () => {
  it('renders the dialog and its available actions', () => {
    render(<NewConversationModal {...baseProps} onClose={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'New conversation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add by fingerprint or link' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New group' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import address book (.vcf)' })).toBeInTheDocument();
  });

  it('keeps the VCF input mounted until a file is selected', () => {
    const onClose = vi.fn();
    const onImportVCF = vi.fn();
    render(
      <NewConversationModal
        {...baseProps}
        onClose={onClose}
        onImportVCF={onImportVCF}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Import address book \(\.vcf\)/ }));
    expect(onClose).not.toHaveBeenCalled();

    const input = document.getElementById('vcf-file-input') as HTMLInputElement | null;
    expect(input).not.toBeNull();
    const file = new File(
      ['BEGIN:VCARD\nVERSION:3.0\nFN:Alex Doe\nTEL:+15551112222\nEND:VCARD'],
      'contacts.vcf',
      { type: 'text/vcard' },
    );
    fireEvent.change(input!, { target: { files: [file] } });

    expect(onImportVCF).toHaveBeenCalledWith(file);
    expect(onClose).toHaveBeenCalledOnce();
    expect(input!.value).toBe('');
  });

  it('closes before invoking the group action', () => {
    const onClose = vi.fn();
    const onCreateGroup = vi.fn();
    render(<NewConversationModal {...baseProps} onClose={onClose} onCreateGroup={onCreateGroup} />);
    fireEvent.click(screen.getByRole('button', { name: 'New group' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onCreateGroup).toHaveBeenCalledOnce();
  });

  it('keeps the direct-entry back button at the standard touch size', () => {
    render(<NewConversationModal {...baseProps} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add by fingerprint or link' }));
    const back = screen.getByRole('button', { name: 'Cancel' });
    expect(back.className).toContain('min-h-11');
    expect(back.className).toContain('min-w-11');
  });

  it('keeps the dialog scrollable within short or zoomed viewports', () => {
    render(<NewConversationModal {...baseProps} />);
    const dialog = screen.getByRole('dialog', { name: 'New conversation' });
    expect(dialog.className).toContain('max-h-[calc(100dvh-var(--nova-safe-top)-var(--nova-safe-bottom))]');
    expect(dialog.className).toContain('overflow-y-auto');
    expect(dialog.className).toContain('overscroll-contain');
    expect(dialog.className).toContain('nova-new-conversation-dialog');
    expect(dialog.className).toContain('rounded-t-[14px]');
    expect(dialog.className).toContain('sm:rounded-[14px]');
    expect(dialog.className).toContain('motion-reduce:animate-none');
    expect(screen.getByTestId('new-conversation-add-direct').className).toContain('nova-new-conversation-option');
    expect(screen.getByRole('button', { name: 'New group' }).className).toContain('nova-new-conversation-option');
    expect(screen.getByTestId('new-conversation-create-group')).toBeTruthy();
  });

  it('does not render while closed', () => {
    render(<NewConversationModal {...baseProps} isOpen={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the dedicated personal P2P input without invoking anonymous contacts', () => {
    const onOpenAnonymous = vi.fn();
    render(<NewConversationModal {...baseProps} onOpenAnonymous={onOpenAnonymous} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add by fingerprint or link' }));
    expect(screen.getByPlaceholderText('Paste a Nova fingerprint or invite link')).toBeInTheDocument();
    expect(onOpenAnonymous).not.toHaveBeenCalled();
  });
});
