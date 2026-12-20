/// <reference types="vitest/globals" />

import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { OnboardingWizard } from './OnboardingWizard';
import { OnboardingWizard as OnboardingWizardV2 } from './OnboardingWizardV2';
import { isOnboardingComplete } from '../lib/onboarding';

const mocks = vi.hoisted(() => ({
  updateAccount: vi.fn(),
  addAccount: vi.fn((acc: any) => ({ ...acc, id: `test_${Date.now()}`, isPrimary: false, addedAt: Date.now(), lastUsedAt: Date.now() })),
  switchAccount: vi.fn((id: string) => ({ id, displayName: 'Test', nickname: '@test', isPrimary: false, addedAt: Date.now(), lastUsedAt: Date.now() })),
}));
const securityMocks = vi.hoisted(() => ({
  isInitialized: true,
  secureStorage: true,
  dbAvailable: true,
  identity: { mnemonic: 'a b c d e f g h i j k l m n o p q r s t u v w x' } as { mnemonic: string } | null,
  restoreIdentityFromMnemonic: vi.fn(async () => undefined),
  setPin: vi.fn(async () => undefined),
  setPinLength: vi.fn(),
  exportEncryptedBackup: vi.fn(async () => new Blob(['backup'])),
  importEncryptedBackup: vi.fn(async () => ({})),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [
      { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
      { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
    ],
  }),
}));

vi.mock('../hooks/useSecurity', () => ({
  useSecurity: () => securityMocks,
}));

vi.mock('../hooks/useAccount', () => ({
  useAccount: () => ({
    account: { displayName: 'Mess&Anger' },
    updateAccount: mocks.updateAccount,
    addAccount: mocks.addAccount,
    switchAccount: mocks.switchAccount,
  }),
}));

const answerPhraseCheck = () => {
  for (let round = 0; round < 3; round += 1) {
    const panel = screen.getByTestId('onboarding-phrase-check');
    expect(panel.getAttribute('data-round')).toBe(String(round));
    const options = screen.getAllByTestId('phrase-check-option');
    for (const option of options) {
      fireEvent.click(option);
      const after = screen.queryByTestId('onboarding-phrase-check');
      if (!after || after.getAttribute('data-round') !== String(round)) break;
    }
  }
};

const createIdentity = () => {
  fireEvent.click(screen.getByText('onboarding.createOption'));
  fireEvent.change(screen.getByLabelText('onboarding.nameLabel'), {
    // The wizard requires at least five characters.
    target: { value: 'Mirai' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'onboarding.continue' }));
  fireEvent.click(screen.getByRole('button', { name: 'onboarding.savedPhrase' }));
  answerPhraseCheck();
};

const advanceToFinish = () => {
  createIdentity();
  fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));
  fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));
};

const advanceToBackup = () => {
  createIdentity();
  fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));
};

describe('OnboardingWizard', () => {
  it('keeps the active V2 root paint owned by the scoped live-theme CSS', () => {
    render(<OnboardingWizardV2 onDone={() => {}} />);
    const wizard = screen.getByTestId('onboarding-wizard');
    expect(wizard).toHaveClass('nova-onboarding-wizard');
    expect(wizard).not.toHaveAttribute('data-theme-preserve', 'dark');
    expect(wizard.className).not.toContain('bg-[var(--bg-app)]');
    expect(wizard.className).not.toContain('bg-[var(--nova-canvas)]');
  });

  it('repaints the active V2 root when the document theme changes', async () => {
    const html = document.documentElement;
    const previousTheme = html.getAttribute('data-theme');
    const previousCanvas = html.style.getPropertyValue('--nova-canvas');
    const previousText = html.style.getPropertyValue('--nova-text-primary');

    html.style.setProperty('--nova-canvas', '#0c0a09');
    html.style.setProperty('--nova-text-primary', '#f5f5f4');
    html.setAttribute('data-theme', 'dark');
    const { unmount } = render(<OnboardingWizardV2 onDone={() => {}} />);
    const wizard = screen.getByTestId('onboarding-wizard');
    const heading = wizard.querySelector('h1');

    try {
      expect(wizard.style.getPropertyPriority('background-color')).toBe('important');
      expect(wizard.style.getPropertyValue('background-color')).toBe('rgb(12, 10, 9)');
      expect(wizard.style.getPropertyPriority('transition')).toBe('important');

      html.style.setProperty('--nova-canvas', '#fafaf9');
      html.style.setProperty('--nova-text-primary', '#1c1917');
      html.setAttribute('data-theme', 'light');

      await waitFor(() => {
        expect(wizard.style.getPropertyValue('background-color')).toBe('rgb(250, 250, 249)');
        expect(wizard.style.getPropertyValue('color')).toBe('rgb(28, 25, 23)');
        expect(heading?.style.getPropertyValue('color')).toBe('rgb(28, 25, 23)');
      });
    } finally {
      unmount();
      if (previousTheme === null) html.removeAttribute('data-theme');
      else html.setAttribute('data-theme', previousTheme);
      if (previousCanvas) html.style.setProperty('--nova-canvas', previousCanvas);
      else html.style.removeProperty('--nova-canvas');
      if (previousText) html.style.setProperty('--nova-text-primary', previousText);
      else html.style.removeProperty('--nova-text-primary');
    }
  });


  it('runs the active V2 create flow through language, PIN and backup before finishing', async () => {
    const onDone = vi.fn();
    render(<OnboardingWizardV2 onDone={onDone} />);

    fireEvent.click(screen.getByTestId('onboarding-create'));
    expect(screen.getByTestId('onboarding-language')).toBeTruthy();

    fireEvent.click(screen.getByTestId('onboarding-language-continue'));
    expect(screen.getByTestId('onboarding-name-step')).toBeTruthy();
    fireEvent.change(screen.getByTestId('onboarding-name'), {
      target: { value: 'Mirai V2' },
    });
    fireEvent.click(screen.getByTestId('onboarding-name-continue'));

    expect(screen.getByTestId('onboarding-avatar')).toBeTruthy();
    fireEvent.click(screen.getByTestId('onboarding-avatar-skip'));
    expect(screen.getByTestId('onboarding-identity')).toBeTruthy();
    expect(screen.getAllByTestId('onboarding-identity-word')).toHaveLength(24);

    fireEvent.click(screen.getByTestId('onboarding-identity-continue'));
    expect(screen.getByTestId('onboarding-security')).toBeTruthy();
    fireEvent.change(screen.getByTestId('onboarding-pin'), {
      target: { value: '2468' },
    });
    fireEvent.change(screen.getByTestId('onboarding-pin-confirm'), {
      target: { value: '2468' },
    });
    fireEvent.click(screen.getByTestId('onboarding-security-continue'));

    expect(screen.getByTestId('onboarding-qr-share')).toBeTruthy();
    fireEvent.click(screen.getByTestId('onboarding-qr-share-continue'));
    expect(screen.getByTestId('onboarding-add-contact')).toBeTruthy();
    fireEvent.click(screen.getByTestId('onboarding-add-contact-skip'));

    expect(screen.getByTestId('onboarding-done')).toBeTruthy();
    fireEvent.click(screen.getByTestId('onboarding-backup-open'));
    expect(screen.getByTestId('onboarding-backup')).toBeTruthy();
    fireEvent.click(screen.getByTestId('onboarding-backup-skip'));

    fireEvent.click(screen.getByTestId('onboarding-start-messaging'));
    await waitFor(() => expect(securityMocks.setPin).toHaveBeenCalledWith('2468'));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  beforeEach(() => {
    localStorage.clear();
    securityMocks.secureStorage = true;
    securityMocks.dbAvailable = true;
    securityMocks.identity = { mnemonic: 'a b c d e f g h i j k l m n o p q r s t u v w x' };
    mocks.updateAccount.mockReset();
    securityMocks.restoreIdentityFromMnemonic.mockReset().mockResolvedValue(undefined);
    securityMocks.setPin.mockReset().mockResolvedValue(undefined);
    securityMocks.setPinLength.mockReset();
    securityMocks.exportEncryptedBackup.mockReset().mockResolvedValue(new Blob(['backup']));
    securityMocks.importEncryptedBackup.mockReset().mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('starts with a welcome screen and opens the language picker on demand', () => {
    render(<OnboardingWizard onDone={() => {}} />);
    expect(screen.getByTestId('onboarding-welcome')).toBeTruthy();
    const wizard = screen.getByTestId('onboarding-wizard');
    expect(wizard).not.toHaveAttribute('data-theme-preserve', 'dark');
    expect(wizard).toHaveClass('nova-onboarding-wizard');
    // Root paint is owned by the scoped theme CSS, not competing Tailwind utilities.
    expect(wizard.className).not.toContain('bg-[var(--nova-canvas)]');
    expect(wizard.className).not.toContain('text-[var(--nova-text-primary)]');
    const brandIcons = screen.getAllByLabelText('Mess&Anger icon');
    expect(brandIcons).toHaveLength(2);
    for (const icon of brandIcons) {
      expect(icon.querySelector('path')).toHaveAttribute('fill', '#FFFFFF');
      expect(icon.querySelector('rect')).toHaveAttribute('fill', '#881337');
    }
    expect(screen.getByTestId('onboarding-create')).toBeTruthy();
    expect(screen.getByText('onboarding.createOption')).toBeTruthy();
    expect(screen.getByText('onboarding.restoreOption')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /English/ }));
    expect(screen.getByTestId('onboarding-language')).toBeTruthy();
    expect(screen.getByText('Русский')).toBeTruthy();
  });

  it('keeps the welcome actions reachable when Dynamic Type expands the onboarding content', () => {
    render(<OnboardingWizard onDone={() => {}} />);

    const wizard = screen.getByTestId('onboarding-wizard');
    const header = screen.getByTestId('onboarding-header');
    const content = screen.getByTestId('onboarding-content');
    const brandLockup = screen.getByTestId('onboarding-brand-lockup');
    const languageButton = screen.getByTestId('onboarding-language-button');
    const brandMark = screen.getByTestId('onboarding-brand-mark');
    const brandName = brandLockup.querySelector('span:last-child');
    const welcomeTitle = screen.getByTestId('onboarding-welcome').querySelector('h1');

    // Dynamic Type remains active, but the welcome brand and hero copy are capped
    // so the highest accessibility category does not overwhelm the first screen.
    expect(brandName?.getAttribute('style')).toContain('1.35');
    expect(languageButton.getAttribute('style')).toContain('1.35');
    expect(welcomeTitle?.getAttribute('style')).toContain('1.35');
    expect(screen.getByTestId('onboarding-create').getAttribute('style')).toContain('1.5');

    // The outer wizard must remain the scroll container while its content
    // keeps its intrinsic height; otherwise maximum accessibility text is clipped.
    expect(wizard.className).toContain('overflow-y-auto');
    expect(wizard.className).toContain('overscroll-contain');
    expect(header.className).toContain('flex-wrap');
    expect(brandLockup.className).toContain('min-w-0');
    expect(languageButton.className).toContain('min-w-0');
    expect(languageButton.className).toContain('max-w-full');
    expect(content.className).toContain('min-h-max');
    expect(brandMark.className).toContain('h-[80px]');
    expect(brandMark.className).toContain('w-[80px]');
    expect(screen.getByTestId('onboarding-create')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'onboarding.restoreOption' })).toBeTruthy();
  });

  it('blocks account creation and restore when the native secure store is unavailable', () => {
    securityMocks.secureStorage = false;
    render(<OnboardingWizard onDone={() => {}} />);

    expect(screen.getByTestId('onboarding-secure-storage-unavailable')).toBeTruthy();
    expect((screen.getByTestId('onboarding-create') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'onboarding.restoreOption' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByTestId('onboarding-create'));
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.restoreOption' }));

    expect(screen.getByTestId('onboarding-welcome')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-nickname')).toBeNull();
    expect(screen.queryByTestId('onboarding-choice')).toBeNull();
  });

  it('blocks creation and recovery when encrypted history storage is unavailable', () => {
    securityMocks.dbAvailable = false;
    render(<OnboardingWizard onDone={() => {}} />);

    expect(screen.getByTestId('onboarding-encrypted-storage-unavailable')).toBeTruthy();
    expect((screen.getByTestId('onboarding-create') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'onboarding.restoreOption' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('offers recovery but blocks creation when the stored identity cannot be loaded', () => {
    securityMocks.identity = null;
    render(<OnboardingWizard onDone={() => {}} />);

    expect(screen.getByTestId('onboarding-identity-recovery-required')).toBeTruthy();
    expect((screen.getByTestId('onboarding-create') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'onboarding.restoreOption' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'onboarding.restoreOption' }));
    expect(screen.getByTestId('onboarding-choice')).toBeTruthy();
  });

  it('blocks short nicknames inline and never offers a fake payment', () => {
    render(<OnboardingWizard onDone={() => {}} />);
    fireEvent.click(screen.getByText('onboarding.createOption'));

    const input = screen.getByLabelText('onboarding.nameLabel');
    const continueButton = screen.getByRole('button', { name: 'onboarding.continue' });
    fireEvent.change(input, { target: { value: 'Mira' } });

    expect((continueButton as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('onboarding-nickname-too-short')).toBeTruthy();
    expect(screen.getByText('onboarding.shortNicknameTitle')).toBeTruthy();
    expect(screen.getByText('onboarding.shortNicknameDesc')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-short-nickname-payment')).toBeNull();
    expect(screen.queryByText('onboarding.payNow')).toBeNull();
  });

  it('requires a Unicode nickname and saves it without a phone number', async () => {
    const onDone = vi.fn();
    render(<OnboardingWizard onDone={onDone} />);

    fireEvent.click(screen.getByText('onboarding.createOption'));
    expect(screen.getByTestId('onboarding-nickname')).toBeTruthy();

    const continueButton = screen.getByRole('button', { name: 'onboarding.continue' });
    expect((continueButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('onboarding.nameLabel'), {
      target: { value: '@@' },
    });
    expect((continueButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('onboarding.nameLabel'), {
      target: { value: 'Мира 🌙' },
    });
    expect((continueButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(continueButton);

    fireEvent.click(screen.getByRole('button', { name: 'onboarding.savedPhrase' }));
    answerPhraseCheck();
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.startMessaging' }));

    await waitFor(() => {
      expect(mocks.addAccount).toHaveBeenCalledWith(expect.objectContaining({
        displayName: 'Мира 🌙',
        nickname: '@Мира 🌙',
        phone: '',
      }));
      expect(mocks.switchAccount).toHaveBeenCalled();
      expect(onDone).toHaveBeenCalledTimes(1);
    });
  });

  it('does not finish onboarding when profile persistence fails', async () => {
    const onDone = vi.fn();
    mocks.addAccount.mockImplementation(() => {
      throw new Error('storage is unavailable');
    });
    render(<OnboardingWizard onDone={onDone} />);

    advanceToFinish();
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.startMessaging' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('storage is unavailable');
    });
    expect(onDone).not.toHaveBeenCalled();
    expect(isOnboardingComplete()).toBe(false);
  });

  it('creates an encrypted backup only after the passphrase is confirmed', async () => {
    // The download URL is revoked on a delay so the browser can start the save.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const createObjectURL = vi.fn(() => 'blob:backup-test');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<OnboardingWizard onDone={() => {}} />);
    advanceToBackup();

    fireEvent.change(screen.getByLabelText('onboarding.backupPassphrase'), {
      target: { value: 'correct horse' },
    });
    fireEvent.change(screen.getByLabelText('onboarding.backupConfirmPassphrase'), {
      target: { value: 'different phrase' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'settings.exportBackup' }));
    expect(screen.getByRole('alert').textContent).toBe('onboarding.backupPassphraseMismatch');
    expect(securityMocks.exportEncryptedBackup).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('onboarding.backupConfirmPassphrase'), {
      target: { value: 'correct horse' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'settings.exportBackup' }));

    await waitFor(() => {
      expect(securityMocks.exportEncryptedBackup).toHaveBeenCalledWith('correct horse', []);
      expect(screen.getByTestId('onboarding-done')).toBeTruthy();
    });
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:backup-test');
    expect(click).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('onboarding.backupReminder')).toBeNull();
    vi.useRealTimers();
  });

  it('shows a backup reminder when the backup step is skipped', () => {
    render(<OnboardingWizard onDone={() => {}} />);
    advanceToFinish();
    expect(screen.getByTestId('onboarding-done')).toBeTruthy();
    expect(screen.getByText('onboarding.backupReminder')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.backupNow' }));
    expect(screen.getByTestId('onboarding-backup')).toBeTruthy();
  });

  it('restores an identity from its phrase, then asks only for a name and PIN', async () => {
    render(<OnboardingWizard onDone={() => {}} />);
    fireEvent.click(screen.getByText('onboarding.restoreOption'));
    expect(screen.getByTestId('onboarding-choice')).toBeTruthy();
    fireEvent.click(screen.getByText('onboarding.restoreTitle'));

    fireEvent.change(screen.getByLabelText('onboarding.phraseLabel'), {
      target: { value: '  A B C D E F G H I J K L M N O P Q R S T U V W X  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.restoreAction' }));

    await waitFor(() => {
      expect(securityMocks.restoreIdentityFromMnemonic).toHaveBeenCalledWith(
        'a b c d e f g h i j k l m n o p q r s t u v w x',
      );
      expect(screen.getByTestId('onboarding-nickname')).toBeTruthy();
    });

    // Short nicknames are blocked inline, so the
    // restore flow uses a regular one.
    fireEvent.change(screen.getByLabelText('onboarding.nameLabel'), {
      target: { value: 'Mirai' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.continue' }));
    expect(screen.getByTestId('onboarding-security')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));
    expect(screen.getByTestId('onboarding-done')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-backup')).toBeNull();
  });

  it('restores from a selected encrypted backup before finishing account setup', async () => {
    render(<OnboardingWizard onDone={() => {}} />);
    fireEvent.click(screen.getByText('onboarding.restoreOption'));
    fireEvent.click(screen.getByRole('button', { name: /settings.importBackup/ }));

    const backupFile = new File(['encrypted contents'], 'identity.nova-backup', {
      type: 'application/json',
    });
    Object.defineProperty(backupFile, 'text', {
      value: vi.fn().mockResolvedValue('encrypted contents'),
    });
    fireEvent.change(screen.getByLabelText('onboarding.backupFileLabel'), {
      target: { files: [backupFile] },
    });
    fireEvent.change(screen.getByLabelText('onboarding.backupPassphrase'), {
      target: { value: 'correct horse' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'settings.importBackup' }));

    await waitFor(() => {
      expect(securityMocks.importEncryptedBackup).toHaveBeenCalledWith(
        'encrypted contents',
        'correct horse',
      );
      expect(screen.getByTestId('onboarding-nickname')).toBeTruthy();
    });
  });
});
