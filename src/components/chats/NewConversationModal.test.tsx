/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NewConversationModal } from './NewConversationModal';

const baseProps = {
  isOpen: true,
  dialogRef: createRef<HTMLDivElement>(),
  title: 'New conversation',
  anonymousLabel: 'Share contact',
  newGroupLabel: 'New group',
  contactsLabel: 'Contacts',
  cancelLabel: 'Cancel',
  directChatLabel: 'Add by fingerprint or link',
  directChatPlaceholder: 'Paste a Nova fingerprint or invite link',
  directChatSubmitLabel: 'Open personal chat',
  directChatErrorFallback: 'An unknown error occurred',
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
    expect(screen.getByRole('button', { name: 'Contacts (VCF)' })).toBeInTheDocument();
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

    fireEvent.click(screen.getByRole('button', { name: 'Contacts (VCF)' }));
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

  it('uses the localized fallback when adding a direct chat rejects with a non-Error value', async () => {
    const onAddDirectChat = vi.fn().mockRejectedValue('unexpected failure');
    render(<NewConversationModal {...baseProps} onAddDirectChat={onAddDirectChat} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add by fingerprint or link' }));
    fireEvent.change(screen.getByTestId('direct-chat-invite-input'), { target: { value: 'nova://invite?fp=test' } });
    fireEvent.click(screen.getByTestId('direct-chat-invite-submit'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('An unknown error occurred'));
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
