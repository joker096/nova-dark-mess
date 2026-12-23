/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createRef } from 'react';
import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GroupJoinRequest } from '../../lib/social/groupJoinRequests';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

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
  beforeEach(() => { motionPreference.reduced = true; });
  it('renders the empty roster and admin add-member controls', () => {
    renderPanel();
    expect(screen.getByTestId('group-members-dialog')).toBeInTheDocument();
    expect(screen.getByText('chat.noMembers')).toBeInTheDocument();
    expect(screen.getByLabelText('chat.memberFingerprint')).toBeInTheDocument();
  });

  it('closes from the backdrop but keeps clicks inside the dialog contained', () => {
    const { props } = renderPanel();
    fireEvent.click(screen.getByTestId('group-members-dialog'));
    expect(props.onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('group-members-dialog').parentElement!);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('disables entrance motion and action transitions for reduced-motion users', () => {
    const { props } = renderPanel({
      groupMembers: ['member-1'],
      groupInvite: { token: 'token', link: 'nova://invite/token' },
      pendingJoinRequests: [{ fingerprint: 'pending-1', status: 'pending', createdAt: 1 }],
    });

    const overlay = screen.getByTestId('group-members-dialog').parentElement;
    expect(overlay).toHaveAttribute('data-reduced-motion', 'true');
    expect(screen.getByRole('button', { name: 'common.close' }).className)
      .toContain('motion-reduce:transition-none');
    expect(screen.getByRole('button', { name: 'chat.approveJoinRequest: pending-1' }).className)
      .toContain('motion-reduce:transition-none');
    expect(screen.getByRole('button', { name: 'chat.removeMember: member-1' }).className)
      .toContain('motion-reduce:transition-none');
    expect(screen.getByRole('button', { name: 'chat.inviteRegenerate' }).className)
      .toContain('motion-reduce:transition-none');
    expect(screen.getByRole('button', { name: 'chat.inviteCopy' }).className)
      .toContain('motion-reduce:transition-none');
    expect(screen.getByRole('button', { name: 'chat.addMember' }).className)
      .toContain('motion-reduce:transition-none');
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
