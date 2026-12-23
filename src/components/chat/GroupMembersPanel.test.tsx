/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GroupJoinRequest } from '../../lib/social/groupJoinRequests';
import { GroupMembersPanel } from './GroupMembersPanel';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

function renderPanel(overrides: Partial<ComponentProps<typeof GroupMembersPanel>> = {}) {
  const props: React.ComponentProps<typeof GroupMembersPanel> = {
    dialogRef: createRef<HTMLDivElement>(),
    groupMembers: [],
    groupRoles: {},
    pendingJoinRequests: [],
    currentUserIsGroupAdmin: true,
    localFingerprint: 'local-user',
    groupInvite: null,
    newMemberFingerprint: '',
    onNewMemberFingerprintChange: vi.fn(),
    onClose: vi.fn(),
    onApproveJoinRequest: vi.fn(),
    onRejectJoinRequest: vi.fn(),
    onToggleGroupRole: vi.fn(),
    onRemoveGroupMember: vi.fn(),
    onRegenerateGroupInvite: vi.fn(),
    onCopyGroupInvite: vi.fn(),
    onAddGroupMember: vi.fn(),
    ...overrides,
  };
  return { ...render(<GroupMembersPanel {...props} />), props };
}

describe('GroupMembersPanel', () => {
  it('renders the empty roster and admin add-member controls', () => {
    renderPanel();
    expect(screen.getByTestId('group-members-dialog')).toBeInTheDocument();
    expect(screen.getByText('chat.noMembers')).toBeInTheDocument();
    expect(screen.getByLabelText('chat.memberFingerprint')).toBeInTheDocument();
  });

  it('closes from the backdrop but keeps clicks inside the dialog contained', () => {
    const { props } = renderPanel();
    fireEvent.click(screen.getByTestId('group-members-dialog').parentElement!);
    expect(props.onClose).toHaveBeenCalledTimes(1);
    props.onClose.mockClear();
    fireEvent.click(screen.getByTestId('group-members-dialog'));
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('keeps roster mutations unavailable to non-admins', () => {
    renderPanel({ currentUserIsGroupAdmin: false, groupMembers: ['member-1'] });
    expect(screen.getByText('chat.adminOnly')).toBeInTheDocument();
    expect(screen.queryByLabelText('chat.memberFingerprint')).toBeNull();
    expect(screen.getByRole('button', { name: 'chat.removeMember: member-1' })).toBeDisabled();
  });

  it('exposes approval and rejection actions for pending join requests', () => {
    const requests: GroupJoinRequest[] = [
      { fingerprint: 'pending-1', status: 'pending', createdAt: 1 },
    ];
    const { props } = renderPanel({ pendingJoinRequests: requests });
    fireEvent.click(screen.getByRole('button', { name: 'chat.approveJoinRequest: pending-1' }));
    fireEvent.click(screen.getByRole('button', { name: 'chat.rejectJoinRequest: pending-1' }));
    expect(props.onApproveJoinRequest).toHaveBeenCalledWith('pending-1');
    expect(props.onRejectJoinRequest).toHaveBeenCalledWith('pending-1');
  });
});
