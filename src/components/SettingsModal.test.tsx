/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SettingsModal } from './SettingsModal';
import { usePremium } from '../hooks/usePremium';
import { ACCENT_COLORS } from '../lib/ui/appearance';
import { PIN_ENABLED_KEY, PIN_HASH_KEY } from '../context/SecurityContext';

const languageMock = vi.hoisted(() => ({
  changeLanguage: vi.fn(),
  onClose: vi.fn(),
  languages: [
    { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
    { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  ],
}));

const securityMock = vi.hoisted(() => ({
  identity: null as { mnemonic: string } | null,
  is2FAEnabled: false,
  totpSecret: null as string | null,
  pinEnabled: false,
  enable2FA: vi.fn(async () => true),
  disable2FA: vi.fn(),
  setPin: vi.fn(async () => {}),
  verifyPin: vi.fn(async () => true),
  removePin: vi.fn(async () => {}),
  exportEncryptedBackup: vi.fn(async () => new Blob(['backup'])),
  importEncryptedBackup: vi.fn(async () => ({})),
  clearLocalEncryptedData: vi.fn(async () => {}),
}));

const cloudMock = vi.hoisted(() => ({
  uploadEncryptedBackup: vi.fn(async () => {}),
  downloadEncryptedBackup: vi.fn(async () => new Blob(['NOVA_BACKUP cloud-backup'])),
}));

const premiumMock = vi.hoisted(() => ({
  premium: false,
  canUseThemes: false,
  freeDays: 0,
  checkout: vi.fn(async () => ({ ok: true, error: undefined, orderId: 'test-order', url: 'https://example.com' })),
}));
const premiumActivationMock = vi.hoisted(() => ({
  activate: vi.fn(),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: languageMock.changeLanguage,
    languages: languageMock.languages,
  }),
}));
vi.mock('../lib/storage/cloudBackup', () => cloudMock);
vi.mock('../lib/dataExport', () => ({
  downloadMyDataExport: vi.fn(async () => 'nova_my_data_export.json'),
}));
vi.mock('../hooks/useSecurity', () => ({
  useSecurity: () => securityMock,
}));
vi.mock('../hooks/usePremium', () => ({
  usePremium: vi.fn(),
}));
vi.mock('../lib/premium', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/premium')>()),
  activatePremiumLicense: premiumActivationMock.activate,
}));

const renderSettings = (onClose = vi.fn(), onOpenAnalytics?: () => void) => {
  (usePremium as ReturnType<typeof vi.fn>).mockReturnValue({
    premium: premiumMock.premium,
    loading: false,
    checkout: premiumMock.checkout,
    canUse: (feature: string) => {
      if (feature === 'chat_themes') return premiumMock.canUseThemes;
      if (feature === 'ads_free') return premiumMock.premium;
      return false;
    },
    freeDaysRemaining: () => premiumMock.freeDays,
    minSubscriptionCost: 390,
  });
  const utils = render(
    <SettingsModal isOpen onClose={onClose} onOpenAnalytics={onOpenAnalytics} />,
  );
  return { ...utils, onClose };
};

describe('SettingsModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-preset');
    document.documentElement.style.fontSize = '';
    document.documentElement.style.colorScheme = '';
    document.documentElement.style.removeProperty('--nova-accent-color');
    document.body.className = '';
    document.body.style.backgroundColor = '';
    document.body.style.color = '';
    securityMock.identity = null;
    securityMock.is2FAEnabled = false;
    securityMock.totpSecret = null;
    securityMock.pinEnabled = false;
    securityMock.verifyPin.mockResolvedValue(true);
    premiumMock.premium = false;
    premiumMock.canUseThemes = false;
    premiumMock.freeDays = 0;
    premiumActivationMock.activate.mockReset();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('uses localized labels for font-size presets', () => {
    renderSettings();

    expect(screen.getByTestId('settings-search').getAttribute('placeholder')).toBe('settings.searchPlaceholder');
    const presets = screen.getByTestId('settings-font-size-presets');
    expect(presets.textContent).toContain('settings.fontSizeSmall');
    expect(presets.textContent).toContain('settings.fontSizeMedium');
    expect(presets.textContent).toContain('settings.fontSizeLarge');
  });

  it('renders an accessible dialog', () => {
    renderSettings();
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText('settings.title')).toBeTruthy();
    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton.className).toContain('min-w-11');
    expect(closeButton.className).toContain('min-h-11');
    expect(closeButton.className).toContain('rounded-[10px]');
    expect(closeButton.className).toContain('motion-reduce:transition-none');
    expect(screen.getByTestId('settings-dialog-header')).toBeTruthy();
    expect(screen.getByTestId('settings-title-icon').className).toContain('nova-settings-title-icon');
    expect(screen.getByTestId('settings-title-icon').className).toContain('rounded-[10px]');
    expect(screen.getByTestId('open-account-switcher')).toBeTruthy();
    expect(screen.getByTestId('settings-scroll-content').className).toContain('nova-settings-scroll-content');
    expect(dialog.className).toContain('rounded-t-[14px]');
    expect(dialog.className).toContain('sm:rounded-[14px]');
    expect(dialog.className).toContain('motion-reduce:animate-none');
    const compactActionCards = Array.from(dialog.querySelectorAll('button')).filter((button) => button.className.includes('rounded-[10px]'));
    expect(compactActionCards.length).toBeGreaterThanOrEqual(5);
  });

  it('keeps backup entry actions at the 44px touch and keyboard-focus baseline', () => {
    renderSettings();
    for (const name of [/settings.exportBackup/, /settings.importBackup/]) {
      const action = screen.getByRole('button', { name });
      expect(action.className).toContain('min-h-11');
      expect(action.className).toContain('focus-visible:outline');
      expect(action.className).toContain('motion-reduce:transition-none');
    }
  });

  it('keeps settings search clear and result actions at the 44px touch baseline', () => {
    renderSettings();
    const search = screen.getByTestId('settings-search');
    fireEvent.change(search, { target: { value: 'language' } });

    const result = screen.getByTestId('settings-search-result-settings-language');
    expect(result.className).toContain('min-h-11');
    expect(result.className).toContain('focus-visible:outline');

    const clear = screen.getByRole('button', { name: 'common.clear' });
    expect(clear.className).toContain('h-11');
    expect(clear.className).toContain('w-11');
    expect(clear.className).toContain('min-h-11');
    expect(clear.className).toContain('min-w-11');
    expect(clear.className).toContain('focus-visible:outline');
  });

  it('keeps compact appearance and language controls at the standard touch height', () => {
    renderSettings();
    const themeButtons = Array.from(
      screen.getByText('settings.theme').parentElement?.querySelectorAll('button') ?? [],
    );
    expect(themeButtons).toHaveLength(3);
    expect(themeButtons.every((button) => ['true', 'false'].includes(button.getAttribute('data-selected') ?? ''))).toBe(true);
    expect(themeButtons.filter((button) => button.getAttribute('data-selected') === 'true')).toHaveLength(1);
    themeButtons.forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('flex-col');
      expect(button.className).toContain('min-w-0');
    });
    const fontButtons = screen.getByTestId('settings-font-size-presets').querySelectorAll('button');
    expect(fontButtons.length).toBeGreaterThan(0);
    fontButtons.forEach((button) => expect(button.className).toContain('min-h-11'));
    const privacySelectors = screen.getAllByTestId('privacy-scope-selector');
    expect(privacySelectors).toHaveLength(5);
    privacySelectors.forEach((selector) => {
      const buttons = selector.querySelectorAll('button');
      expect(buttons).toHaveLength(3);
      buttons.forEach((button) => {
        expect(button.className).toContain('whitespace-normal');
        expect(button.className).not.toContain('break-words');
        expect(button.className).toContain('min-w-0');
        expect(button.className).toContain('min-h-11');
      });
    });
    const notificationSelectors = screen.getAllByTestId('notification-level-selector');
    expect(notificationSelectors).toHaveLength(4);
    notificationSelectors.forEach((selector) => {
      const buttons = selector.querySelectorAll('button');
      expect(buttons).toHaveLength(3);
      buttons.forEach((button) => {
        expect(button.className).toContain('whitespace-normal');
        expect(button.className).not.toContain('break-words');
        expect(button.className).toContain('min-w-0');
        expect(button.className).toContain('min-h-11');
      });
    });
    const handButtons = screen.getByRole('radiogroup', { name: 'settings.fabSide' }).querySelectorAll('button');
    expect(handButtons).toHaveLength(2);
    handButtons.forEach((button) => expect(button.className).toContain('min-h-11'));
    const languageButton = screen.getByTitle('settings.language');
    expect(languageButton.className).toContain('min-h-11');
    const activationButton = screen.getByTestId('premium-license-activation').querySelector('button');
    expect(activationButton?.className).toContain('min-h-11');
  });

  it('can open after mounting closed without changing the hook order', () => {
    const onClose = vi.fn();
    const { rerender } = render(<SettingsModal isOpen={false} onClose={onClose} />);

    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<SettingsModal isOpen onClose={onClose} />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('settings.title')).toBeTruthy();
  });

  it('opens the bot registry when requested from primary navigation', async () => {
    const session = {
      ensureReady: vi.fn(async () => {}),
      listBots: vi.fn(() => []),
    };
    const onBotsOpenHandled = vi.fn();

    render(
      <SettingsModal
        isOpen
        onClose={vi.fn()}
        getBotSession={() => session as never}
        openBotsOnOpen
        onBotsOpenHandled={onBotsOpenHandled}
      />,
    );

    await waitFor(() => expect(screen.getByText('bot.availableTitle')).toBeTruthy());
    expect(screen.getByRole('dialog', { name: 'bot.title' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByTestId('available-bot-movie_catalog')).toBeTruthy();
    expect(screen.getByTestId('bots-registry-dialog').className).toContain('nova-bots-registry-dialog');
    expect(screen.getByTestId('bots-registry-dialog').className).toContain('rounded-t-[14px]');
    expect(screen.getByTestId('bots-registry-dialog').className).toContain('sm:rounded-[14px]');
    expect(screen.getByTestId('bots-registry-dialog').className).toContain('motion-reduce:animate-none');
    expect(screen.getByTestId('bots-registry-footer').className).toContain('nova-bots-registry-footer');
    expect(screen.getByTestId('install-bot-movie_catalog').className).toContain('nova-bot-row-action');
    expect(session.ensureReady).toHaveBeenCalledTimes(1);
    expect(onBotsOpenHandled).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Movie Catalog 🎬')).toBeTruthy();
  });

  it('traps focus in the bot registry and closes only the nested dialog on Escape', async () => {
    const session = {
      ensureReady: vi.fn(async () => {}),
      listBots: vi.fn(() => []),
    };

    render(
      <SettingsModal
        isOpen
        onClose={vi.fn()}
        getBotSession={() => session as never}
        openBotsOnOpen
      />,
    );

    await waitFor(() => expect(screen.getByRole('dialog', { name: 'bot.title' })).toBeTruthy());
    const registry = screen.getByRole('dialog', { name: 'bot.title' });
    await waitFor(() => expect(registry.contains(document.activeElement)).toBe(true));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'bot.title' })).toBeNull();
    expect(screen.getByTestId('settings-dialog')).toBeTruthy();
    expect(screen.getByTestId('settings-dialog').contains(document.activeElement)).toBe(true);
  });

  it('closes the nested bot consent dialog on Escape and returns focus to the registry', async () => {
    const session = {
      ensureReady: vi.fn(async () => {}),
      listBots: vi.fn(() => []),
    };

    render(
      <SettingsModal
        isOpen
        onClose={vi.fn()}
        getBotSession={() => session as never}
        pendingBotInstall={{ id: 'movie_catalog' }}
      />,
    );

    await waitFor(() => expect(screen.getByRole('dialog', { name: 'bot.install' })).toBeTruthy());
    const consent = screen.getByRole('dialog', { name: 'bot.install' });
    expect(consent.className).toContain('rounded-t-[14px]');
    expect(consent.className).toContain('sm:rounded-[14px]');
    await waitFor(() => expect(consent.contains(document.activeElement)).toBe(true));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'bot.install' })).toBeNull();
    const registry = screen.getByRole('dialog', { name: 'bot.title' });
    expect(registry.contains(document.activeElement)).toBe(true);
  });

  it('traps focus in the recovery phrase dialog and returns focus to its Settings trigger', () => {
    securityMock.identity = { mnemonic: 'alpha beta gamma' };
    renderSettings();

    const trigger = screen.getByRole('button', { name: /settings\.showSeedPhrase/ });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'settings.showSeedPhrase' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'settings.showSeedPhrase' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('traps focus in the blocked users dialog and returns focus to its Settings trigger', () => {
    renderSettings();

    const trigger = screen.getByRole('button', { name: 'settings.blockedUsers' });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'settings.blockedUsers' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'settings.blockedUsers' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('traps focus in the developer registry and local manifest import dialogs', async () => {
    const session = {
      ensureReady: vi.fn(async () => {}),
      listBots: vi.fn(() => []),
    };

    render(
      <SettingsModal
        isOpen
        onClose={vi.fn()}
        getBotSession={() => session as never}
        openBotsOnOpen
      />,
    );

    const registry = await screen.findByRole('dialog', { name: 'bot.title' });
    const createLocal = screen.getByRole('button', { name: 'bot.createLocal' });
    createLocal.focus();
    fireEvent.click(createLocal);

    const developerDialog = screen.getByRole('dialog', { name: 'bot.devRegistryTitle' });
    expect(developerDialog.getAttribute('aria-modal')).toBe('true');
    expect(developerDialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'bot.devRegistryTitle' })).toBeNull();
    expect(registry.contains(document.activeElement)).toBe(true);

    const installFromFile = screen.getByRole('button', { name: 'bot.installFile' });
    installFromFile.focus();
    fireEvent.click(installFromFile);

    const importDialog = screen.getByRole('dialog', { name: 'bot.installFileTitle' });
    expect(importDialog.getAttribute('aria-modal')).toBe('true');
    expect(importDialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'bot.installFileTitle' })).toBeNull();
    expect(registry.contains(document.activeElement)).toBe(true);
  });

  it('opens the built-in bot permission consent from a Movie Catalog deep link', async () => {
    const session = {
      ensureReady: vi.fn(async () => {}),
      listBots: vi.fn(() => []),
      installBot: vi.fn(async () => ({})),
    };
    const onBotInstallHandled = vi.fn();

    render(
      <SettingsModal
        isOpen
        onClose={vi.fn()}
        getBotSession={() => session as never}
        pendingBotInstall={{ id: 'movie_catalog' }}
        onBotInstallHandled={onBotInstallHandled}
      />,
    );

    await waitFor(() => expect(screen.getByTestId('bot-install-confirm')).toBeTruthy());
    expect(screen.getByTestId('bot-install-consent-dialog').className).toContain('nova-bot-consent-dialog');
    expect(screen.getByTestId('bot-install-consent-scroll-content').className).toContain('nova-bot-consent-content');
    expect(screen.getByRole('switch', { name: 'bot.readMessages' }).className).toContain('nova-bot-permission-toggle');
    expect(screen.getByTestId('bot-install-confirm').parentElement?.className).toContain('nova-bot-consent-actions');
    expect(screen.getByRole('dialog', { name: 'bot.install' })).toHaveAttribute('aria-modal', 'true');
    const confirmButton = screen.getByTestId('bot-install-confirm');
    expect(confirmButton).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'bot.readMessages' })).toBeTruthy();

    for (const permission of ['bot.readMessages', 'bot.sendMessages', 'bot.inlineKeyboard', 'bot.media']) {
      expect(screen.getByRole('switch', { name: permission })).toHaveAttribute('aria-checked', 'false');
    }
    for (const rawPermission of ['read_messages', 'send_messages', 'inline_keyboard', 'media']) {
      expect(screen.queryByText(rawPermission)).toBeNull();
    }

    // An empty consent set cannot be confirmed or installed.
    fireEvent.click(confirmButton);
    expect(session.installBot).not.toHaveBeenCalled();

    // Updating the permission selection must not move keyboard focus away
    // from the control the user is operating.
    const readMessagesSwitch = screen.getByRole('switch', { name: 'bot.readMessages' });
    readMessagesSwitch.focus();
    fireEvent.click(readMessagesSwitch);
    expect(document.activeElement).toBe(readMessagesSwitch);
    expect(readMessagesSwitch).toHaveAttribute('aria-checked', 'true');

    // The permission was explicitly granted above; the other requested permissions remain off.
    expect(screen.getByRole('switch', { name: 'bot.readMessages' })).toHaveAttribute('aria-checked', 'true');
    for (const permission of ['bot.sendMessages', 'bot.inlineKeyboard', 'bot.media']) {
      expect(screen.getByRole('switch', { name: permission })).toHaveAttribute('aria-checked', 'false');
    }
    expect(confirmButton).toBeEnabled();

    fireEvent.click(confirmButton);
    await waitFor(() => expect(session.installBot).toHaveBeenCalledTimes(1));
    expect(session.installBot).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'movie_catalog' }),
      ['read_messages'],
    );
    expect(onBotInstallHandled).toHaveBeenCalledTimes(1);
  });

  it('keeps chat access for partially consented bots and allows later permission changes', async () => {
    const installedBot = {
      manifest: {
        id: 'movie_catalog',
        name: 'Movie Catalog',
        username: 'moviecatalog_bot',
        version: '1.0.0',
        commands: [],
        requestedPermissions: ['read_messages', 'send_messages', 'inline_keyboard', 'media'],
        entryPoint: '/examples/bots/movie-catalog/index.ts',
      },
      grantedPermissions: ['read_messages'],
      installedAt: Date.now(),
      enabled: true,
    };
    const session = {
      ensureReady: vi.fn(async () => {}),
      listBots: vi.fn(() => [installedBot]),
      updateBotPermissions: vi.fn(async () => ({ ...installedBot, grantedPermissions: ['read_messages', 'send_messages'] })),
    };
    const onOpenBotChat = vi.fn();

    render(
      <SettingsModal
        isOpen
        onClose={vi.fn()}
        getBotSession={() => session as never}
        openBotsOnOpen
        onOpenBotChat={onOpenBotChat}
      />,
    );

    await waitFor(() => expect(screen.getByTestId('installed-bot-movie_catalog')).toBeTruthy());
    const installedRow = screen.getByTestId('installed-bot-movie_catalog');
    const rowActions = screen.getByTestId('bot-row-actions-movie_catalog');
    expect(installedRow.className).toContain('flex-col');
    expect(installedRow.className).toContain('sm:flex-row');
    expect(rowActions.className).toContain('flex-wrap');
    expect(rowActions.className).toContain('min-w-0');
    const reviewPermissions = screen.getByTestId('bot-permissions-required-movie_catalog');
    const openBotChat = screen.getByTestId('open-bot-chat-movie_catalog');
    for (const action of [reviewPermissions, openBotChat]) {
      expect(action.className).toContain('min-h-11');
      expect(action.className).toContain('whitespace-normal');
      expect(action.className).toContain('break-words');
    }
    expect(openBotChat).toBeTruthy();
    expect(reviewPermissions).toHaveTextContent('bot.reviewPermissions');

    fireEvent.click(screen.getByTestId('bot-permissions-required-movie_catalog'));
    expect(screen.getByRole('switch', { name: 'bot.readMessages' })).toHaveAttribute('aria-checked', 'true');
    for (const permission of ['bot.sendMessages', 'bot.inlineKeyboard', 'bot.media']) {
      expect(screen.getByRole('switch', { name: permission })).toHaveAttribute('aria-checked', 'false');
    }

    const saveButton = screen.getByTestId('bot-install-confirm');
    expect(saveButton).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: 'bot.sendMessages' }));
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() => expect(session.updateBotPermissions).toHaveBeenCalledWith(
      'movie_catalog',
      ['read_messages', 'send_messages'],
    ));
  });

  it('hides the Bots section when no bot session is supplied', () => {
    const { unmount } = renderSettings();
    expect(screen.queryByText('bot.title')).toBeNull();
    unmount();

    render(
      <SettingsModal isOpen onClose={vi.fn()} getBotSession={() => ({}) as never} />,
    );
    expect(screen.getAllByText('bot.title').length).toBeGreaterThan(0);
  });

  it('toggles notification preferences and persists them', () => {
    renderSettings();
    const toggle = screen.getByRole('switch', { name: 'settings.notificationSound' });
    expect(toggle.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(toggle);

    expect(screen.getByRole('switch', { name: 'settings.notificationSound' }).getAttribute('aria-checked')).toBe('false');
    const saved = JSON.parse(localStorage.getItem('nova_messenger_settings') || '{}');
    expect(saved.notificationSound).toBe(false);
  });

  it('offers light mode and applies a high-contrast accent palette', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'settings.themeLight' }));

    expect(localStorage.getItem('nova_app_theme')).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(document.documentElement.dataset.preset).toBe('crimson');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');
    expect(document.body.style.backgroundColor).toBe('var(--nova-canvas)');
  });

  it('restores a previously selected light theme', () => {
    localStorage.setItem('nova_app_theme', 'light');
    renderSettings();

    expect(localStorage.getItem('nova_app_theme')).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('applies and persists the selected font size', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /small/i }));

    expect(localStorage.getItem('nova_font_size')).toBe('small');
    expect(document.documentElement.style.fontSize).toBe('14px');
    const saved = JSON.parse(localStorage.getItem('nova_messenger_settings') || '{}');
    expect(saved.fontSize).toBe('small');
  });

  it('persists the adjustable text scale and applies it to the app root', () => {
    renderSettings();
    const slider = screen.getByRole('slider', { name: 'settings.fontSize' });

    expect(slider).toHaveValue('100');
    expect(slider).toHaveAttribute('min', '85');
    expect(slider).toHaveAttribute('max', '150');
    expect(slider).toHaveAttribute('step', '5');
    fireEvent.change(slider, { target: { value: '125' } });

    expect(localStorage.getItem('nova_font_scale')).toBe('125');
    expect(document.documentElement.style.fontSize).toBe('20px');
    expect(document.documentElement.style.getPropertyValue('--nova-font-scale')).toBe('1.25');
    expect(screen.getByTestId('settings-font-scale-value')).toHaveTextContent('125%');
  });

  it('keeps appearance controls within the settings scroll width', () => {
    renderSettings();

    const scrollContent = screen.getByTestId('settings-scroll-content');
    expect(scrollContent.className).toContain('min-w-0');
    expect(scrollContent.className).toContain('overflow-x-hidden');

    const themeOptions = screen.getByTestId('settings-theme-options');
    const themeButtons = themeOptions.querySelectorAll('button');
    expect(themeButtons).toHaveLength(3);
    themeButtons.forEach((button) => expect(button.className).toContain('min-w-0'));
  });

  it('wraps chat color option labels inside each color button on narrow layouts', () => {
    renderSettings();

    const optionsGrid = screen.getByTestId('settings-chat-color-options');
    expect(optionsGrid.className).toContain('grid-cols-2');
    expect(optionsGrid.className).toContain('sm:grid-cols-4');

    const options = screen.getAllByTestId('settings-chat-color-option');
    expect(options).toHaveLength(4);
    expect(options[2]).toHaveAttribute('aria-label', 'settings.chatColorAmethyst');
    options.forEach((option) => {
      const label = option.querySelector('[data-testid="settings-chat-color-option-label"]');
      expect(label).not.toBeNull();
      expect(label?.className).toContain('w-full');
      expect(label?.className).toContain('whitespace-normal');
      expect(label?.className).toContain('break-words');
    });
  });

  it('restores the saved adjustable text scale when Settings opens', () => {
    localStorage.setItem('nova_font_scale', '140');
    renderSettings();

    expect(screen.getByRole('slider', { name: 'settings.fontSize' })).toHaveValue('140');
    expect(screen.getByTestId('settings-font-scale-value')).toHaveTextContent('140%');
    expect(document.documentElement.style.fontSize).toBe('22.4px');
  });

  it('opens the analytics dashboard from settings and closes the modal', () => {
    const onOpenAnalytics = vi.fn();
    const { onClose } = renderSettings(vi.fn(), onOpenAnalytics);

    fireEvent.click(screen.getByTestId('open-analytics'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenAnalytics).toHaveBeenCalledTimes(1);
  });

  it('keeps the dialog open after changing language', () => {
    const { onClose } = renderSettings();
    fireEvent.click(screen.getByTitle(/settings\.language/));
    fireEvent.click(screen.getByRole('button', { name: /Русский/ }));

    expect(languageMock.changeLanguage).toHaveBeenCalledWith('ru');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps locked premium themes unavailable without opening checkout', () => {
    renderSettings();
    const sapphire = screen.getByRole('button', { name: 'settings.chatColorSapphire' });

    expect(sapphire.hasAttribute('disabled')).toBe(true);
    expect(sapphire.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(sapphire);

    expect(premiumMock.checkout).not.toHaveBeenCalled();
    expect(localStorage.getItem('nova_chat_theme')).toBeNull();
  });

  it('applies premium themes when the feature is unlocked', () => {
    premiumMock.premium = true;
    premiumMock.canUseThemes = true;
    renderSettings();

    fireEvent.click(screen.getByRole('button', { name: 'settings.chatColorEmerald' }));

    expect(premiumMock.checkout).not.toHaveBeenCalled();
    expect(localStorage.getItem('nova_chat_theme')).toBe('emerald');
    expect(document.documentElement.dataset.preset).toBe('emerald');
    expect(document.documentElement.style.getPropertyValue('--nova-accent-color')).toBe('');
  });

  it('always allows selecting the default theme', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'settings.chatColorDefault' }));
    expect(localStorage.getItem('nova_chat_theme')).toBe('default');
  });

  it('keeps gift/license code activation available without exposing purchase controls', async () => {
    const giftCode = `NOVA-GIFT-${'A'.repeat(32)}`;
    premiumActivationMock.activate.mockResolvedValue({ ok: true, expiresAt: Date.now() + 60_000 });
    renderSettings();

    expect(screen.getByTestId('premium-license-activation')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /settings.premiumUpgrade/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'premium.cryptoTitle' })).toBeNull();
    expect(screen.queryByText('premium.amount')).toBeNull();

    fireEvent.change(screen.getByLabelText('premium.licensePrompt'), { target: { value: giftCode } });
    fireEvent.click(screen.getByRole('button', { name: 'premium.activate' }));

    await waitFor(() => expect(premiumActivationMock.activate).toHaveBeenCalledWith(giftCode));
    expect(screen.getByTestId('premium-license-status').textContent).toBe('premium.active');
    expect(premiumMock.checkout).not.toHaveBeenCalled();
  });

  it('hides subscription and crypto checkout controls while payments are paused', () => {
    renderSettings();

    expect(screen.queryByRole('button', { name: /settings.premiumUpgrade/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'premium.cryptoTitle' })).toBeNull();
    expect(premiumMock.checkout).not.toHaveBeenCalled();
  });

  it('hides the Premium ads-off notice without a subscription', () => {
    renderSettings();
    expect(screen.queryByTestId('ads-premium-off')).toBeNull();
  });

  it('shows the Premium ads-off notice in the ads section', () => {
    premiumMock.premium = true;
    renderSettings();
    expect(screen.getByTestId('ads-premium-off')).toBeTruthy();
    expect(screen.getByText('settings.adsPremiumOff')).toBeTruthy();
  });

  it('clears cached chats and shows feedback', () => {
    localStorage.setItem('nova_messenger_chat_cache', 'cached');
    renderSettings();

    fireEvent.click(screen.getByRole('button', { name: 'settings.clearCache' }));

    expect(localStorage.getItem('nova_messenger_chat_cache')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('settings.cacheCleared');
  });

  it('exports user data and shows feedback', async () => {
    renderSettings();

    fireEvent.click(screen.getByRole('button', { name: 'settings.exportMyData' }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('settings.exportDone');
    });
  });

  it('deletes all data without a PIN after confirmation', async () => {
    localStorage.setItem(PIN_HASH_KEY, 'hash');
    localStorage.setItem(PIN_ENABLED_KEY, 'true');
    const { onClose } = renderSettings();

    fireEvent.click(screen.getByRole('button', { name: /settings.clearAllData/ }));
    expect(screen.getByText('settings.confirmClearNoPin')).toBeTruthy();
    expect(document.querySelector('input[placeholder="0000"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'common.delete' }));

    await waitFor(() => expect(securityMock.clearLocalEncryptedData).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(PIN_HASH_KEY)).toBeNull();
    expect(localStorage.getItem(PIN_ENABLED_KEY)).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('requires a valid PIN before deleting data when a passcode is enabled', async () => {
    securityMock.pinEnabled = true;
    securityMock.verifyPin.mockResolvedValue(false);
    renderSettings();

    fireEvent.click(screen.getByRole('button', { name: /settings.clearAllData/ }));
    const inputs = screen.getAllByPlaceholderText('0000');
    const confirmPinInput = inputs[inputs.length - 1];
    fireEvent.change(confirmPinInput, { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'common.delete' }));

    await waitFor(() => expect(screen.getAllByText('settings.incorrectPasscode').length).toBeGreaterThan(0));
    expect(securityMock.clearLocalEncryptedData).not.toHaveBeenCalled();

    securityMock.verifyPin.mockResolvedValue(true);
    fireEvent.change(confirmPinInput, { target: { value: '4321' } });
    fireEvent.click(screen.getByRole('button', { name: 'common.delete' }));

    await waitFor(() => expect(securityMock.clearLocalEncryptedData).toHaveBeenCalledTimes(1));
  });

  it('requires the current passcode before removing it', async () => {
    securityMock.pinEnabled = true;
    securityMock.verifyPin.mockResolvedValue(false);
    renderSettings();

    fireEvent.click(screen.getByRole('switch', { name: 'settings.passcodeLock' }));
    expect(screen.getByText('settings.passcodeConfirmRemove')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('0000'), { target: { value: '1111' } });
    fireEvent.click(screen.getByRole('button', { name: 'settings.removePasscode' }));

    await waitFor(() => expect(screen.getByText('settings.incorrectPasscode')).toBeTruthy());
    expect(securityMock.removePin).not.toHaveBeenCalled();

    securityMock.verifyPin.mockResolvedValue(true);
    fireEvent.change(screen.getByPlaceholderText('0000'), { target: { value: '2222' } });
    fireEvent.click(screen.getByRole('button', { name: 'settings.removePasscode' }));

    await waitFor(() => expect(securityMock.removePin).toHaveBeenCalledTimes(1));
  });

  it('opens the Terms and Privacy documents instead of a placeholder', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'settings.termsOfService' }));
    expect(screen.getByTestId('legal-modal-terms')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'common.close' }).at(-1)!);
    expect(screen.queryByTestId('legal-modal-terms')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'settings.privacyPolicy' }));
    expect(screen.getByTestId('legal-modal-privacy')).toBeTruthy();
  });

  it('opens the moderation centre from settings', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'settings.moderation' }));

    expect(screen.getByTestId('sanction-screen')).toBeTruthy();
    expect(screen.getByText('moderation.clearTitle')).toBeTruthy();
  });

  it('closes on Escape', () => {
    const { onClose } = renderSettings();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('requires an 8 character passphrase before exporting a backup', async () => {
    securityMock.identity = { mnemonic: Array.from({ length: 24 }, (_, i) => `word${i + 1}`).join(' ') };
    const createObjectURL = vi.fn(() => 'blob:nova');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /settings.exportBackup/ }));

    const exportButton = screen.getByRole('button', { name: 'Export' });
    expect(exportButton.hasAttribute('disabled')).toBe(true);

    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'short' } });
    expect(exportButton.hasAttribute('disabled')).toBe(true);

    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'long-enough-pass' } });
    expect(exportButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(exportButton);

    await waitFor(() =>
      expect(securityMock.exportEncryptedBackup).toHaveBeenCalledWith(
        'long-enough-pass',
        expect.any(Array),
      ),
    );
    clickSpy.mockRestore();
  });

  it('persists the metadata minimization opt-in and reports cover traffic state', async () => {
    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: async () => ({ level: 0.1, charging: false }),
    });

    renderSettings();
    expect(screen.queryByText(/settings.metadataMinimizationHint/)).toBeNull();

    fireEvent.click(screen.getByText('settings.metadataMinimization'));

    await waitFor(() => expect(screen.getByText(/Cover traffic paused/)).toBeTruthy());
    const saved = JSON.parse(localStorage.getItem('nova_privacy_mode') ?? '{}');
    expect(saved.metadataMinimization).toBe(true);
    expect(saved.presenceSharing).toBe(false);
    expect(saved.presenceHashing).toBe(true);
    expect(saved.presenceTtl).toBe('normal');
    expect(saved.webrtcRelayOnly).toBe(false);
    expect(saved.torEnabled).toBe(false);
    expect(saved.torSocksPort).toBe(9050);
    expect(saved.analyticsConsent).toBe(false);
    expect(saved.crashReports).toBe(false);
    // relayEndpoints and turnServers now include build-time defaults from VITE_* env vars
    expect(Array.isArray(saved.relayEndpoints)).toBe(true);
    expect(Array.isArray(saved.turnServers)).toBe(true);
    delete (navigator as Navigator & { getBattery?: unknown }).getBattery;
  });

  it('keeps cover traffic on when charging on a low battery', async () => {
    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: async () => ({ level: 0.1, charging: true }),
    });
    localStorage.setItem('nova_privacy_mode', JSON.stringify({ metadataMinimization: true }));

    renderSettings();
    await waitFor(() => expect(screen.getByText(/Cover traffic active/)).toBeTruthy());
    delete (navigator as Navigator & { getBattery?: unknown }).getBattery;
  });

  it('uploads the encrypted backup to a cloud endpoint instead of saving locally', async () => {
    securityMock.identity = { mnemonic: 'alpha beta gamma delta' };
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /settings.exportBackup/ }));
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'long-enough-pass' } });

    const downloadButton = screen.getByRole('button', { name: 'Export' });
    fireEvent.change(screen.getByPlaceholderText(/webdav/i), {
      target: { value: 'https://dav.example/nova.nova-backup' },
    });
    fireEvent.change(screen.getByPlaceholderText(/bearer token/i), { target: { value: 'secret-token' } });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Upload' })).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));

    await waitFor(() => expect(cloudMock.uploadEncryptedBackup).toHaveBeenCalledTimes(1));
    expect(cloudMock.uploadEncryptedBackup).toHaveBeenCalledWith(
      { url: 'https://dav.example/nova.nova-backup', headers: { Authorization: 'Bearer secret-token' } },
      expect.anything(),
    );
    expect(clickSpy).not.toHaveBeenCalled();
    clickSpy.mockRestore();
    void downloadButton;
  });

  it('rejects a cloud endpoint without an http scheme', async () => {
    securityMock.identity = { mnemonic: 'alpha beta gamma delta' };
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /settings.exportBackup/ }));
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'long-enough-pass' } });
    fireEvent.change(screen.getByPlaceholderText(/webdav/i), { target: { value: 'dav.example/nova' } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));

    await waitFor(() =>
      expect(screen.getByText(/must start with http/i)).toBeTruthy(),
    );
    expect(cloudMock.uploadEncryptedBackup).not.toHaveBeenCalled();
  });

  it('restores a backup downloaded from the cloud', async () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /settings.importBackup/ }));
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'restore-pass' } });
    fireEvent.change(screen.getByPlaceholderText(/webdav/i), {
      target: { value: 'https://dav.example/nova.nova-backup' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Download from cloud/i }));
    await waitFor(() => expect(cloudMock.downloadEncryptedBackup).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/Cloud blob ready/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    await waitFor(() =>
      expect(securityMock.importEncryptedBackup).toHaveBeenCalledWith('NOVA_BACKUP cloud-backup', 'restore-pass'),
    );
  });

  it('never restores a backup with an implicit default passphrase', () => {
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /settings.importBackup/ }));
    const file = new File(['backup'], 'account.nova-backup');
    fireEvent.change(document.getElementById('backup-file-input')!, {
      target: { files: [file] },
    });

    expect(screen.getByRole('button', { name: 'Import' }).hasAttribute('disabled')).toBe(true);
    expect(securityMock.importEncryptedBackup).not.toHaveBeenCalled();
  });

  it('copies the recovery phrase and shows confirmation', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    securityMock.identity = { mnemonic: 'alpha beta gamma delta' };
    renderSettings();

    fireEvent.click(screen.getByRole('button', { name: /settings.showSeedPhrase/ }));
    expect(screen.getByText(/alpha/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /common.copy/ }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('alpha beta gamma delta'));
    expect(screen.getByRole('button', { name: /common.copied/ })).toBeTruthy();
  });

  it('shows local ad preferences and resets them', () => {
    localStorage.setItem('nova_ads_dismissed_v1', JSON.stringify(['campaign-1']));
    localStorage.setItem('nova_ads_blocked_advertisers_v1', JSON.stringify(['advertiser-1']));
    renderSettings();

    expect(screen.getByTestId('ad-preferences')).toBeTruthy();
    expect(screen.getByTestId('ad-prefs-hidden').textContent).toBe('1');
    expect(screen.getByTestId('ad-prefs-blocked').textContent).toBe('1');

    fireEvent.click(screen.getByRole('button', { name: 'settings.adsReset' }));

    expect(screen.getByTestId('ad-prefs-hidden').textContent).toBe('0');
    expect(screen.getByTestId('ad-prefs-blocked').textContent).toBe('0');
    expect(localStorage.getItem('nova_ads_dismissed_v1')).toBeNull();
    expect(localStorage.getItem('nova_ads_blocked_advertisers_v1')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('settings.adsResetDone');
  });

  it('restores one hidden ad and unblocks one advertiser', () => {
    localStorage.setItem(
      'nova_ads_dismissed_v1',
      JSON.stringify(['cmp_demo_auralis_001', 'cmp_demo_second_002']),
    );
    localStorage.setItem(
      'nova_ads_blocked_advertisers_v1',
      JSON.stringify(['adv_demo_auralis', 'adv_demo_second']),
    );
    renderSettings();

    fireEvent.click(screen.getAllByRole('button', { name: 'settings.adsRestore' })[0]);
    expect(JSON.parse(localStorage.getItem('nova_ads_dismissed_v1') ?? '[]')).toEqual([
      'cmp_demo_second_002',
    ]);
    expect(screen.getByTestId('ad-prefs-hidden').textContent).toBe('1');

    fireEvent.click(screen.getAllByRole('button', { name: 'settings.adsUnblock' })[0]);
    expect(JSON.parse(localStorage.getItem('nova_ads_blocked_advertisers_v1') ?? '[]')).toEqual([
      'adv_demo_second',
    ]);
    expect(screen.getByTestId('ad-prefs-blocked').textContent).toBe('1');
    expect(screen.getByRole('status').textContent).toBe('settings.adsPreferenceUpdated');
  });

  it('reports an empty join request outbox', () => {
    renderSettings();

    expect(screen.getByTestId('join-outbox').textContent).toContain('settings.joinOutboxEmpty');
    expect(screen.queryByRole('button', { name: 'settings.joinOutboxRetry' })).toBeNull();
  });

  it('surfaces undelivered join requests with a manual retry', () => {
    localStorage.setItem(
      'nova_group_join_outbox',
      JSON.stringify([
        {
          id: 'job-1',
          groupId: 'thailand',
          kind: 'request',
          fingerprint: 'nova_pk_peer',
          createdAt: 1,
          attempts: 2,
          nextAttemptAt: Date.now() + 60_000,
        },
      ]),
    );

    renderSettings();

    expect(screen.getByTestId('join-outbox').textContent).toContain('settings.joinOutboxPending');
    // No session relay is running in isolation: the job stays queued after retry.
    fireEvent.click(screen.getByRole('button', { name: 'settings.joinOutboxRetry' }));
    expect(screen.getByTestId('join-outbox').textContent).toContain('settings.joinOutboxPending');
  });

  it('opens the Privacy Center from the privacy section', () => {
    renderSettings();

    fireEvent.click(screen.getByTestId('open-privacy-center'));

    expect(screen.getByText('privacy.title')).toBeTruthy();
    expect(screen.getByRole('tablist')).toBeTruthy();
  });
});
