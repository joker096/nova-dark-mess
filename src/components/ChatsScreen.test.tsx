/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ChatsScreen } from './ChatsScreen';
import { FolderModal } from './FolderModal';
import type { ParsedContact } from '../lib/contacts/vcfParser';
import { selectFolder } from '../lib/chat/folders';
import { chatFoldersStore } from '../hooks/useChatFoldersStore';
import { invalidateCachedItem } from '../lib/storage/localStorageCache';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../hooks/useAccount', () => ({
  useAccount: () => ({
    account: { nickname: 'Test User', displayName: 'Test User', id: 'test', version: 1, phone: '', avatar: '', status: 'Online', bio: '', createdAt: Date.now() },
    accounts: [],
    activeAccount: { nickname: 'Test User', displayName: 'Test User', id: 'test', version: 1, phone: '', avatar: '', status: 'Online', bio: '', createdAt: Date.now() },
    switchAccount: vi.fn(),
    addAccount: vi.fn(),
    removeAccount: vi.fn(),
    updateAccount: vi.fn(),
  }),
}));

vi.mock('../hooks/useHiddenChats', () => ({
  useHiddenChats: () => ({
    hiddenChatIds: new Set(),
    toggleHidden: vi.fn(),
    isChatHidden: vi.fn(() => false),
  }),
}));

vi.mock('../data/mockMessengerData', () => ({
  MOCK_STORIES: [],
  MOCK_CHATS: [
    { id: 'katie', name: 'Katie Rogers', lastMessage: 'Hey!', time: '10:00', unread: 1, isGroup: false },
    { id: 'kurt', name: 'Kurt Williamson', lastMessage: 'OK', time: '09:00', unread: 0, isGroup: false },
  ],
  CONVERSATION_HISTORIES: {},
  registerCreatedGroups: vi.fn(),
}));

vi.mock('../lib/messaging/drafts', () => ({
  getAllDrafts: vi.fn(() => ({})),
  subscribeDraftChanges: vi.fn(),
}));

vi.mock('../lib/contacts/importedContacts', () => ({
  addImportedContacts: vi.fn(),
  IMPORTED_CONTACTS_CHANGED_EVENT: 'test-event',
  loadImportedContacts: vi.fn(() => []),
}));

vi.mock('../lib/social/store', () => ({
  getStoryFeed: vi.fn(() => []),
  isStoryScheduled: vi.fn(() => false),
}));

vi.mock('../lib/social/groupRoles', () => ({
  isGroupAdmin: vi.fn(() => false),
  loadGroupRoles: vi.fn(() => ({})),
}));

vi.mock('../lib/social/joinDecisions', () => ({
  decideJoinRequest: vi.fn(),
}));

vi.mock('../lib/social/joinRequestRelay', () => ({
  JOIN_REQUESTS_CHANGED_EVENT: 'test-event',
}));

vi.mock('../lib/search/buildSearchIndex', () => ({
  buildGlobalSearchIndex: vi.fn(),
}));

vi.mock('../lib/search/globalSearch', () => ({
  searchGlobal: vi.fn(() => []),
}));

vi.mock('../context/SecurityContext', () => ({
  useSecurity: () => ({
    isLocked: false,
    pinHash: null,
    unlock: vi.fn(),
    isDemoPeer: () => false,
    encryptAndSendMessage: vi.fn(),
    checkPeerKey: vi.fn(),
    identity: { fingerprint: 'test-fingerprint' },
  }),
}));

vi.mock('../lib/ui/useWheelScroll', () => ({
  useWheelScroll: () => ({ ref: { current: null } }),
}));

// Mock components to keep ChatsScreen tests focused on wiring.
vi.mock('./FolderModal', () => ({
  FolderModal: vi.fn(() => <div data-testid="folder-modal">FolderModal</div>),
}));

vi.mock('./GroupModal', () => ({
  GroupModal: vi.fn(() => <div data-testid="group-modal">GroupModal</div>),
}));

vi.mock('./ContactsListModal', () => ({
  ContactsListModal: vi.fn(() => <div data-testid="contacts-list-modal">ContactsListModal</div>),
}));

vi.mock('./CommunitiesPanel', () => ({
  CommunitiesPanel: vi.fn(() => <div data-testid="communities-panel">CommunitiesPanel</div>),
}));

vi.mock('./StoryComposerModal', () => ({
  StoryComposerModal: vi.fn(() => <div data-testid="story-composer-modal">StoryComposerModal</div>),
}));

vi.mock('./StoryViewer', () => ({
  StoryViewer: vi.fn(() => <div data-testid="story-viewer">StoryViewer</div>),
}));

vi.mock('./StoryFeedWithAds', () => ({
  StoryFeedWithAds: vi.fn(() => <div data-testid="story-feed-with-ads">StoryFeedWithAds</div>),
}));

vi.mock('./chat/NovaChatItem', () => ({
  NovaChatItem: vi.fn(({ chat }) => <div data-testid={`chat-item-${chat.id}`}>{chat.name}</div>),
}));

vi.mock('../components/LazyMedia', () => ({
  LazyMedia: vi.fn(({ children }) => <div data-testid="lazy-media">{children}</div>),
}));

vi.mock('../lib/ui/NovaContextMenu', () => ({
  NovaContextMenu: vi.fn(() => <div data-testid="nova-context-menu">NovaContextMenu</div>),
}));

vi.mock('../lib/ui/haptics', () => ({
  triggerHaptic: vi.fn(),
  hapticLight: vi.fn(),
}));

const renderChats = (extra: Record<string, unknown> = {}) =>
  render(
    <ChatsScreen
      onSelectChat={vi.fn()}
      onOpenChannel={vi.fn()}
      activeChatId={'katie'}
      {...extra}
    />,
  );

describe('ChatsScreen - header (localized)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('nova_read_chats_v1');
  });

  it('renders a search bar with menu button', () => {
    renderChats();
    // Search input exists in DOM but is hidden when empty (opacity-0 h-0)
    // i18n mock returns key, so placeholder is 'chats.searchPlaceholder'
    expect(screen.getByPlaceholderText('chats.searchPlaceholder')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common.menu' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'analytics.title' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'meshMap.title' })).toBeNull();
  });

  it('shows chat list with contacts', () => {
    renderChats();

    expect(screen.getAllByText('Katie Rogers').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Kurt Williamson')).toBeTruthy();
    expect(screen.queryByText('chats.greeting')).toBeNull();
    expect(screen.queryByText('chats.unreadCount')).toBeNull();
  });

  it('clears a chat unread badge when that conversation is opened', () => {
    const onSelectChat = vi.fn();
    renderChats({ onSelectChat });

    expect(screen.getByTestId('unread-katie').textContent).toBe('1');
    fireEvent.click(screen.getByTestId('chat-item-katie'));

    expect(screen.queryByTestId('unread-katie')).toBeNull();
    expect(localStorage.getItem('nova_read_chats_v1')).toContain('katie');
    expect(onSelectChat).toHaveBeenCalledWith('katie');
  });
});

describe('ChatsScreen - forwardRef openFolderModal', () => {
  it('exposes openFolderModal via ref', () => {
    const refCallback = vi.fn();
    render(
      <ChatsScreen
        ref={refCallback as unknown as React.Ref<{ openFolderModal: () => void }>}
        onSelectChat={vi.fn()}
        onOpenChannel={vi.fn()}
      />,
    );
    expect(refCallback).toHaveBeenCalledTimes(1);
    const handle = refCallback.mock.calls[0][0];
    expect(handle).toBeTruthy();
    expect(typeof handle.openFolderModal).toBe('function');
  });

  it('calling ref openFolderModal renders folder modal', () => {
    const refCallback = vi.fn();
    render(
      <ChatsScreen
        ref={refCallback as unknown as React.Ref<{ openFolderModal: () => void }>}
        onSelectChat={vi.fn()}
        onOpenChannel={vi.fn()}
      />,
    );
    const handle = refCallback.mock.calls[0][0];
    handle.openFolderModal();
    expect(screen.getByTestId('folder-modal')).toBeTruthy();
  });
});

describe('ChatsScreen - folder selection follows the bottom navigation', () => {
  beforeEach(() => {
    chatFoldersStore.reset();
    localStorage.removeItem('nova_read_chats_v1');
    localStorage.removeItem('nova_active_folder_v1');
    localStorage.removeItem('nova_group_membership_thailand');
    localStorage.removeItem('nova_group_join_requests_thailand');
    invalidateCachedItem('nova_read_chats_v1');
  });

  afterEach(() => {
    selectFolder('all');
    localStorage.removeItem('nova_read_chats_v1');
    invalidateCachedItem('nova_read_chats_v1');
  });

  it('filters the chat list when the navigation selects another folder', () => {
    renderChats();
    expect(screen.getAllByText('Katie Rogers').length).toBeGreaterThanOrEqual(1);

    act(() => {
      selectFolder('work');
    });

    expect(screen.queryByText('Katie Rogers')).toBeNull();
    expect(screen.getByText('Kurt Williamson')).toBeTruthy();
    expect(screen.getByText('Daniel Bowey')).toBeTruthy();
    expect(localStorage.getItem('nova_active_folder_v1')).toBe('work');
    localStorage.removeItem('nova_active_folder_v1');
  });

it('switches to the next folder on a left swipe and back on a right swipe', () => {
    selectFolder('all');
    renderChats();
    const list = screen.getByTestId('chats-list');

    fireEvent.touchStart(list, { touches: [{ clientX: 300, clientY: 400 }] });
    fireEvent.touchMove(list, { touches: [{ clientX: 200, clientY: 404 }] });
    fireEvent.touchEnd(list, { changedTouches: [{ clientX: 200, clientY: 404 }] });

    expect(screen.getByText('Personal')).toBeTruthy();
    // Check store state directly
    const state = chatFoldersStore.getState();
    expect(state.activeFolderId).toBe('personal');

    fireEvent.touchStart(list, { touches: [{ clientX: 120, clientY: 400 }] });
    fireEvent.touchMove(list, { touches: [{ clientX: 240, clientY: 402 }] });
    fireEvent.touchEnd(list, { changedTouches: [{ clientX: 240, clientY: 402 }] });

    const state2 = chatFoldersStore.getState();
    expect(state2.activeFolderId).toBe('all');
    expect(screen.getByText('All')).toBeTruthy();
  });

  it('keeps the folder when the gesture is mostly vertical or too short', () => {
    selectFolder('work');
    renderChats();
    const list = screen.getByTestId('chats-list');

    fireEvent.touchStart(list, { touches: [{ clientX: 200, clientY: 300 }] });
    fireEvent.touchMove(list, { touches: [{ clientX: 160, clientY: 420 }] });
    fireEvent.touchEnd(list, { changedTouches: [{ clientX: 160, clientY: 420 }] });
    expect(localStorage.getItem('nova_active_folder_v1')).toBe('work');

    fireEvent.touchStart(list, { touches: [{ clientX: 200, clientY: 300 }] });
    fireEvent.touchMove(list, { touches: [{ clientX: 170, clientY: 300 }] });
    fireEvent.touchEnd(list, { changedTouches: [{ clientX: 170, clientY: 300 }] });
    expect(localStorage.getItem('nova_active_folder_v1')).toBe('work');
  });

  it('publishes per-folder unread totals for the navigation badges', () => {
    const onUnread = vi.fn();
    window.addEventListener('nova:folder-unread', onUnread);
    renderChats();

    const counts = (onUnread.mock.calls.at(-1)?.[0] as CustomEvent).detail as Record<string, number>;
    expect(counts.all).toBe(16);
    expect(counts.work).toBe(3);
    expect(counts.favorites).toBe(1);
    window.removeEventListener('nova:folder-unread', onUnread);
  });

  it('drops a chat out of the unread totals once it is read', () => {
    localStorage.setItem('nova_read_chats_v1', JSON.stringify(['kurt']));
    const onUnread = vi.fn();
    window.addEventListener('nova:folder-unread', onUnread);
    renderChats();

    const counts = (onUnread.mock.calls.at(-1)?.[0] as CustomEvent).detail as Record<string, number>;
    expect(counts.work).toBe(0);
    expect(counts.personal).toBe(1);
    window.removeEventListener('nova:folder-unread', onUnread);
    localStorage.removeItem('nova_read_chats_v1');
  });

  it('opens the folder manager when the navigation asks for it', () => {
    renderChats();
    act(() => {
      window.dispatchEvent(new Event('nova:open-folder-manager'));
    });
    const lastProps = vi.mocked(FolderModal).mock.calls.at(-1)?.[0] as { isOpen?: boolean };
    expect(lastProps.isOpen).toBe(true);
  });
});

describe('ChatsScreen - join request indicators', () => {
  const LOCAL = 'nova_pk_test1234567890';

  beforeEach(() => {
    localStorage.removeItem('nova_group_roles_thailand');
    localStorage.removeItem('nova_group_membership_thailand');
    localStorage.removeItem('nova_group_join_requests_thailand');
    localStorage.removeItem('nova_group_join_outbox');
  });

  it('shows the pending join request count on a group an admin owns', () => {
    localStorage.setItem('nova_group_roles_thailand', JSON.stringify({ [LOCAL]: 'admin' }));
    localStorage.setItem(
      'nova_group_join_requests_thailand',
      JSON.stringify([
        { fingerprint: 'nova_pk_peer', name: 'Bob', status: 'pending', createdAt: 1 },
      ]),
    );

    renderChats({ localFingerprint: LOCAL });

    const badge = screen.getByTestId('join-pending-thailand');
    expect(badge.textContent).toContain('1');
  });

  it('hides requests from plain members and the invitee\'s own request', () => {
    localStorage.setItem('nova_group_roles_thailand', JSON.stringify({ [LOCAL]: 'member' }));
    localStorage.setItem(
      'nova_group_join_requests_thailand',
      JSON.stringify([
        { fingerprint: 'nova_pk_peer', status: 'pending', createdAt: 1 },
      ]),
    );
    const { unmount } = renderChats({ localFingerprint: LOCAL });
    expect(screen.queryByTestId('join-pending-thailand')).toBeNull();
    unmount();

    localStorage.setItem('nova_group_roles_thailand', JSON.stringify({ [LOCAL]: 'admin' }));
    localStorage.setItem(
      'nova_group_join_requests_thailand',
      JSON.stringify([{ fingerprint: LOCAL, status: 'pending', createdAt: 1 }]),
    );
    renderChats({ localFingerprint: LOCAL });
    expect(screen.queryByTestId('join-pending-thailand')).toBeNull();
  });

  it('lets an admin approve and decline requests straight from the list', () => {
    localStorage.setItem('nova_group_roles_thailand', JSON.stringify({ [LOCAL]: 'admin' }));
    localStorage.setItem(
      'nova_group_join_requests_thailand',
      JSON.stringify([
        { fingerprint: 'nova_pk_peer', name: 'Bob', status: 'pending', createdAt: 1 },
        { fingerprint: 'nova_pk_eve', name: 'Eve', status: 'pending', createdAt: 2 },
      ]),
    );

    renderChats({ localFingerprint: LOCAL });

    fireEvent.click(
      screen.getByRole('button', { name: 'chat.approveJoinRequest: nova_pk_peer' }),
    );
    expect(screen.queryByRole('button', { name: 'chat.approveJoinRequest: nova_pk_peer' })).toBeNull();

    const requests = JSON.parse(
      localStorage.getItem('nova_group_join_requests_thailand') || '[]',
    ) as Array<{ fingerprint: string; status: string }>;
    expect(requests.find((entry) => entry.fingerprint === 'nova_pk_peer')?.status).toBe('approved');

    fireEvent.click(
      screen.getByRole('button', { name: 'chat.rejectJoinRequest: nova_pk_eve' }),
    );
    expect(screen.queryByTestId('join-actions-thailand')).toBeNull();

    const stored = JSON.parse(
      localStorage.getItem('nova_group_join_requests_thailand') || '[]',
    ) as Array<{ fingerprint: string; status: string }>;
    expect(stored.find((entry) => entry.fingerprint === 'nova_pk_eve')?.status).toBe('rejected');
    // Both decisions wait for the session relay, and the approved peer joins
    // the local roster.
    expect(localStorage.getItem('nova_group_join_outbox')).toContain('nova_pk_peer');
    expect(localStorage.getItem('nova_group_roles_thailand')).toContain('nova_pk_peer');
  });

  it('marks a group whose join request is still waiting for approval', () => {
    localStorage.setItem('nova_group_membership_thailand', 'pending');

    renderChats({ localFingerprint: LOCAL });

    expect(screen.getByTestId('join-waiting-thailand').textContent).toContain('chats.joinWaiting');
  });
});

describe('ChatsScreen - contact search', () => {
  const CONTACTS: ParsedContact[] = [
    { name: 'Alice Smith', phone: '+1 555 0101', email: 'alice@example.com', nickname: '@alice' },
    { name: 'Bob Jones', phone: '+1 555 0102', email: 'bob@example.com', nickname: '@bob' },
    { name: 'Carol Lee', phone: '+1 555 0103', email: 'carol@example.com', nickname: '@carol' },
  ];

  it('finds user-added contacts by name', () => {
    renderChats({ userContacts: CONTACTS });

    const searchInput = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'Alice' } });

    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.queryByText('Bob Jones')).not.toBeInTheDocument();
    expect(screen.queryByText('Carol Lee')).not.toBeInTheDocument();
  });

  it('finds user-added contacts by phone', () => {
    renderChats({ userContacts: CONTACTS });

    const searchInput = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: '555 0102' } });

    expect(screen.getByText('Bob Jones')).toBeInTheDocument();
    expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
    expect(screen.queryByText('Carol Lee')).not.toBeInTheDocument();
  });

  it('finds user-added contacts by email', () => {
    renderChats({ userContacts: CONTACTS });

    const searchInput = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'carol@example' } });

    expect(screen.getByText('Carol Lee')).toBeInTheDocument();
    expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
    expect(screen.queryByText('Bob Jones')).not.toBeInTheDocument();
  });

  it('finds user-added contacts by nickname', () => {
    renderChats({ userContacts: CONTACTS });

    const searchInput = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: '@bob' } });

    expect(screen.getByText('Bob Jones')).toBeInTheDocument();
    expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
    expect(screen.queryByText('Carol Lee')).not.toBeInTheDocument();
  });

  it('shows no results when contact search matches nothing', () => {
    renderChats({ userContacts: CONTACTS });

    const searchInput = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'ZZZ' } });

    expect(screen.getByText('No results found')).toBeInTheDocument();
    expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
    expect(screen.queryByText('Bob Jones')).not.toBeInTheDocument();
    expect(screen.queryByText('Carol Lee')).not.toBeInTheDocument();
  });

  it('still finds regular chats alongside contacts', () => {
    renderChats({ userContacts: CONTACTS });

    const searchInput = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'Katie' } });

    // Both contact and chat can match - get all and verify at least one
    const katieElements = screen.getAllByText('Katie Rogers');
    expect(katieElements.length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
  });
});



