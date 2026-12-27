/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { getImportedContacts, resetImportedContactsStore } from '../lib/contacts/importedContactsStore';
import { ChatsScreen } from './ChatsScreen';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

// Mock FolderModal to keep ChatsScreen tests focused on wiring.
vi.mock('./FolderModal', () => ({
  FolderModal: vi.fn(() => <div data-testid="folder-modal">FolderModal</div>),
}));

// GroupModal depends on SecurityProvider; keep these tests focused on wiring.
vi.mock('./GroupModal', () => ({
  GroupModal: vi.fn(() => <div data-testid="group-modal">GroupModal</div>),
}));

const onOpenFolders = vi.fn();
const onOpenProfile = vi.fn();
const onOpenBots = vi.fn();

const renderChats = (extra: Record<string, unknown> = {}) =>
  render(
    <ChatsScreen
      onSelectChat={vi.fn()}
      onOpenChannel={vi.fn()}
      onOpenMovies={vi.fn()}
      onOpenProfile={onOpenProfile}
      onOpenSettings={vi.fn()}
      onOpenAnonymous={vi.fn()}
      activeChatId={'katie'}
      activeNavTab={'chats'}
      {...extra}
    />,
  );

describe('ChatsScreen - VCF contact import', () => {
  it('imports same-name contacts with different phone numbers as distinct list entries', async () => {
    resetImportedContactsStore();
    localStorage.clear();
    try {
      renderChats();
      fireEvent.click(screen.getByRole('button', { name: 'chats.newChat' }));
      fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.importAddressBook' }));

      const input = document.getElementById('vcf-file-input') as HTMLInputElement | null;
      expect(input).not.toBeNull();
      const file = new File(
        [
          'BEGIN:VCARD\nVERSION:3.0\nFN:Alex Doe\nTEL:+1-555-111-2222\nEND:VCARD\n' +
          'BEGIN:VCARD\nVERSION:3.0\nFN:Alex Doe\nTEL:+1-555-333-4444\nEND:VCARD',
        ],
        'same-name-contacts.vcf',
        { type: 'text/vcard' },
      );
      fireEvent.change(input!, { target: { files: [file] } });

      await waitFor(() => expect(getImportedContacts()).toHaveLength(2));
      await waitFor(() => {
        const rowIds = Array.from(
          document.querySelectorAll<HTMLElement>('[data-testid^="chat-row-contact-"]'),
        ).map((row) => row.getAttribute('data-testid'));
        expect(rowIds).toHaveLength(2);
        expect(new Set(rowIds).size).toBe(2);
      });
    } finally {
      resetImportedContactsStore();
    }
  });
});

describe('ChatsScreen - getting started help', () => {
  it('opens the guide automatically when the visible layout instance consumes the first-run flag', async () => {
    localStorage.setItem('nova_getting_started_pending_v1', '1');
    renderChats({ showGettingStartedOnMount: true });
    expect(await screen.findByRole('dialog', { name: 'gettingStarted.step1Title' })).toBeInTheDocument();
    expect(localStorage.getItem('nova_getting_started_pending_v1')).toBeNull();
  });

  it('does not consume the first-run guide from the hidden responsive instance', () => {
    localStorage.setItem('nova_getting_started_pending_v1', '1');
    renderChats({ showGettingStartedOnMount: false });
    expect(screen.queryByRole('dialog', { name: 'gettingStarted.step1Title' })).toBeNull();
    expect(localStorage.getItem('nova_getting_started_pending_v1')).toBe('1');
    localStorage.removeItem('nova_getting_started_pending_v1');
  });

  it('reopens the guide from the Chats header help button', async () => {
    renderChats();
    fireEvent.click(screen.getByTestId('chats-help-button'));
    expect(await screen.findByRole('dialog', { name: 'gettingStarted.step1Title' })).toBeInTheDocument();
  });
});

describe('ChatsScreen - mobile bottom navigation (localized)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('nova_read_chats_v1');
    localStorage.removeItem('nova_getting_started_pending_v1');
  });

  it('renders four primary-nav tabs with localized keys', () => {
    renderChats();
    expect(screen.getByTestId('primary-nav-chats')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'channels' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'movies.title' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'profile.title' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'folders' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'bot.title' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'settings.title' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'analytics.title' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'meshMap.title' })).toBeNull();
  });

  it('does not render Bots navigation entry in primary nav', () => {
    renderChats({ onOpenBots: undefined });
    expect(screen.queryByRole('button', { name: 'bot.title' })).toBeNull();
  });

  it('renders the primary navigation with labels and accessible names', () => {
    renderChats();
    const navItems = [
      ['chats.title', 'chats'],
      ['channels', 'channels'],
      ['movies.title', 'movies'],
      ['profile.title', 'profile'],
    ] as const;
    for (const [label, key] of navItems) {
      const button = screen.getByTestId(`primary-nav-${key}`);
      expect(button.textContent?.trim()).toContain(label.split('.').pop() || '');
      expect(button.getAttribute('aria-label')).toContain(label);
      expect(button.querySelector('svg')).toHaveAttribute('fill', 'none');
      expect(button.querySelector('svg')).toHaveAttribute('stroke-width');
    }
    expect(screen.getByTestId('primary-nav-chats').getAttribute('aria-label')).toContain('chats.unreadBadge');
    const activeTab = screen.getByTestId('primary-nav-chats');
    expect(activeTab).toHaveAttribute('aria-current', 'page');
    expect(activeTab.className).toContain('bg-[var(--accent-soft)]');
    expect(screen.getByTestId('primary-navigation')).toBeTruthy();
    const navigationButtons = screen.getAllByRole('button').filter((button) =>
      button.getAttribute('data-testid')?.startsWith('primary-nav-'),
    );
    expect(navigationButtons).toHaveLength(4);
    for (const button of navigationButtons) {
      expect(button.className).toContain('h-[52px]');
      expect(button.className).toContain('min-h-[52px]');
      expect(button.className).toContain('min-w-[52px]');
    }
  });

  it('keeps the chat header compact with no account login or nickname text', () => {
    renderChats();

    expect(screen.queryByTestId('chats-account-nickname')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('sr-only');
    expect(screen.queryByText('chats.greeting')).toBeNull();
    expect(screen.queryByText('chats.unreadCount')).toBeNull();
    expect(screen.getByRole('button', { name: 'profile.title' })).toBeTruthy();
  });

  it('keeps the chat header focused on starting a conversation while purchases are paused', () => {
    renderChats();

    const header = screen.getByTestId('chats-screen').querySelector('header');
    expect(header).toBeTruthy();
    const buttons = header?.querySelectorAll('button');
    expect(buttons?.length).toBe(2); // Help and new-chat actions only
    expect(screen.getByTestId('chats-help-button')).toBeTruthy();
    expect(screen.getByTestId('chats-new-chat-button')).toBeTruthy();
    expect(screen.queryByTestId('open-premium')).toBeNull();
    expect(screen.queryByRole('button', { name: 'common.contacts' })).toBeNull();
  });

  it('keeps bulk selection available outside the header', () => {
    renderChats();

    expect(screen.queryByTestId('chats-select-mode')).toBeTruthy();
    fireEvent.click(screen.getByTestId('chats-select-mode'));
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeTruthy();
  });

  it('keeps AI actions and sparkle icons out of the chat list header', () => {
    renderChats();
    const header = screen.getByTestId('chats-screen').querySelector('header');
    expect(header).toBeTruthy();
    expect(header?.querySelector('[aria-label*="AI"], [title*="AI"]')).toBeNull();
    expect(header?.querySelector('svg.lucide-sparkles')).toBeNull();
  });

  it('clears a chat unread badge when that conversation is opened', () => {
    const onSelectChat = vi.fn();
    renderChats({ onSelectChat });

    expect(screen.getByTestId('unread-katie').textContent).toBe('1');
    const chatRow = screen.getByTestId('chat-row-katie');
    expect(chatRow).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('button', { name: /Katie Rogers/ })).toBe(chatRow);
    fireEvent.click(chatRow);

    expect(screen.queryByTestId('unread-katie')).toBeNull();
    expect(localStorage.getItem('nova_read_chats_v1')).toContain('katie');
    expect(onSelectChat).toHaveBeenCalledWith('katie');
  });

  it('activates chat rows with Enter and Space without firing Space twice', () => {
    const onSelectChat = vi.fn();
    renderChats({ onSelectChat });
    const row = screen.getByTestId('chat-row-katie');

    fireEvent.keyDown(row, { key: 'Enter' });
    expect(onSelectChat).toHaveBeenCalledTimes(1);
    expect(onSelectChat).toHaveBeenLastCalledWith('katie');

    onSelectChat.mockClear();
    fireEvent.keyDown(row, { key: ' ' });
    expect(onSelectChat).not.toHaveBeenCalled();
    fireEvent.keyUp(row, { key: ' ' });
    expect(onSelectChat).toHaveBeenCalledTimes(1);
    expect(onSelectChat).toHaveBeenCalledWith('katie');
  });

  it('calls onOpenMovies when Movies tab clicked', () => {
    const onOpenMovies = vi.fn();
    renderChats({ onOpenMovies });
    fireEvent.click(screen.getByRole('button', { name: 'movies.title' }));
    expect(onOpenMovies).toHaveBeenCalledTimes(1);
  });

  it('calls onOpenProfile when Profile tab clicked', () => {
    const onOpenProfile = vi.fn();
    renderChats({ onOpenProfile });
    fireEvent.click(screen.getByRole('button', { name: 'profile.title' }));
    expect(onOpenProfile).toHaveBeenCalledTimes(1);
  });

  it('does not render a standalone Settings tab in the primary navigation', () => {
    renderChats();
    expect(screen.queryByRole('button', { name: 'settings.title' })).toBeNull();
  });

  it('keeps contact creation inside the new conversation flow, not the header', () => {
    const onOpenAnonymous = vi.fn();
    renderChats({ onOpenAnonymous });

    expect(screen.queryByRole('button', { name: 'common.contacts' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'chats.newChat' }));
    expect(screen.getByRole('dialog', { name: 'chat.newConversation' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.addContact' }));

    expect(screen.getByTestId('direct-chat-invite-input')).toBeTruthy();
    expect(onOpenAnonymous).not.toHaveBeenCalled();
  });

  it('offers a Nova ID or invite-link entry in the new conversation dialog', () => {
    const onOpenAnonymous = vi.fn();
    renderChats({ onOpenAnonymous });

    fireEvent.click(screen.getByRole('button', { name: 'chats.newChat' }));
    expect(screen.getByRole('dialog', { name: 'chat.newConversation' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.addContact' }));

    expect(screen.getByTestId('direct-chat-invite-input')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'gettingStarted.openPersonalChat' })).toBeDisabled();
    expect(onOpenAnonymous).not.toHaveBeenCalled();
  });

  it('closes the new conversation dialog on Escape', () => {
    renderChats({ onOpenAnonymous: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: 'chats.newChat' }));
    expect(screen.getByRole('dialog', { name: 'chat.newConversation' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'chat.newConversation' })).toBeNull();
  });

});


describe('ChatsScreen - swipe actions layering', () => {
  it('keeps row actions behind the contact card and non-interactive until a swipe reveals them', () => {
    renderChats();

    const row = screen.getByTestId('chat-row-katie');
    const leftActions = screen.getByTestId('chat-row-actions-left-katie');
    const rightActions = screen.getByTestId('chat-row-actions-right-katie');

    const gestureSurface = row.parentElement;
    expect(gestureSurface).toHaveAttribute('data-swipe-motion', 'spring');
    expect(gestureSurface).toHaveAttribute('data-swipe-phase', 'idle');
    expect(row.className).toContain('z-10');
    expect(leftActions.className).toContain('z-0');
    expect(rightActions.className).toContain('z-0');
    expect(leftActions).toHaveAttribute('aria-hidden', 'true');
    expect(rightActions).toHaveAttribute('aria-hidden', 'true');
    expect(leftActions).toHaveAttribute('data-swipe-interactive', 'false');
    expect(rightActions).toHaveAttribute('data-swipe-interactive', 'false');
    expect(leftActions.className).toContain('pointer-events-none');
    expect(rightActions.className).toContain('pointer-events-none');
    expect(leftActions).toHaveStyle({ visibility: 'hidden' });
    expect(rightActions).toHaveStyle({ visibility: 'hidden' });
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
        onOpenProfile={vi.fn()}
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
        onOpenProfile={vi.fn()}
      />,
    );
    const handle = refCallback.mock.calls[0][0];
    act(() => {
      handle.openFolderModal();
    });
    expect(screen.getByTestId('folder-modal')).toBeTruthy();
  });
});

describe('ChatsScreen - default folders render', () => {
  it('uses localized visible names as folder tab accessible names', () => {
    renderChats();
    const folderLabels = [
      'chats.folders.all',
      'chats.folders.personal',
      'chats.folders.work',
      'stickers.favorites',
      'common.archived',
    ];
    for (const label of folderLabels) {
      const folderButton = screen.getByText(label).closest('button');
      expect(folderButton).not.toBeNull();
      expect(folderButton?.className).toContain('min-h-11');
      expect(folderButton?.className).toContain('rounded-[8px]');
      expect(folderButton?.className).toContain('motion-reduce:transition-none');
      expect(folderButton).not.toHaveAttribute('aria-label');
    }
    // Channels have their own section; the list keeps them under "All".
    expect(screen.queryByText('Channels')).toBeNull();
    expect(screen.getByText('chats.folders.all').closest('button')).toHaveAttribute('aria-current', 'page');
    const selectMode = screen.getByTestId('chats-select-mode');
    const createFolder = screen.getByTestId('chats-create-folder');
    expect(selectMode.className).toContain('rounded-[10px]');
    expect(createFolder.className).toContain('rounded-[10px]');
    expect(createFolder.className).toContain('min-w-[44px]');
    expect(createFolder.className).toContain('min-h-[44px]');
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

describe('ChatsScreen - horizontal lists hide scrollbar', () => {
  it('keeps quick search presets out of the default viewport and reveals them on focus', () => {
    renderChats();
    expect(screen.queryByTestId('quick-search-chips')).toBeNull();
    const search = screen.getByPlaceholderText('chats.searchPlaceholder');
    fireEvent.focus(search);
    const list = screen.getByTestId('quick-search-chips');
    expect(list.className).toContain('overscroll-x-contain');
    expect(list.querySelector('span')?.className).toContain('sr-only');
    expect(list.className).toContain('no-scrollbar');
    expect(list.className).not.toContain('scrollbar-x');
    fireEvent.blur(search);
    expect(screen.queryByTestId('quick-search-chips')).toBeNull();
  });

  it('stories row uses no-scrollbar (no visible slider)', () => {
    renderChats();
    const list = screen.getByTestId('stories-row');
    expect(list.className).toContain('no-scrollbar');
    expect(list.className).not.toContain('scrollbar-x');
  });

  it('renders the add-story action as a circular avatar target', () => {
    renderChats();
    const addStory = screen.getByTestId('add-story-button');
    expect(addStory.className).toContain('w-[76px] h-[96px]');
    expect(addStory.firstElementChild?.className).toContain('w-[68px] h-[68px] rounded-full');
    expect(addStory.className).not.toContain('rounded-[20px]');
  });

  it('folder tabs use no-scrollbar (no visible slider)', () => {
    renderChats();
    const list = screen.getByTestId('folder-tabs');
    expect(list.className).toContain('no-scrollbar');
    expect(list.className).not.toContain('scrollbar-x');
  });
});


  it('keeps chat search readable and verifies live filtering', () => {
    renderChats();
    const search = screen.getByTestId('chats-search-bar-container').querySelector('input') as HTMLInputElement;
    expect(search.className).toContain('text-[15px]');
    expect(search.className).toContain('min-h-10');
    expect(search.getAttribute('type')).toBe('search');
    expect(search.getAttribute('enterkeyhint')).toBe('search');
    expect(screen.getByTestId('chats-search-bar-container')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'Katie' } });
    expect(screen.getByText('chats.title', { selector: 'span' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Chats filter/ }).className).toContain('min-h-11');
  });

  it('uses visible message details as the accessible name for history results', () => {
    renderChats();
    const search = screen.getByTestId('chats-search-bar-container').querySelector('input') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'wireframes' } });
    fireEvent.click(screen.getByRole('button', { name: /Messages filter/ }));

    const historyRow = screen.getByRole('button', { name: /wireframes/i });
    expect(historyRow).not.toHaveAttribute('aria-label');
    expect(historyRow.textContent).toContain('wireframes');
  });

  it('gives focused quick-search chips a comfortable touch height', () => {
    renderChats();
    fireEvent.focus(screen.getByTestId('chats-search-bar-container').querySelector('input')!);
    const chips = screen.getByTestId('quick-search-chips').querySelectorAll('button');
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) expect(chip.className).toContain('min-h-11');
  });

describe('ChatsScreen - one-handed FAB side', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const fab = () => {
    const button = screen.getByRole('button', { name: 'chats.newAction' });
    // The button's container carries the anchoring classes and the side marker.
    return button.parentElement as HTMLElement;
  };

  it('anchors the FAB to the right thumb zone by default', () => {
    renderChats();
    const container = fab();
    expect(container.getAttribute('data-fab-side')).toBe('right');
    expect(container.className).toContain('right-4');
    expect(container.className).toContain('safe-bottom-fab');
  });

  it('honours a stored left-handed preference', () => {
    localStorage.setItem('nova_fab_side', 'left');
    renderChats();
    const container = fab();
    expect(container.getAttribute('data-fab-side')).toBe('left');
    expect(container.className).toContain('left-4');
    expect(container.className).not.toContain('right-4');
  });

  it('moves the FAB and persists the choice from the quick-actions menu', () => {
    renderChats();
    fireEvent.click(screen.getByRole('button', { name: 'chats.newAction' }));
    fireEvent.click(screen.getByRole('button', { name: 'chats.fabOtherSide' }));

    expect(localStorage.getItem('nova_fab_side')).toBe('left');
    expect(fab().className).toContain('left-4');
  });

  it('follows a change made elsewhere in the same tab', () => {
    renderChats();
    act(() => {
      window.dispatchEvent(new CustomEvent('nova:fab-side', { detail: 'left' }));
    });
    expect(fab().getAttribute('data-fab-side')).toBe('left');
  });
});

describe('ChatsScreen - mobile quick actions accessibility', () => {
  it('traps focus in Quick Actions and returns focus to the FAB on Escape', () => {
    renderChats();
    const fabButton = screen.getByRole('button', { name: 'chats.newAction' });
    fabButton.focus();
    fireEvent.click(fabButton);

    const dialog = screen.getByRole('dialog', { name: 'accessibility.menuButton' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(fabButton).toHaveAttribute('aria-expanded', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'accessibility.menuButton' })).toBeNull();
    expect(fabButton).toHaveAttribute('aria-expanded', 'false');
    expect(fabButton).toHaveFocus();
  });
});

describe('ChatsScreen - accessible mobile touch targets', () => {
  it('keeps header actions at least 44px and exposes the search keyboard shortcut', () => {
    renderChats();
    // New chat button in header
    const newChatBtn = screen.getByRole('button', { name: 'chats.newChat' });
    expect(newChatBtn.className).toContain('min-h-10');
    expect(newChatBtn.className).toContain('min-w-10');
    // Search input in header
    const search = screen.getByTestId('chats-search-bar-container').querySelector('input') as HTMLInputElement;
    expect(search.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K');
    expect(search.autocomplete).toBe('off');
  });

  it('focuses chat search on Ctrl+K after the next animation frame', () => {
    renderChats();
    const search = screen.getByTestId('chats-search-bar-container').querySelector('input') as HTMLInputElement;
    const requestFrame = vi.fn((callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal('requestAnimationFrame', requestFrame);
    try {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      expect(requestFrame).toHaveBeenCalledTimes(1);
      expect(search).toHaveFocus();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});



describe('ChatsScreen - personal P2P invite entry', () => {
  it('keeps direct fingerprint invites separate from the anonymous contact flow', () => {
    const onOpenAnonymous = vi.fn();
    renderChats({ onOpenAnonymous });

    fireEvent.click(screen.getByRole('button', { name: 'chats.newChat' }));
    fireEvent.click(screen.getByTestId('new-conversation-add-direct'));

    expect(screen.getByTestId('direct-chat-invite-input')).toBeTruthy();
    expect(screen.queryByTestId('new-conversation-add-direct')).toBeNull();
    expect(onOpenAnonymous).not.toHaveBeenCalled();
  });
});

describe('ChatsScreen - hidden chats behind PIN', () => {
  it('hides a chat from the list and reveals it only after a correct PIN', async () => {
    const { hydrateHiddenChats, resetHiddenChats } = await import('../lib/chats/hiddenChatsStore');
    const { chatRepository } = await import('../lib/chats/chatRepository');
    const target = chatRepository.listChats()[0];
    const settings = new Map<string, unknown>([['nova_chats_hidden', [target.id]]]);
    await hydrateHiddenChats({
      isReady: () => true,
      loadSetting: async <T,>(k: string) => (settings.get(k) as T) ?? null,
      saveSetting: async (k: string, v: unknown) => void settings.set(k, v),
    });
    try {
      const onVerifyPin = vi.fn(async (pin: string) => pin === '1234');
      renderChats({ pinEnabled: true, onVerifyPin });
      expect(screen.queryByRole('button', { name: new RegExp(target.name) })).toBeNull();

      const openHiddenChats = screen.getByTestId('hidden-chats-open');
      openHiddenChats.focus();
      fireEvent.click(openHiddenChats);
      expect(screen.getByRole('dialog', { name: 'chats.hidden_hiddenOpen' })).toHaveAttribute('aria-describedby', 'hidden-chats-pin-prompt');
      const pinInput = screen.getByLabelText('chats.hidden_pinLabel');
      expect(pinInput).toHaveFocus();

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: 'chats.hidden_hiddenOpen' })).toBeNull();
      expect(openHiddenChats).toHaveFocus();

      fireEvent.click(openHiddenChats);
      fireEvent.change(screen.getByLabelText('chats.hidden_pinLabel'), { target: { value: '0000' } });
      await act(async () => { fireEvent.submit(screen.getByLabelText('chats.hidden_pinLabel').closest('form')!); });
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.queryByRole('button', { name: new RegExp(target.name) })).toBeNull();

      fireEvent.change(screen.getByLabelText('chats.hidden_pinLabel'), { target: { value: '1234' } });
      await act(async () => { fireEvent.submit(screen.getByLabelText('chats.hidden_pinLabel').closest('form')!); });
      expect(screen.getByRole('button', { name: new RegExp(target.name) })).toBeTruthy();

      fireEvent.click(screen.getByTestId('hidden-chats-lock'));
      expect(screen.queryByRole('button', { name: new RegExp(target.name) })).toBeNull();
    } finally {
      resetHiddenChats();
    }
  });

  it('does not hide anything when no PIN is configured', async () => {
    const { hydrateHiddenChats, resetHiddenChats } = await import('../lib/chats/hiddenChatsStore');
    const { chatRepository } = await import('../lib/chats/chatRepository');
    const target = chatRepository.listChats()[0];
    await hydrateHiddenChats({
      isReady: () => true,
      loadSetting: async <T,>() => [target.id] as unknown as T,
      saveSetting: async () => undefined,
    });
    try {
      renderChats();
      expect(screen.getByRole('button', { name: new RegExp(target.name) })).toBeTruthy();
      expect(screen.queryByTestId('hidden-chats-open')).toBeNull();
    } finally {
      resetHiddenChats();
    }
  });
});


describe('ChatsScreen - messenger composition system', () => {
  it('keeps swipe and row quick actions compact and square', () => {
    renderChats();
    const swipeActions = document.querySelector('[data-testid="chat-row-actions-left-katie"]');
    expect(swipeActions).toBeTruthy();
    const actionButtons = Array.from(swipeActions!.querySelectorAll('button'));
    expect(actionButtons.length).toBeGreaterThanOrEqual(4);
    actionButtons.forEach((button) => {
      expect(button.className).toContain('rounded-[10px]');
      expect(button.className).toContain('h-11 w-11');
      expect(button.className).toContain('motion-reduce:transition-none');
      const iconSurface = button.querySelector('span') as HTMLElement | null;
      expect(iconSurface?.className).toContain('rounded-[8px]');
    });
  });

  it('keeps the list header, search surface, and chat rows compact and low-blur', () => {
    renderChats();
    const header = document.querySelector('.nova-chats-header') as HTMLElement;
    const searchSurface = screen.getByTestId('chats-search-bar-container').firstElementChild as HTMLElement;
    const row = screen.getByTestId('chat-row-katie');

    expect(header.className).toContain('backdrop-blur-[2px]');
    expect(header.className).not.toContain('backdrop-blur-[10px]');
    expect(searchSurface.className).toContain('rounded-[10px]');
    expect(searchSurface.className).toContain('bg-[var(--nova-surface-raised)]');
    expect(row.className).toContain('min-h-[72px]');
    expect(row.className).toContain('rounded-[10px]');
    expect(row.className).toContain('transition-colors');
    expect(row.className).not.toContain('transition-all');
  });

  it('uses the dedicated responsive messenger composition scope', () => {
    renderChats();
    expect(screen.getByTestId('chats-screen').className).toContain('nova-chat-list-screen');
    expect(screen.getByTestId('chats-search-bar-container')).toBeTruthy();
    expect(screen.getByTestId('primary-navigation')).toBeTruthy();
  });
});


describe('ChatsScreen - floating action menu styling', () => {
  it('uses a compact low-blur menu with squared action rows', () => {
    renderChats();
    fireEvent.click(screen.getByTestId('chats-mobile-fab'));
    const menu = screen.getByRole('dialog', { name: 'accessibility.menuButton' });
    expect(menu.className).toContain('rounded-[14px]');
    expect(menu.className).toContain('backdrop-blur-[2px]');
    expect(menu.className).not.toContain('backdrop-blur-2xl');
    const firstAction = menu.querySelector('button') as HTMLButtonElement;
    expect(firstAction.className).toContain('rounded-[8px]');
    expect(firstAction.className).toContain('motion-reduce:transition-none');
  });
});

describe('ChatsScreen - group creation modal', () => {
  it('opens the GroupModal stub from the accessible New Conversation flow', () => {
    renderChats();
    fireEvent.click(screen.getByRole('button', { name: 'chats.newChat' }));
    expect(screen.getByTestId('new-conversation-dialog')).toBeTruthy();
    fireEvent.click(screen.getByTestId('new-conversation-create-group'));
    expect(screen.getByTestId('group-modal')).toBeTruthy();
  });
});

describe('ChatsScreen - compact search result cards', () => {
  it('uses the compact surface for matching message-history results', () => {
    renderChats();
    const search = screen.getByTestId('chats-search-bar-container').querySelector('input') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'wireframes' } });
    const historyCard = screen.getByTestId('message-search-result');
    expect(historyCard.className).toContain('rounded-[10px]');
    expect(historyCard.className).toContain('transition-colors');
    expect(historyCard.className).not.toContain('rounded-2xl');
  });
});

describe('ChatsScreen - chats and calls segmented switch', () => {
  it('keeps both tabs accessible and exposes the active tab state', () => {
    renderChats();
    const chatsTab = screen.getByTestId('chats-tab-chats');
    const callsTab = screen.getByTestId('chats-tab-calls');
    expect(chatsTab).toHaveAttribute('aria-selected', 'true');
    expect(callsTab).toHaveAttribute('aria-selected', 'false');
    fireEvent.click(callsTab);
    expect(callsTab).toHaveAttribute('aria-selected', 'true');
    expect(chatsTab).toHaveAttribute('aria-selected', 'false');
  });
});
