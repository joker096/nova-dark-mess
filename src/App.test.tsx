/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { getGroupMembership } from './lib/social/groupJoinRequests';

vi.mock('./context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));
const joinRelayMock = vi.hoisted(() => ({
  start: vi.fn(),
  flush: vi.fn(),
  stop: vi.fn(),
}));
const joinRelayConstructor = vi.hoisted(() =>
  vi.fn(function JoinRequestRelayMock() {
    // A normal function is constructable; App instantiates this with new.
    return joinRelayMock;
  }),
);

vi.mock('./lib/social/joinRequestRelay', () => ({
  JOIN_RETRY_MAX_MS: 300_000,
  JoinRequestRelay: joinRelayConstructor,
  nextJoinOutboxDelay: vi.fn(() => null),
}));

const securityMockState = vi.hoisted(() => ({
  isLocked: false,
  isInitialized: true,
  secureStorage: true,
  dbAvailable: true,
  pinHash: null as string | null,
  unlock: vi.fn(),
  isDemoPeer: () => false,
  encryptAndSendMessage: vi.fn(),
  checkPeerKey: vi.fn(),
  identity: { fingerprint: 'test-fingerprint' } as { fingerprint: string } | null,
}));

vi.mock('./hooks/useSecurity', () => ({
  useSecurity: () => securityMockState,
}));

const openFolderModalMock = vi.fn();

function MockChatsScreen(
  props: { onOpenChannel?: (channelId?: string) => void },
  ref: React.Ref<{ openFolderModal: () => void }>,
) {
  const handle = useRef({ openFolderModal: openFolderModalMock }).current;
  useImperativeHandle(ref, () => handle, [handle]);
  return (
    <div data-testid="chats-screen">
      <button
        type="button"
        data-testid="mock-open-channel-list"
        onClick={() => props.onOpenChannel?.()}
      />
    </div>
  );
}
vi.mock('./components/ChatsScreen', () => ({ ChatsScreen: forwardRef(MockChatsScreen) }));
vi.mock('./components/ChatScreen', () => ({
  ChatScreen: vi.fn(({ getBotSession }: { getBotSession?: unknown }) => (
    <div data-testid="chat-screen" data-has-bot-session={String(Boolean(getBotSession))} />
  )),
}));
vi.mock('./components/ChannelScreen', () => ({
  ChannelScreen: vi.fn(() => <div data-testid="channel-screen" />),
}));
vi.mock('./components/ProfileScreenRedesigned', () => ({
  ProfileScreen: vi.fn(() => <div data-testid="profile-screen" />),
}));
vi.mock('./components/AnalyticsScreen', () => ({
  AnalyticsScreen: vi.fn(() => <div data-testid="analytics-screen" />),
}));
vi.mock('./components/MeshMap', () => ({
  default: vi.fn(() => <div data-testid="mesh-map-screen" />),
  MeshMap: vi.fn(({ nodes, links }: { nodes?: unknown[]; links?: unknown[] }) => (
    <div
      data-testid="mesh-map-screen"
      data-live-inputs={String(Array.isArray(nodes) && Array.isArray(links))}
    />
  )),
}));
vi.mock('./components/SettingsModal', () => ({
  SettingsModal: vi.fn(
    ({
      isOpen,
      getBotSession,
      openBotsOnOpen,
      onOpenMeshMap,
    }: {
      isOpen: boolean;
      getBotSession?: unknown;
      openBotsOnOpen?: boolean;
      onOpenMeshMap?: () => void;
    }) => (
      <div
        data-testid="settings-modal"
        data-isopen={String(isOpen)}
        data-has-bot-session={String(Boolean(getBotSession))}
        data-open-bots={String(Boolean(openBotsOnOpen))}
      >
        {/* The real modal exposes the mesh map entry; keep that reachable. */}
        {isOpen && onOpenMeshMap && (
          <button type="button" onClick={onOpenMeshMap}>
            meshMap.title
          </button>
        )}
      </div>
    ),
  ),
}));
vi.mock('./components/AppIcon', () => ({ AppIcon: vi.fn(() => <div data-testid="app-icon" />) }));
vi.mock('./components/PinLockScreen', () => ({
  // Expose the unlock callback so specs can get past the lock screen.
  PinLockScreen: vi.fn(({ onUnlock }: { onUnlock?: () => void }) => (
    <div data-testid="pin-lock">
      <button type="button" onClick={onUnlock}>
        unlock
      </button>
    </div>
  )),
}));

import App from './App';

describe('App - desktop navigation rail', () => {
  beforeEach(() => {
    openFolderModalMock.mockClear();
    vi.stubEnv('VITE_NOVA_BOTS', 'true');
    vi.clearAllMocks();
    securityMockState.isLocked = false;
    securityMockState.isInitialized = true;
    securityMockState.secureStorage = true;
    securityMockState.dbAvailable = true;
    securityMockState.pinHash = null;
    securityMockState.identity = { fingerprint: 'test-fingerprint' };
    // Except for the explicit first-launch test, these specs run on an app that
    // has already been through the onboarding wizard.
    localStorage.setItem(
      'nova_onboarding_v1',
      JSON.stringify({ version: 1, completedAt: '2026-01-01T00:00:00.000Z', path: 'create' }),
    );
  });

  it('shows the onboarding wizard on a fresh install', async () => {
    localStorage.removeItem('nova_onboarding_v1');
    render(<App />);
    expect(await screen.findByTestId('onboarding-wizard')).toBeTruthy();
    expect(await screen.findByText('onboarding.createOption')).toBeTruthy();
    expect(screen.queryByTestId('chats-screen')).toBeNull();
  });

  it('opens the bot registry from the desktop primary navigation', async () => {
    render(<App />);

    fireEvent.click(await screen.findByTestId('desktop-open-bots'));

    expect(screen.getByTestId('settings-modal')).toHaveAttribute('data-isopen', 'true');
    expect(screen.getByTestId('settings-modal')).toHaveAttribute('data-open-bots', 'true');
  });

  it('does not start background join relays while the PIN lock screen is active', () => {
    securityMockState.isLocked = true;
    securityMockState.pinHash = 'test-pin-hash';

    render(<App />);

    expect(screen.getByTestId('pin-lock')).toBeTruthy();
    expect(joinRelayConstructor).not.toHaveBeenCalled();
    expect(joinRelayMock.start).not.toHaveBeenCalled();
  });

  it('blocks an existing account when the native secure store is unavailable', () => {
    securityMockState.secureStorage = false;
    render(<App />);

    expect(screen.getByTestId('secure-storage-unavailable')).toBeTruthy();
    expect(screen.queryByTestId('chats-screen')).toBeNull();
    expect(screen.queryByTestId('chat-screen')).toBeNull();
  });

  it('prioritizes native secure storage failure when both stores are unavailable', () => {
    securityMockState.secureStorage = false;
    securityMockState.dbAvailable = false;
    render(<App />);

    expect(screen.getByTestId('secure-storage-unavailable')).toBeTruthy();
    expect(screen.queryByTestId('encrypted-storage-unavailable')).toBeNull();
    expect(screen.queryByTestId('chats-screen')).toBeNull();
  });

  it('blocks an existing account when encrypted history storage is unavailable', () => {
    securityMockState.dbAvailable = false;
    render(<App />);

    expect(screen.getByTestId('encrypted-storage-unavailable')).toBeTruthy();
    expect(screen.queryByTestId('chats-screen')).toBeNull();
    expect(screen.queryByTestId('chat-screen')).toBeNull();
  });

  it('requires recovery instead of showing chats when the stored identity cannot be loaded', async () => {
    securityMockState.identity = null;
    render(<App />);

    expect(await screen.findByTestId('onboarding-wizard')).toBeTruthy();
    expect(screen.queryByTestId('chats-screen')).toBeNull();
    expect((screen.getByTestId('onboarding-create') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'onboarding.restoreOption' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('renders a Folders button in the desktop rail', async () => {
    render(<App />);
    const foldersBtn = await screen.findByTestId('desktop-open-folders');
    expect(foldersBtn).toHaveAttribute('title', 'folders');
  });

  it('desktop Folders button opens folder modal via ref, not settings', async () => {
    render(<App />);
    await screen.findAllByTestId('chats-screen');
    
    const foldersBtn = await screen.findByTestId('desktop-open-folders');
    fireEvent.click(foldersBtn);
    
    expect(openFolderModalMock).toHaveBeenCalledTimes(1);
    // settings modal should NOT be opened by the Folders button
    const settingsModal = await screen.findByTestId('settings-modal');
    expect(settingsModal.getAttribute('data-isopen')).toBe('false');
  });

  it('opens a channel from a deep link hash', async () => {
    window.location.hash = '#nova://channel/kyiv-channel';
    render(<App />);
    expect((await screen.findAllByTestId('channel-screen')).length).toBeGreaterThan(0);
    window.location.hash = '';
  });

  it('opens a profile from a universal deep link hash', async () => {
    window.location.hash = '#https://nova.app/profile/katie';
    render(<App />);
    expect((await screen.findAllByTestId('profile-screen')).length).toBeGreaterThan(0);
    window.location.hash = '';
  });

  it('asks before joining a group from an invite link', async () => {
    window.location.hash = '#nova://chat/thailand?invite=abcdef123456';
    render(<App />);

    const dialog = await screen.findByTestId('join-group-dialog');
    expect(dialog.textContent).toContain('Thailand Trip');
    fireEvent.click(screen.getByRole('button', { name: 'chat.joinDecline' }));
    expect(screen.queryByTestId('join-group-dialog')).toBeNull();
    window.location.hash = '';
  });

  it('opens the group after the invite is accepted', async () => {
    window.location.hash = '#nova://chat/thailand?invite=abcdef123456';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'chat.joinAccept' }));
    expect((await screen.findAllByTestId('chat-screen')).length).toBeGreaterThan(0);
    expect(screen.queryByTestId('join-group-dialog')).toBeNull();
    // Accepting an invite only sends a request; an admin still has to approve it.
    expect(getGroupMembership('thailand')).toBe('pending');
    window.location.hash = '';
    localStorage.removeItem('nova_group_membership_thailand');
  });

  it('ignores a deep link to an unknown channel', () => {
    window.location.hash = '#nova://channel/does-not-exist';
    render(<App />);
    expect(screen.queryByTestId('channel-screen')).toBeNull();
    window.location.hash = '';
  });

  it('does not render the app icon in the desktop rail', () => {
    render(<App />);
    expect(screen.queryByTestId('app-icon')).toBeNull();
  });

  it('opens the mesh map from the desktop rail and closes it from the mobile header', async () => {
    render(<App />);
    // Let the async screen chunks mount, then open the map from Settings —
    // where the entry lives now (the rail no longer has a map button).
    await screen.findAllByTestId('chats-screen');
    fireEvent.click(screen.getByRole('button', { name: 'settings.title' }));
    fireEvent.click(screen.getByRole('button', { name: 'meshMap.title' }));

    const mapScreens = await screen.findAllByTestId('mesh-map-screen');
    expect(mapScreens.length).toBeGreaterThan(0);
    expect(mapScreens.every((screen) => screen.getAttribute('data-live-inputs') === 'true')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'common.back' }));
    expect(screen.queryByTestId('mesh-map-screen')).toBeNull();
  });

  it('keeps the chat list mounted under the channel list on the Channels screen', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'common.channels' }));

    expect(screen.getAllByTestId('chats-screen').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Real Kyiv Life').length).toBeGreaterThan(0);
  });

  it('opens the selected channel detail from the mobile Channels list', async () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    try {
      render(<App />);
      fireEvent.click((await screen.findAllByTestId('mock-open-channel-list'))[0]);

      const channelList = await screen.findByTestId('channels-list-panel');
      expect(channelList).toBeInTheDocument();
      fireEvent.click(screen.getAllByTestId('channel-list-item')[0]);

      expect(await screen.findAllByTestId('channel-screen')).not.toHaveLength(0);
    } finally {
      if (originalMatchMedia) {
        Object.defineProperty(window, 'matchMedia', originalMatchMedia);
      } else {
        Reflect.deleteProperty(window, 'matchMedia');
      }
    }
  });

  it('desktop Folders button still opens the folder modal from the Channels screen', async () => {
    render(<App />);
    await screen.findAllByTestId('chats-screen');
    
    fireEvent.click(screen.getByRole('button', { name: 'common.channels' }));

    fireEvent.click(screen.getByTestId('desktop-open-folders'));
    expect(openFolderModalMock).toHaveBeenCalledTimes(1);
  });

  it('hides the Bots UI and ignores bot deep links when VITE_NOVA_BOTS=false', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_NOVA_BOTS', 'false');
    window.location.hash = '#nova://bot/echo_bot';

    try {
      const { default: DisabledApp } = await import('./App');
      render(<DisabledApp />);

      const settings = await screen.findByTestId('settings-modal');
      // A bot deep link would normally open Settings → Bots; it must be inert.
      expect(settings.getAttribute('data-isopen')).toBe('false');
      expect(settings.getAttribute('data-has-bot-session')).toBe('false');
    } finally {
      window.location.hash = '';
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
