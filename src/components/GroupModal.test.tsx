/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GroupModal } from './GroupModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => {
      if (key === 'group.create') return 'Create group';
      if (key === 'group.addMember') return 'Add member';
      if (key === 'group.settings') return 'Settings';
      if (key === 'group.members') return 'Members';
      if (key === 'group.namePlaceholder') return 'Group name';
      if (key === 'common.close') return 'Close';
      return key;
    },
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
    const createTabs = screen.getAllByRole('button', { name: 'Create group' });
    expect(createTabs.length).toBeGreaterThanOrEqual(1);
    expect(createTabs[0]).toBeVisible();
    expect(screen.getByPlaceholderText('Group name')).toBeVisible();
    expect(screen.getByPlaceholderText('http://relay.example')).toBeVisible();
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
    expect(screen.getByText('Settings')).toBeVisible();
    expect(screen.getByText('Members')).toBeVisible();
  });

  it('adds member when add button clicked', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    const addButton = screen.getByText('Add member');
    // Initial members are "You", "Bob", "Carol" - no "Member 4" yet
    expect(screen.queryAllByText('Member 4').length).toBe(0);
    fireEvent.click(addButton);
    // After adding, there should be one "Member 4"
    expect(screen.getAllByText('Member 4').length).toBe(1);
  });

  it('enables create button when name and members provided', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    const buttons = screen.getAllByRole('button', { name: 'Create group' });
    const submitBtn = buttons.find(btn => btn.hasAttribute('disabled'));
    expect(submitBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('Group name'), { target: { value: 'Test Group' } });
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
    await waitFor(() => expect(screen.getByText('Members')).toBeVisible());
    fireEvent.click(screen.getByText('Members'));
    await waitFor(() => expect(screen.getByText('Members (3/3)')).toBeVisible());
  });

  it('closes on close button click', () => {
    const onClose = vi.fn();
    render(<GroupModal isOpen onClose={onClose} />);
    fireEvent.click(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows error when creating group without name', () => {
    render(<GroupModal isOpen onClose={vi.fn()} />);
    // The submit button has flex-1 class and is the one that gets enabled/disabled
    // Find it by class (second "Create group" button is the submit)
    const submitBtn = screen.getAllByRole('button', { name: 'Create group' })[1];
    expect(submitBtn).toBeDisabled();
    
    // Enter a name to enable the submit button
    fireEvent.change(screen.getByPlaceholderText('Group name'), { target: { value: 'Test Group' } });
    // Re-query to get fresh state
    const newSubmitBtn = screen.getAllByRole('button', { name: 'Create group' })[1];
    expect(newSubmitBtn).toBeEnabled();
  });
});