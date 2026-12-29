/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, within, fireEvent, act, waitFor } from '@testing-library/react';
import { toDataURL } from 'qrcode';
import { ProfileScreen } from './ProfileScreen';
import {
  CONTACT_PROFILES,
  CURRENT_USER,
  KATIE_SHARED_MEDIA,
} from '../data/mockMessengerData';
import { CONTACT_OVERRIDES_KEY } from '../lib/contacts/contactOverrides';
import { loadAccount, saveAccount } from '../lib/account/account';
import { loadAllAccounts, MULTI_ACCOUNT_STORAGE_KEY } from '../lib/account/multiAccount';
import { useOfflineFetch } from '../test/offlineFetch';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (key === 'profile.devicesMany') return `${opts?.count} devices`;
      if (key === 'profile.deviceOne') return '1 device';
      if (key === 'profile.itemsCount') return `${opts?.count} items`;
      if (key === 'profile.mediaPosition') return `${opts?.current} of ${opts?.total}`;
      if (key === 'profile.sharedWith') return `Shared with ${opts?.name}`;
      if (key === 'profile.downloading') return `Downloading ${opts?.name}...`;
      if (key === 'profile.playingVoice') return `Playing voice note (${opts?.duration})...`;
      if (key === 'profile.voiceMessage') return `Voice message (${opts?.duration})`;
      if (key === 'profile.newDevice') return 'New device';
      if (key === 'profile.thisDevice') return 'This device';
      if (key === 'profile.scanQrWithCamera') return 'Scan QR with camera';
      if (key === 'profile.myQR') return 'QR Code';
      if (key === 'profile.stopCameraScan') return 'Stop camera scan';
      if (key === 'profile.linkNewDevice') return 'Link a new device';
      return key;
    },
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const securityState = vi.hoisted(() => ({
  identity: null as null | { signingPublicKey: string; fingerprint: string },
}));
const premiumState = vi.hoisted(() => ({ active: false }));

vi.mock('../hooks/useSecurity', () => ({
  useSecurity: () => ({ identity: securityState.identity }),
}));
vi.mock('../hooks/useAccount', () => ({
  useAccount: () => {
    // Read from multi-account storage for test consistency
    const accounts = JSON.parse(localStorage.getItem(MULTI_ACCOUNT_STORAGE_KEY) || '[]');
    const activeAccount = accounts.find((a: any) => a.id === CURRENT_USER.id) || accounts[0];
    const account = activeAccount || {
      displayName: 'Nova user',
      nickname: '@nova_user',
      phone: '',
      avatar: '',
      status: 'Online',
      createdAt: Date.now(),
    };
    return {
      account,
      updateAccount: vi.fn((patch: any) => {
        if (activeAccount) {
          Object.assign(activeAccount, patch);
          localStorage.setItem(MULTI_ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
        }
        return { ...account, ...patch };
      }),
      accounts,
      activeAccount,
      switchAccount: vi.fn(),
      addAccount: vi.fn(),
      removeAccount: vi.fn(),
    };
  },
}));
vi.mock('../lib/premium', () => ({
  isPremium: () => premiumState.active,
}));

vi.mock('qrcode', () => ({
  toDataURL: vi.fn(async () => 'data:image/png;base64,abc123'),
}));

vi.mock('./VideoCallOverlay', () => ({
  VideoCallOverlay: ({ isOpen, contactName }: { isOpen: boolean; contactName: string }) =>
    isOpen ? <div data-testid="video-call-overlay">{contactName}</div> : null,
}));

const initialProfiles = Object.fromEntries(
  Object.entries(CONTACT_PROFILES).map(([id, profile]) => [id, { ...profile }]),
);

const renderProfile = (
  profileId = CURRENT_USER.id,
  props: { onOpenSettings?: () => void; onOpenChat?: () => void; onBack?: () => void } = {},
) =>
  render(
    <ProfileScreen
      profileId={profileId}
      onBack={props.onBack ?? vi.fn()}
      onOpenChat={props.onOpenChat ?? vi.fn()}
      onOpenSettings={props.onOpenSettings}
    />,
  );

/** The additional phone is masked until the user double-clicks the value. */
const revealPhone = () => {
  const value = screen.getByText('profile.additionalPhone').nextElementSibling!;
  fireEvent.doubleClick(value);
};

const firstMedia = KATIE_SHARED_MEDIA[0];
const firstVideo = KATIE_SHARED_MEDIA.find((item) => item.type === 'video')!;

const setOwnAccountAvatar = () => {
  // Save to both old and new storage for backwards compatibility
  saveAccount({ ...loadAccount(), avatar: 'data:image/png;base64,avatar' });
  // Also add to multi-account system
  const accounts = loadAllAccounts();
  const primary = accounts.find(a => a.id === CURRENT_USER.id);
  if (primary) {
    primary.avatar = 'data:image/png;base64,avatar';
    localStorage.setItem(MULTI_ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
  }
};

beforeEach(() => {
  localStorage.clear();
  securityState.identity = null;
  premiumState.active = false;
  for (const [id, profile] of Object.entries(initialProfiles)) {
    CONTACT_PROFILES[id] = { ...profile };
  }
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(async () => undefined) },
    configurable: true,
  });
  Object.defineProperty(navigator, 'share', {
    value: undefined,
    configurable: true,
  });
  Object.defineProperty(HTMLMediaElement.prototype, 'play', {
    value: vi.fn(async () => undefined),
    configurable: true,
  });
  Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
    value: vi.fn(),
    configurable: true,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ProfileScreen - ID-based anonymous profile', () => {
  it('shows the Premium crown only on the current user profile', () => {
    premiumState.active = true;
    const ownProfile = renderProfile(CURRENT_USER.id);
    expect(screen.getByTestId('premium-crown')).toBeTruthy();
    ownProfile.unmount();

    renderProfile('katie');
    expect(screen.queryByTestId('premium-crown')).toBeNull();
  });

  it('renders nickname as the primary identifier, not phone', () => {
    renderProfile('katie');
    expect(screen.getByText('profile.nickname')).toBeTruthy();
    expect(screen.getByText('@Katie_Rogers')).toBeTruthy();
    expect(screen.queryByText('Phone Number')).toBeNull();
  });

  it('shows the optional phone field as empty for a new local account', () => {
    renderProfile();
    const phoneLabel = screen.getByText('profile.additionalPhone');
    expect(phoneLabel.nextElementSibling?.textContent).toBe('—');
  });

  it('renders additional phone as an optional secondary field', () => {
    renderProfile('katie');
    expect(screen.getByText('profile.additionalPhone')).toBeTruthy();
    // The number is masked until it is deliberately revealed (double-click).
    revealPhone();
    expect(screen.getByText('+38 063 980 20 90')).toBeTruthy();
  });

  it('does not render call or video call placeholders', () => {
    renderProfile('kurt');
    expect(screen.queryByText('Call')).toBeNull();
    expect(screen.queryByText('Video call')).toBeNull();
    expect(screen.queryByText('Calling...')).toBeNull();
  });
});

describe('ProfileScreen - production-safe missing contact', () => {
  it('renders a neutral profile placeholder when seeded contacts are absent', () => {
    delete CONTACT_PROFILES.katie;

    expect(() => renderProfile('unseeded-contact')).not.toThrow();
    expect(screen.getByText('chat.newConversation')).toBeTruthy();
    expect(screen.getByText('profile.nickname')).toBeTruthy();
    expect(screen.queryByText('@Katie_Rogers')).toBeNull();
  });
});

useOfflineFetch();

describe('ProfileScreen - header and avatar', () => {
  it('exposes 44px header actions and calls onBack', () => {
    const onBack = vi.fn();
    renderProfile('katie', { onBack });

    const back = screen.getByTitle('common.back');
    expect(back.className).toContain('w-11');
    expect(back.className).toContain('h-11');
    for (const action of [back, screen.getByTitle('common.share'), screen.getByTitle('profile.editContact')]) {
      expect(action.className).toContain('min-w-11');
      expect(action.className).toContain('min-h-11');
      expect(action.className).toContain('focus-visible:outline');
      expect(action.className).toContain('motion-reduce:transition-none');
    }
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders the avatar image instead of hiding it behind initials', async () => {
    renderProfile('katie');
    expect(await screen.findByAltText('Katie Rogers')).toBeTruthy();
    expect(screen.queryByText('KR')).toBeNull();
  });

  it('keeps avatar edit and remove buttons outside the clipped avatar circle', () => {
    setOwnAccountAvatar();
    renderProfile();
    const edit = screen.getByRole('button', { name: 'profile.changeAvatar' });
    const remove = screen.getByRole('button', { name: 'profile.removeAvatar' });
    expect(edit.className).toContain('w-11');
    expect(edit.className).toContain('h-11');
    expect(edit.className).toContain('min-w-11 min-h-11');
    expect(edit.parentElement?.className).toContain('relative');
    expect(edit.parentElement?.className).not.toContain('overflow-hidden');
    expect(remove.parentElement?.className).not.toContain('overflow-hidden');
  });

  it('falls back to initials when the avatar fails to load', async () => {
    renderProfile('katie');
    fireEvent.error(await screen.findByAltText('Katie Rogers'));
    expect(screen.getByText('KR')).toBeTruthy();
    expect(screen.queryByAltText('Katie Rogers')).toBeNull();
  });

  it('applies a stored contact avatar override', () => {
    localStorage.setItem(
      CONTACT_OVERRIDES_KEY,
      JSON.stringify({ katie: { avatar: '' } }),
    );
    renderProfile('katie');

    expect(screen.getByText('KR')).toBeTruthy();
    expect(screen.queryByAltText('Katie Rogers')).toBeNull();
  });

  it('removes the own avatar and persists it in the account', () => {
    setOwnAccountAvatar();
    renderProfile();
    fireEvent.click(screen.getByRole('button', { name: 'profile.removeAvatar' }));

    expect(screen.getByText('NU')).toBeTruthy();
    const accounts = JSON.parse(localStorage.getItem(MULTI_ACCOUNT_STORAGE_KEY)!);
    const activeAccount = accounts.find((a: any) => a.id === CURRENT_USER.id);
    expect(activeAccount?.avatar).toBe('');
  });
});

describe('ProfileScreen - quick actions', () => {
  it('opens the chat from Message', () => {
    const onOpenChat = vi.fn();
    renderProfile('katie', { onOpenChat });
    const message = screen.getByRole('button', { name: 'profile.message' });
    const quickActions = screen.getByTestId('profile-quick-actions');
    expect(quickActions.className).toContain('grid-cols-2');
    expect(quickActions.className).toContain('min-[420px]:grid-cols-4');
    expect(message.className).toContain('min-w-0');
    expect(message.className).toContain('min-h-[76px]');
    expect(within(message).getByText('profile.message').className).toContain('break-words');
    fireEvent.click(message);
    expect(onOpenChat).toHaveBeenCalledTimes(1);
  });

  it('opens and closes the audio call overlay', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.audio' }));
    expect(screen.getByText('Calling...')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(screen.queryByText('Calling...')).toBeNull();
  });

  it('opens the video call overlay', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.video' }));
    expect(screen.getByTestId('video-call-overlay').textContent).toBe('Katie Rogers');
  });

  it('opens settings from More on the own profile', () => {
    const onOpenSettings = vi.fn();
    renderProfile(CURRENT_USER.id, { onOpenSettings });
    fireEvent.click(screen.getByText('settings.title').closest('button')!);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('does not expose settings for another contact', () => {
    const onOpenSettings = vi.fn();
    renderProfile('katie', { onOpenSettings });
    expect(screen.queryByText('settings.title')).toBeNull();
    expect(onOpenSettings).not.toHaveBeenCalled();
  });
});

describe('ProfileScreen - inline field editing', () => {
  const nicknameRow = () =>
    screen.getByText('profile.nickname').closest('div')!.parentElement!.parentElement!;
  const phoneRow = () =>
    screen.getByText('profile.additionalPhone').closest('div')!.parentElement!.parentElement!;

  it('edits the nickname and persists it locally', () => {
    renderProfile('katie');
    fireEvent.click(within(nicknameRow()).getByTitle('common.edit'));

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'NewNick' } });
    fireEvent.click(screen.getByTitle('common.save'));

    expect(screen.getByText('NewNick')).toBeTruthy();
    expect(screen.queryByText('@Katie_Rogers')).toBeNull();
    expect(JSON.parse(localStorage.getItem(CONTACT_OVERRIDES_KEY)!).katie.nickname).toBe('NewNick');
  });

  it('edits the additional phone number', () => {
    renderProfile('katie');
    fireEvent.click(within(phoneRow()).getByTitle('common.edit'));

    fireEvent.change(screen.getByRole('textbox'), { target: { value: '+1 234 5678' } });
    fireEvent.click(screen.getByTitle('common.save'));

    revealPhone();
    expect(screen.getByText('+1 234 5678')).toBeTruthy();
    expect(screen.queryByText('+38 063 980 20 90')).toBeNull();
  });

  it('cancelling the edit keeps the original value', () => {
    renderProfile('katie');
    fireEvent.click(within(nicknameRow()).getByTitle('common.edit'));

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Discarded' } });
    fireEvent.click(screen.getByTitle('common.cancel'));

    expect(screen.getByText('@Katie_Rogers')).toBeTruthy();
    expect(screen.queryByText('Discarded')).toBeNull();
  });

  it('copies the handle to the clipboard', async () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.copy' }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('nova://katie_rogers');
    });
  });

  it('clears transient feedback timers when the profile unmounts', async () => {
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const view = renderProfile('katie');

    fireEvent.click(screen.getByRole('button', { name: 'common.copy' }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('nova://katie_rogers');
      expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 1800);
    });

    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(screen.getByText('profile.copyId'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('katie');
      expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 2200);
    });

    const copiedFieldTimer = setTimeoutSpy.mock.results[setTimeoutSpy.mock.calls.findIndex((call) => call[1] === 1800)]?.value;
    const mediaToastTimer = setTimeoutSpy.mock.results[setTimeoutSpy.mock.calls.findIndex((call) => call[1] === 2200)]?.value;
    view.unmount();

    expect(clearTimeoutSpy).toHaveBeenCalledWith(copiedFieldTimer);
    expect(clearTimeoutSpy).toHaveBeenCalledWith(mediaToastTimer);
  });
});

describe('ProfileScreen - contact options', () => {
  it('opens an anchored menu with working contact actions', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));

    const menu = screen.getByRole('menu', { name: 'profile.contactOptions' });
    expect(within(menu).getByText('profile.editContact')).toBeTruthy();
    expect(within(menu).getByText('profile.copyId')).toBeTruthy();
  });

  it('edits a contact through the modal and persists every field', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(screen.getByText('profile.editContact'));

    fireEvent.change(screen.getByLabelText('profile.name'), {
      target: { value: 'Katie Updated' },
    });
    fireEvent.change(screen.getByLabelText('profile.nickname'), {
      target: { value: '@Katie_New' },
    });
    fireEvent.change(screen.getByLabelText('profile.phone'), {
      target: { value: '+1 555 0100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    expect(screen.getByText('Katie Updated')).toBeTruthy();
    expect(screen.getByText('@Katie_New')).toBeTruthy();
    revealPhone();
    expect(screen.getByText('+1 555 0100')).toBeTruthy();
    expect(screen.getByText('profile.contactUpdated')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(CONTACT_OVERRIDES_KEY)!).katie).toEqual({
      name: 'Katie Updated',
      nickname: '@Katie_New',
      phone: '+1 555 0100',
    });
  });

  it('opens contact editing from the header pencil', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByTitle('profile.editContact'));
    expect(screen.getByLabelText('profile.name')).toBeTruthy();
  });

  it('cancels contact editing without persisting', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(screen.getByText('profile.editContact'));

    fireEvent.change(screen.getByLabelText('profile.name'), {
      target: { value: 'Discarded Name' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    expect(screen.queryByText('Discarded Name')).toBeNull();
    expect(localStorage.getItem(CONTACT_OVERRIDES_KEY)).toBeNull();
  });

  it('copies the contact ID and shows feedback', async () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(screen.getByText('profile.copyId'));

    expect(screen.queryByRole('menu', { name: 'profile.contactOptions' })).toBeNull();
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('katie');
      expect(screen.getByText('profile.contactIdCopied')).toBeTruthy();
    });
  });

  it('opens the share modal from the menu', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'profile.contactOptions' })).getByRole(
        'menuitem',
        { name: 'common.share' },
      ),
    );
    expect(screen.getByText('contact.shareTitle')).toBeTruthy();
  });

  it('closes the menu with Escape and with an outside click', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.keyDown(screen.getByRole('menu', { name: 'profile.contactOptions' }), {
      key: 'Escape',
    });
    expect(screen.queryByRole('menu', { name: 'profile.contactOptions' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'common.more' }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu', { name: 'profile.contactOptions' })).toBeNull();
  });

  it('applies a stored contact override on mount', () => {
    localStorage.setItem(
      CONTACT_OVERRIDES_KEY,
      JSON.stringify({ katie: { name: 'Stored Katie', nickname: '@stored', phone: '+9 999' } }),
    );
    renderProfile('katie');
    expect(screen.getByText('Stored Katie')).toBeTruthy();
    expect(screen.getByText('@stored')).toBeTruthy();
    revealPhone();
    // Search highlighting can split the text into spans, so match on the row.
    expect(screen.getByText('profile.additionalPhone').nextElementSibling?.textContent).toContain('+9 999');
  });
});

describe('ProfileScreen - QR and security modals', () => {
  it('generates a real QR code and closes with Escape', async () => {
    renderProfile('katie');
    await act(async () => {
      fireEvent.click(screen.getByTitle('common.contact'));
      await Promise.resolve();
    });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByAltText('QR Code').getAttribute('src')).toBe(
      'data:image/png;base64,abc123',
    );

    fireEvent.keyDown(document.documentElement, { key: 'Escape' });
    expect(screen.queryByAltText('QR Code')).toBeNull();
  });

  it('opens the safety number dialog for the own profile', async () => {
    securityState.identity = {
      signingPublicKey: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      fingerprint: 'ABCDEF0123456789',
    };
    renderProfile();
    await act(async () => {
      fireEvent.click(screen.getByTitle('profile.safetyNumber'));
      await Promise.resolve();
    });
    expect(screen.getByPlaceholderText('profile.safetyNumber')).toBeTruthy();
    fireEvent.keyDown(document.documentElement, { key: 'Escape' });
    expect(screen.queryByPlaceholderText('profile.safetyNumber')).toBeNull();
  });

  it('opens the share contact modal from the header', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByTitle('common.share'));
    expect(screen.getByText('contact.shareTitle')).toBeTruthy();
  });

  it('uses the cryptographic fingerprint for the own-profile QR link', async () => {
    securityState.identity = {
      signingPublicKey: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      fingerprint: 'nova_pk_0123456789abcdef',
    };
    renderProfile();

    await act(async () => {
      fireEvent.click(screen.getByTitle('common.contact'));
      await Promise.resolve();
    });

    expect(toDataURL).toHaveBeenCalledWith(
      'nova://profile/nova_pk_0123456789abcdef',
      expect.objectContaining({ width: 260 }),
    );
  });
});

describe('ProfileScreen - media tabs and lightbox', () => {
  it('shows an empty state instead of leaking another contact media', () => {
    renderProfile('thailand');
    expect(screen.getByTestId('profile-media-empty').textContent).toBe(
      'profile.noSharedMedia',
    );
    expect(screen.queryByRole('button', { name: firstMedia.caption })).toBeNull();
  });

  it('filters photos and videos', () => {
    renderProfile('katie');
    expect(screen.getByRole('button', { name: firstVideo.caption })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /profile\.photos/ }));
    expect(screen.queryByRole('button', { name: firstVideo.caption })).toBeNull();
    expect(screen.getByRole('button', { name: firstMedia.caption })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /profile\.videos/ }));
    expect(screen.queryByRole('button', { name: firstMedia.caption })).toBeNull();
    expect(screen.getByRole('button', { name: firstVideo.caption })).toBeTruthy();
  });

  it('opens the accessible lightbox, traps focus, navigates and restores focus on Escape', () => {
    renderProfile('katie');
    const trigger = screen.getByRole('button', { name: firstMedia.caption });
    trigger.focus();
    fireEvent.click(trigger);
    const lightbox = screen.getByRole('dialog', { name: 'profile.mediaViewer' });
    expect(lightbox.getAttribute('aria-modal')).toBe('true');
    expect(lightbox.contains(document.activeElement)).toBe(true);
    expect(within(lightbox).getByText(/^1 of \d+$/)).toBeTruthy();

    fireEvent.click(within(lightbox).getByRole('button', { name: 'common.next' }));
    expect(within(lightbox).getByText(/^2 of \d+$/)).toBeTruthy();

    fireEvent.click(within(lightbox).getByRole('button', { name: 'common.previous' }));
    expect(within(lightbox).getByText(/^1 of \d+$/)).toBeTruthy();

    fireEvent.keyDown(document.documentElement, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'profile.mediaViewer' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps the lightbox visually lightweight and uses compact media controls', () => {
    renderProfile('katie');
    const mediaTile = screen.getByRole('button', { name: firstMedia.caption });
    expect(mediaTile.className).toContain('rounded-[10px]');
    fireEvent.click(mediaTile);
    const lightbox = screen.getByTestId('media-lightbox');
    expect(lightbox.className).toContain('backdrop-blur-[2px]');
    expect(lightbox.className).not.toContain('backdrop-blur-xl');
    const next = within(lightbox).getByRole('button', { name: 'common.next' });
    expect(next.className).toContain('rounded-[10px]');
    const mediaFrame = lightbox.querySelector('.rounded-\\[14px\\]') as HTMLElement | null;
    expect(mediaFrame).toBeTruthy();
  });

  it('swipes between media items on touch devices', () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: firstMedia.caption }));
    const lightbox = screen.getByTestId('media-lightbox');

    fireEvent.touchStart(lightbox, { touches: [{ clientX: 220 }] });
    fireEvent.touchEnd(lightbox, { changedTouches: [{ clientX: 80 }] });
    expect(within(lightbox).getByText(/^2 of \d+$/)).toBeTruthy();

    fireEvent.touchStart(lightbox, { touches: [{ clientX: 80 }] });
    fireEvent.touchEnd(lightbox, { changedTouches: [{ clientX: 220 }] });
    expect(within(lightbox).getByText(/^1 of \d+$/)).toBeTruthy();
  });

  it('shares media through the clipboard fallback and downloads it', async () => {
    renderProfile('katie');
    fireEvent.click(screen.getByRole('button', { name: firstMedia.caption }));
    const lightbox = screen.getByTestId('media-lightbox');

    fireEvent.click(within(lightbox).getByRole('button', { name: 'common.share' }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(firstMedia.url);
      expect(screen.getByText('profile.sharedToClipboard')).toBeTruthy();
    });

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    fireEvent.click(within(lightbox).getByRole('button', { name: 'profile.download' }));
    expect(screen.getByText('profile.downloaded')).toBeTruthy();
  });

  it('opens the chat from the lightbox', () => {
    const onOpenChat = vi.fn();
    renderProfile('katie', { onOpenChat });
    fireEvent.click(screen.getByRole('button', { name: firstMedia.caption }));
    fireEvent.click(screen.getByText('profile.showInChat'));
    expect(onOpenChat).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('media-lightbox')).toBeNull();
  });

  it('downloads files, copies links and plays voice notes', async () => {
    renderProfile('katie');

    fireEvent.click(screen.getByRole('button', { name: /common\.files/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'profile.download' })[0]);
    expect(screen.getByText('Downloading Trip_Schedule_Kyiv.pdf...')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /common\.links/ }));
    fireEvent.click(screen.getByText(/Harry[’']s Bar & Kitchen/));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://harrysbar.com');
      expect(screen.getByText('profile.linkCopied')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /common\.voice/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'profile.playVoice' })[0]);
    expect(screen.getByText(/^Playing voice note \(\d+:\d+\)\.\.\.$/)).toBeTruthy();
  });
});

describe('ProfileScreen - own account actions', () => {
  it('edits and persists the display name for the own account', () => {
    // Initialize multi-account storage
    if (!localStorage.getItem(MULTI_ACCOUNT_STORAGE_KEY)) {
      const primary = loadAccount();
      localStorage.setItem(MULTI_ACCOUNT_STORAGE_KEY, JSON.stringify([{
        ...primary,
        isPrimary: true,
        addedAt: primary.createdAt,
        lastUsedAt: Date.now(),
      }]));
    }
    renderProfile();
    fireEvent.click(screen.getByTitle('profile.editProfile'));

    const input = screen.getByLabelText('profile.name');
    fireEvent.change(input, { target: { value: 'Nova Tester' } });
    fireEvent.click(screen.getByLabelText('common.save'));

    // Check localStorage directly since the mock doesn't trigger React re-renders
    const accounts = JSON.parse(localStorage.getItem(MULTI_ACCOUNT_STORAGE_KEY)!);
    const activeAccount = accounts.find((a: any) => a.id === CURRENT_USER.id);
    expect(activeAccount?.displayName).toBe('Nova Tester');
  });
});

describe('ProfileScreen - device linking', () => {
  const identity = {
    signingPublicKey: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
    fingerprint: 'ABCDEF0123456789',
  };

  beforeEach(() => {
    securityState.identity = identity;
  });

  const openDeviceLink = async () => {
    renderProfile();
    await act(async () => {
      fireEvent.click(screen.getByText('profile.linkDevice'));
      await Promise.resolve();
    });
  };

  it('completes the two-device handshake through link and reply codes', async () => {
    await openDeviceLink();

    const link = await screen.findByTestId('device-link-url');
    const offerUrl = link.textContent ?? '';
    expect(offerUrl).toContain('nova://device-link?');

    fireEvent.click(screen.getByText('New device'));
    fireEvent.change(screen.getByLabelText('profile.enterLinkCode'), {
      target: { value: offerUrl },
    });
    fireEvent.click(screen.getByTestId('create-device-link-reply'));

    const reply = screen.getByTestId('device-link-reply').textContent ?? '';
    expect(reply).toContain('nova://device-link-response?');

    fireEvent.click(screen.getByText('This device'));
    fireEvent.change(screen.getByLabelText('profile.enterLinkCode'), { target: { value: reply } });
    fireEvent.click(screen.getByTestId('complete-device-link'));

    expect(screen.getAllByText(/profile\.linkedDevices/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByText('common.close')[0]);
    expect(screen.getByText('2 devices')).toBeTruthy();
  });

  it('rejects an invalid link without creating a reply code', async () => {
    await openDeviceLink();

    fireEvent.click(screen.getByText('New device'));
    fireEvent.change(screen.getByLabelText('profile.enterLinkCode'), {
      target: { value: 'https://example.com/device-link?code=ABCDEF' },
    });
    fireEvent.click(screen.getByTestId('create-device-link-reply'));

    expect(screen.getByRole('alert').textContent).toContain(
      'settings.networkProfileInvalid',
    );
    expect(screen.queryByTestId('device-link-reply')).toBeNull();
  });

  it('toggles camera QR scanner in new device mode and captures link', async () => {
    const mockTrack = { stop: vi.fn() };
    const mockStream = {
      getTracks: () => [mockTrack],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn(async () => mockStream),
      },
      configurable: true,
      writable: true,
    });

    await openDeviceLink();
    await screen.findByTestId('device-link-url');

    fireEvent.click(screen.getByText('New device'));

    const toggleBtn = screen.getByTestId('toggle-camera-scan');
    expect(toggleBtn.textContent).toContain('Scan QR with camera');

    await act(async () => {
      fireEvent.click(toggleBtn);
      await Promise.resolve();
    });

    expect(screen.getByTestId('camera-video-preview')).toBeTruthy();
    expect(screen.getByText('Stop camera scan')).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByTestId('capture-qr-button'));
      await Promise.resolve();
    });

    expect(screen.queryByTestId('camera-video-preview')).toBeNull();
    expect(mockTrack.stop).toHaveBeenCalled();
  });

  it('runs live encrypted history transfer across linked devices', async () => {
    await openDeviceLink();

    const link = await screen.findByTestId('device-link-url');
    const offerUrl = link.textContent ?? '';

    fireEvent.click(screen.getByText('New device'));
    fireEvent.change(screen.getByLabelText('profile.enterLinkCode'), {
      target: { value: offerUrl },
    });
    fireEvent.click(screen.getByTestId('create-device-link-reply'));

    const reply = screen.getByTestId('device-link-reply').textContent ?? '';

    fireEvent.click(screen.getByText('This device'));
    fireEvent.change(screen.getByLabelText('profile.enterLinkCode'), { target: { value: reply } });

    await act(async () => {
      fireEvent.click(screen.getByTestId('complete-device-link'));
      await Promise.resolve();
    });

    expect(screen.getAllByText(/profile\.linkedDevices/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText('New device'));
    await act(async () => {
      fireEvent.click(screen.getByTestId('sync-history-secondary'));
      await Promise.resolve();
    });

    expect((await screen.findAllByText(/profile\.historySynced/, {}, { timeout: 5000 })).length).toBeGreaterThan(0);
  });
});

describe('ProfileScreen - compact header', () => {
  it('keeps the sticky header lightweight and reduces background blur', () => {
    renderProfile('katie');
    const header = screen.getByTestId('profile-header');
    expect(header.className).toContain('backdrop-blur-[2px]');
    expect(header.className).not.toContain('backdrop-blur-md');
    expect(screen.getByTestId('profile-back-button').className).toContain('w-11');
    expect(screen.getByTestId('profile-back-button').className).toContain('rounded-[10px]');
    expect(screen.getByTestId('profile-back-button').className).toContain('motion-reduce:transition-none');
    expect(screen.getByTestId('profile-hero').className).toContain('rounded-[14px]');
  });
});

describe('ProfileScreen - horizontal lists', () => {
  it('uses a generated gap class and hides the scrollbar', () => {
    renderProfile('katie');
    const list = screen.getByTestId('profile-tabs');
    expect(list.className).toContain('no-scrollbar');
    expect(list.className).toContain('gap-2');
    expect(list.className).not.toContain('gap-[2]');
    expect(list.className).not.toContain('scrollbar-x');
  });
});
