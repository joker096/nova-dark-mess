/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GroupModal } from './GroupModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../hooks/useSecurity', () => ({
  useSecurity: () => ({
    encryptAndSendMessage: vi.fn(),
    identity: { fingerprint: 'test-fingerprint' },
  }),
}));

vi.mock('../hooks/useAccount', () => ({
  useAccount: () => ({
    account: { displayName: 'TestUser', avatar: 'https://example.com/avatar.png' },
  }),
}));

vi.mock('../lib/anon/groups', () => ({
  createGroupSession: vi.fn().mockResolvedValue({
    id: 'g_test123',
    version: 1,
    keyJwk: {},
    members: [],
    createdAt: Date.now(),
    rotatedAt: Date.now(),
  }),
  rotateGroupSession: vi.fn().mockResolvedValue({
    id: 'g_test123',
    version: 2,
    keyJwk: {},
    members: [],
    createdAt: Date.now(),
    rotatedAt: Date.now(),
  }),
  distributeGroupSession: vi.fn().mockResolvedValue({ delivered: ['m1', 'm2'], failed: [] }),
  sendEncryptedGroupMessage: vi.fn().mockResolvedValue({ delivered: ['m1', 'm2'], failed: [] }),
}));

vi.mock('../lib/anon/transport', () => ({
  createAnonTransport: vi.fn(() => ({})),
}));

vi.mock('../lib/anon/relay', () => {
  class MockInMemoryAnonRelay {
    createQueue = () => ({
      queueId: 'q_test123',
      tokens: { senderToken: 'sender', recipientToken: 'recipient' },
      signingKey: 'signingKey',
      inviteToken: 'inviteToken',
    });
  }
  return {
    InMemoryAnonRelay: MockInMemoryAnonRelay,
  };
});

vi.mock('@noble/curves/ed25519.js', () => ({
  x25519: {
    utils: { randomSecretKey: () => new Uint8Array(32) },
    getPublicKey: () => new Uint8Array(32),
  },
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ className }: { className?: string }) => <div className={className} data-testid="lazy-media" />,
}));

describe('GroupModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders nothing when closed', () => {
    const { container } = render(<GroupModal isOpen={false} onClose={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders create tab on fresh open', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    // Check for the create tab button (first button with this role)
    const createTabs = screen.getAllByRole('button', { name: 'group.create' });
    expect(createTabs.length).toBeGreaterThanOrEqual(1);
    expect(createTabs[0]).toBeVisible();
    const dialog = screen.getByRole('dialog');
    const header = dialog.querySelector('.nova-group-header') as HTMLElement;
    const title = screen.getByRole('heading', { name: 'group.create' });
    const tabs = dialog.querySelector('.nova-group-tabs') as HTMLElement;
    expect(header.className).toContain('min-w-0');
    expect(header.className).toContain('gap-2');
    expect(title.className).toContain('break-words');
    expect(title.className).toContain('flex-1');
    expect(tabs.className).toContain('flex-wrap');
    expect(dialog.querySelectorAll('.nova-group-tab')).toHaveLength(3);
    dialog.querySelectorAll('.nova-group-tab').forEach((tab) => {
      expect((tab as HTMLElement).className).toContain('min-w-0');
      expect((tab as HTMLElement).className).toContain('min-h-11');
    });
    expect(dialog.className).toContain('nova-group-dialog');
    expect(dialog.className).toContain('rounded-t-[14px]');
    expect(dialog.className).toContain('max-h-[90dvh]');
    expect(dialog.className).toContain('overscroll-contain');
    expect(dialog.className).toContain('safe-area-inset-bottom');
    expect(dialog.parentElement?.className).toContain('backdrop-blur-[2px]');
    expect(dialog.parentElement?.className).toContain('items-end');
    expect(dialog.querySelector('.nova-group-tabs')).toBeTruthy();
    expect(dialog.querySelector('.nova-group-close')?.className).toContain('min-h-11');
    expect(dialog.querySelectorAll('.nova-group-tab')[0].className).toContain('min-h-11');
    const nameInput = screen.getByPlaceholderText('group.name');
    const relayInput = screen.getByPlaceholderText('group.relayUrl');
    expect(nameInput).toBeVisible();
    expect(nameInput.className).toContain('min-h-11');
    expect(nameInput.className).toContain('rounded-[8px]');
    expect(relayInput.className).toContain('min-h-11');
    const memberRows = dialog.querySelectorAll('[data-testid="group-member-list"] label');
    expect(memberRows.length).toBeGreaterThan(0);
    expect((memberRows[0] as HTMLElement).className).toContain('rounded-[10px]');
    expect(createTabs[0].className).toContain('min-h-11');
  });

  it('shows members tab when existing group provided', () => {
    const mockSession = {
      id: 'g_test123',
      version: 1,
      keyJwk: {},
      members: ['q1', 'q2'],
      createdAt: Date.now(),
      rotatedAt: Date.now(),
    };
    const existingGroup = {
      id: 'g_test123',
      name: 'Test Group',
      session: mockSession,
      members: [],
      relayUrl: 'http://localhost',
    };

    render(<GroupModal isOpen existingGroup={existingGroup} onClose={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'group.settings' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'group.settings' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'group.members' })).toBeVisible();
  });

  it('adds member when add button clicked', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    const addButton = screen.getByText('group.addMember');
    // Initial members are "You", "Bob", "Carol" - no "Member 4" yet
    expect(screen.queryAllByText('Member 4').length).toBe(0);
    fireEvent.click(addButton);
    // After adding, there should be one "Member 4"
    expect(screen.getAllByText('Member 4').length).toBe(1);
  });

  it('enables create button when name and members provided', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    const buttons = screen.getAllByRole('button', { name: 'group.create' });
    const submitBtn = buttons.find(btn => btn.hasAttribute('disabled'));
    expect(submitBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('group.name'), { target: { value: 'Test Group' } });
    expect(submitBtn).toBeEnabled();
  });

  it('opens members tab and shows members list', async () => {
    const mockSession = {
      id: 'g_test123',
      version: 1,
      keyJwk: {},
      members: ['q1', 'q2'],
      createdAt: Date.now(),
      rotatedAt: Date.now(),
    };
    const existingGroup = {
      id: 'g_test123',
      name: 'Test Group',
      session: mockSession,
      members: [
        { memberId: 'm1', invite: { queueId: 'q1', v: 1, relayUrl: '', senderToken: '', signingKey: '', recipientPublicKey: '', inviteToken: '', expiresAt: 0 }, displayName: 'User 1' },
        { memberId: 'm2', invite: { queueId: 'q2', v: 1, relayUrl: '', senderToken: '', signingKey: '', recipientPublicKey: '', inviteToken: '', expiresAt: 0 }, displayName: 'User 2' },
        { memberId: 'm3', invite: { queueId: 'q3', v: 1, relayUrl: '', senderToken: '', signingKey: '', recipientPublicKey: '', inviteToken: '', expiresAt: 0 }, displayName: 'User 3' },
      ],
      relayUrl: 'http://localhost',
    };

    render(<GroupModal isOpen existingGroup={existingGroup} onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByText('group.members')).toBeVisible());
    fireEvent.click(screen.getByText('group.members'));
    await waitFor(() => expect(screen.getByText('group.members (3)')).toBeVisible());
  });

  it('keeps group management actions compact and touch accessible', async () => {
    const mockSession = {
      id: 'g_test123',
      version: 1,
      keyJwk: {},
      members: ['q1', 'q2'],
      createdAt: Date.now(),
      rotatedAt: Date.now(),
    };
    const existingGroup = {
      id: 'g_test123',
      name: 'Test Group',
      session: mockSession,
      members: [],
      relayUrl: 'http://localhost',
    };

    render(<GroupModal isOpen existingGroup={existingGroup} onClose={vi.fn()} />);

    const addMember = screen.getByTestId('group-add-member');
    expect(addMember.className).toContain('min-h-11');
    expect(addMember.className).toContain('rounded-[8px]');

    // Rotation and test-message controls live in Members.
    await waitFor(() => expect(screen.getByTestId('group-rotate-key')).toBeVisible());
    for (const testId of ['group-rotate-key', 'group-send-test-message']) {
      const button = screen.getByTestId(testId);
      expect(button).toBeVisible();
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('rounded-[8px]');
      expect(button.className).toContain('motion-reduce:transition-none');
    }

    // Destructive and import/export controls belong to Manage.
    fireEvent.click(screen.getByRole('button', { name: 'group.manage' }));
    await waitFor(() => expect(screen.getByTestId('group-delete')).toBeVisible());
    for (const testId of ['group-delete', 'group-export', 'group-import']) {
      const button = screen.getByTestId(testId);
      expect(button).toBeVisible();
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('rounded-[8px]');
      expect(button.className).toContain('motion-reduce:transition-none');
    }
  });

  it('closes on close button click', () => {
    const onClose = vi.fn();
    render(<GroupModal isOpen onClose={onClose} />);
    fireEvent.click(screen.getByLabelText('common.close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows error when creating group without name', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    // The submit button should be disabled when group name is empty (members are pre-populated)
    const buttons = screen.getAllByRole('button', { name: 'group.create' });
    const submitBtn = buttons.find(btn => btn.hasAttribute('disabled'));
    expect(submitBtn).toBeDefined();
    expect(submitBtn).toBeDisabled();
    
    // Enter a name to enable the button
    fireEvent.change(screen.getByPlaceholderText('group.name'), { target: { value: 'Test Group' } });
    expect(submitBtn).toBeEnabled();
  });
});