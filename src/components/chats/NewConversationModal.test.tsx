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
  contactsLabel: 'Contacts',
  cancelLabel: 'Cancel',
  directChatLabel: 'Add by fingerprint or link',
  directChatPlaceholder: 'Paste a Nova fingerprint or invite link',
  directChatSubmitLabel: 'Open personal chat',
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

  it('closes before invoking the group action', () => {
    const onClose = vi.fn();
    const onCreateGroup = vi.fn();
    render(<NewConversationModal {...baseProps} onClose={onClose} onCreateGroup={onCreateGroup} />);
    fireEvent.click(screen.getByRole('button', { name: 'New group' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onCreateGroup).toHaveBeenCalledOnce();
  });

  it('does not render while closed', () => {
    render(<NewConversationModal {...baseProps} isOpen={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

  it('opens the dedicated personal P2P input without invoking anonymous contacts', () => {
    const onOpenAnonymous = vi.fn();
    render(<NewConversationModal {...baseProps} onOpenAnonymous={onOpenAnonymous} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add by fingerprint or link' }));
    expect(screen.getByPlaceholderText('Paste a Nova fingerprint or invite link')).toBeInTheDocument();
    expect(onOpenAnonymous).not.toHaveBeenCalled();
  });
\n});\n