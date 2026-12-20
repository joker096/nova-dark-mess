import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';
import { useAccount } from '../hooks/useAccount';
import { MIN_NICKNAME_LENGTH, normalizeNickname } from '../lib/account/account';
import {
  createAccountFromOnboarding,
  addAccount,
  loadAllAccounts,
  switchAccount,
} from '../lib/account/multiAccount';
import { completeOnboarding, type OnboardingPath } from '../lib/onboarding';
import { queueGettingStartedGuide } from '../lib/gettingStarted';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { copyTextToClipboard, saveTextFile } from '../lib/ui/download';
import { toDataURL } from 'qrcode';
import { createInviteUrl } from '../lib/deeplinks';
import { triggerHaptic } from '../lib/ui/appearance';
import { LazyMedia } from './LazyMedia';
import { AppIcon } from './AppIcon';
import { OnboardingProgress } from './OnboardingProgress';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Globe,
  KeyRound,
  ShieldCheck,
  Upload,
  UserRound,
  Camera,
  QrCode,
  Share2,
  Mail,
  MessageSquare,
  Search,
  Fingerprint,
  Sparkles,
  Shield,
  UserPlus,
  ChevronRight,
  X,
  Link2,
} from 'lucide-react';

interface OnboardingWizardProps {
  onDone: () => void;
}

type Step = 
  | 'welcome'
  | 'language'
  | 'choice'
  | 'name'
  | 'avatar'
  | 'identity'
  | 'security'
  | 'qrShare'
  | 'addContact'
  | 'backup'
  | 'done';

const PENDING_ONBOARDING_ACCOUNT_KEY = 'nova_onboarding_pending_account_id';

export function OnboardingWizard({ onDone }: OnboardingWizardProps) {
  const { t, language, changeLanguage, languages } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);

  // Android WebView can retain a stale computed paint when a theme token is
  // changed through a CSS custom property. Resolve the current document tokens
  // and paint the full-screen wizard directly, so its root never stays in the
  // previous palette during a live light/dark switch.
  useLayoutEffect(() => {
    const root = dialogRef.current;
    if (!root) return;

    const applyThemePaint = () => {
      const themeStyles = getComputedStyle(document.documentElement);
      const canvas = themeStyles.getPropertyValue('--nova-canvas').trim();
      const primaryText = themeStyles.getPropertyValue('--nova-text-primary').trim();
      if (!canvas || !primaryText) return;

      // The root canvas and headings are structural surfaces, not animated
      // controls. Disabling their transition avoids an obsolete paint being
      // retained by WebView while the document theme has already changed.
      root.style.setProperty('transition', 'none', 'important');
      root.style.setProperty('background-color', canvas, 'important');
      root.style.setProperty('color', primaryText, 'important');
      root.querySelectorAll<HTMLElement>(
        'h1, h2, h3, input:not([type="checkbox"]):not([type="radio"]), textarea, select',
      ).forEach((element) => {
        element.style.setProperty('transition', 'none', 'important');
        if (element.matches('h1, h2, h3')) {
          element.style.setProperty('color', primaryText, 'important');
        }
      });
    };

    let scheduledFrame = 0;
    const scheduleThemePaint = () => {
      if (scheduledFrame) window.cancelAnimationFrame(scheduledFrame);
      scheduledFrame = window.requestAnimationFrame(() => {
        scheduledFrame = 0;
        applyThemePaint();
      });
    };

    applyThemePaint();

    const observer = new MutationObserver(scheduleThemePaint);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (scheduledFrame) window.cancelAnimationFrame(scheduledFrame);
    };
  }, [dialogRef]);

  const {
    identity,
    isInitialized,
    secureStorage,
    dbAvailable,
    restoreIdentityFromMnemonic,
    setPin,
    setPinLength,
    exportEncryptedBackup,
    importEncryptedBackup,
  } = useSecurity();
  const { account, updateAccount, addAccount, switchAccount } = useAccount();

  const [step, setStep] = useState<Step>('welcome');
  const [path, setPath] = useState<OnboardingPath | null>(null);
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarMessage, setAvatarMessage] = useState('');
  const [pin, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState('');
  const [backupCreated, setBackupCreated] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [showContactEdit, setShowContactEdit] = useState(false);
  const [contactDraft, setContactDraft] = useState({ id: '', name: '' });
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const avatarLightboxRef = useFocusTrap<HTMLDivElement>(avatarLightboxOpen && Boolean(avatar), () => setAvatarLightboxOpen(false));

  const normalizedNickname = useMemo(() => {
    try {
      return normalizeNickname(nickname);
    } catch {
      return '';
    }
  }, [nickname]);

  const nicknameTooShort = useMemo(() => {
    const candidate = nickname
      .normalize('NFKC')
      .replace(/\p{Cc}/gu, '')
      .trim()
      .replace(/^@+/u, '')
      .trim()
      .replace(/\s+/gu, ' ');
    const length = Array.from(candidate).length;
    return length > 0 && length < MIN_NICKNAME_LENGTH;
  }, [nickname]);

  const currentLanguage = languages.find((item) => item.code === language);

  const sequence: Step[] = ['name', 'avatar', 'identity', 'security', 'qrShare', 'addContact', 'done'];
  const stepIndex = sequence.indexOf(step) + 1;
  const showProgress = sequence.length > 0 && stepIndex > 0;

  const goBack = () => {
    setError('');
    switch (step) {
      case 'language':
        setStep('welcome');
        break;
      case 'name':
        setStep('welcome');
        break;
      case 'avatar':
        setStep('name');
        break;
      case 'identity':
        setStep('avatar');
        break;
      case 'security':
        setStep('identity');
        break;
      case 'qrShare':
        setStep('identity');
        break;
      case 'addContact':
        setStep('qrShare');
        break;
      case 'backup':
        setStep('done');
        break;
      default:
        break;
    }
  };

  const canStartOnboarding = isInitialized && secureStorage !== false && dbAvailable !== false;
  const canCreateIdentity = canStartOnboarding && Boolean(identity);

  const startCreate = () => {
    if (!canCreateIdentity) return;
    setPath('create');
    setError('');
    setStep('language');
  };

  const finish = async () => {
    if (secureStorage === false) {
      setError(t('settings.secureStorageUnavailableHint'));
      return;
    }
    if (dbAvailable === false) {
      setError(t('settings.encryptedStorageUnavailable'));
      return;
    }
    if (path === 'create' && !identity) {
      setError(t('onboarding.restoreFailed'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (!normalizedNickname) {
        setStep('name');
        return;
      }

      let pendingAccountId: string | null = null;
      try {
        pendingAccountId = localStorage.getItem(PENDING_ONBOARDING_ACCOUNT_KEY);
      } catch {
        pendingAccountId = null;
      }
      const pendingAccount =
        pendingAccountId === null
          ? undefined
          : loadAllAccounts().find((candidate) => candidate.id === pendingAccountId);
      const onboardingAccount =
        pendingAccount ??
        createAccountFromOnboarding(
          normalizedNickname,
          normalizedNickname.slice(1),
          '',
          '',
          'Online',
        );

      if (!pendingAccount) {
        try {
          localStorage.setItem(PENDING_ONBOARDING_ACCOUNT_KEY, onboardingAccount.id);
        } catch {
          // ignore
        }
      }

      addAccount({
        ...onboardingAccount,
        nickname: normalizedNickname,
        displayName: normalizedNickname.slice(1),
        avatar: avatar || undefined,
      });
      switchAccount(onboardingAccount.id);

      if (pin) {
        try {
          await setPin(pin);
          setPinLength(pin.length === 6 ? 6 : 4);
        } catch (e) {
          console.error('onboarding: setPin failed', e);
          setError(t('premium.errorGeneric'));
          return;
        }
      }
      completeOnboarding(path ?? 'create');
      queueGettingStartedGuide();
      try {
        localStorage.removeItem(PENDING_ONBOARDING_ACCOUNT_KEY);
      } catch {
        // ignore
      }
      onDone();
    } catch (e) {
      console.error('onboarding: finish failed', e);
      setError(e instanceof Error ? e.message : t('premium.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const saveOnboardingBackup = async () => {
    if (backupPassphrase.length < 8) {
      setError(t('settings.passphraseTooShort'));
      return;
    }
    if (backupPassphrase !== backupPassphraseConfirm) {
      setError(t('onboarding.backupPassphraseMismatch'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const blob = await exportEncryptedBackup(backupPassphrase, []);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mess-and-anger_backup_${new Date().toISOString().slice(0, 10)}.nova-backup`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setBackupPassphrase('');
      setBackupPassphraseConfirm('');
      setBackupCreated(true);
      setStep('done');
    } catch (e) {
      console.error('onboarding: backup export failed', e);
      setError(e instanceof Error ? e.message : t('premium.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const copyPhrase = async () => {
    if (!identity?.mnemonic) return;
    if (await copyTextToClipboard(identity.mnemonic)) {
      setCopied(true);
      triggerHaptic('light');
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setError(t('premium.errorGeneric'));
    }
  };

  const downloadPhrase = async () => {
    if (!identity?.mnemonic) return;
    const body = [
      'Mess&Anger — recovery phrase',
      '',
      identity.mnemonic,
      '',
      'Anyone with these words can restore this account. Keep this file offline.',
    ].join('\n');
    const copied = await copyTextToClipboard(identity.mnemonic);
    if (copied) {
      setCopied(true);
      triggerHaptic('light');
      window.setTimeout(() => setCopied(false), 2000);
    }
    const outcome = await saveTextFile('mess-and-anger-recovery-phrase.txt', body);
    if (outcome === 'saved' || outcome === 'shared' || outcome === 'downloaded') {
      triggerHaptic('success');
    }
  };

  const generateQrAndInvite = useCallback(async () => {
    if (!identity) return;
    try {
      // Generate QR code with fingerprint
      const qrUrl = await toDataURL(`nova-id:${identity.fingerprint}`, {
        width: 280,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      });
      setQrDataUrl(qrUrl);

      // Generate invite deep link
      const link = createInviteUrl({ fingerprint: identity.fingerprint, handle: normalizedNickname.slice(1) });
      setInviteUrl(link);
    } catch (e) {
      console.error('QR generation failed', e);
    }
  }, [identity, normalizedNickname]);

  useEffect(() => {
    if (step === 'identity' && identity) {
      generateQrAndInvite();
    }
  }, [step, identity, generateQrAndInvite]);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarMessage(t('profile.avatarChooseImage', { defaultValue: 'Choose an image file.' }));
      return;
    }
    setAvatarMessage(t('profile.avatarProcessing', { defaultValue: 'Preparing photo…' }));
    void createThumbnail(file, { maxWidth: 512, maxHeight: 512, quality: 0.85 })
      .then((dataUrl) => {
        setAvatar(dataUrl);
        setAvatarMessage('');
      })
      .catch(() =>
        setAvatarMessage(t('profile.avatarSaveFailed', { defaultValue: 'Could not save the photo.' })),
      );
  };

  const triggerToast = (msg: string) => {
    setError(msg);
    setTimeout(() => setError(''), 3000);
  };

  const copyToClipboard = async (text: string, toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      triggerToast(toastMsg);
      triggerHaptic('light');
    } catch {
      triggerToast(t('premium.errorGeneric'));
    }
  };

  const primaryBtn =
    'nova-action-cta w-full min-h-12 py-3 rounded-2xl bg-[var(--nova-accent-color)] hover:brightness-110 text-[var(--text-on-accent)] text-sm font-semibold whitespace-normal break-words text-center transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex flex-wrap items-center justify-center gap-2 cursor-pointer';
  const ghostBtn =
    'w-full min-h-11 py-3 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border)] text-[var(--text-primary)] text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-2';
  const inputCls =
    'w-full min-h-11 bg-[var(--bg-surface)] border border-[var(--border)] focus:border-[var(--nova-accent-color)]/60 rounded-2xl px-4 py-3 text-base text-[var(--text-primary)] placeholder-[var(--text-tertiary)] outline-none transition';
  const optionCard =
    'w-full text-left p-4 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border)] transition cursor-pointer flex gap-3 items-start';

  const words = useMemo(
    () => (identity?.mnemonic ? identity.mnemonic.split(' ') : []),
    [identity],
  );

  return (
    <>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('app.name')}
        className="nova-onboarding-wizard fixed inset-0 z-[100] flex flex-col overflow-y-auto overscroll-contain no-scrollbar safe-area-screen"
        data-testid="onboarding-wizard"
      >
        <div className="w-full max-w-md min-w-0 mx-auto flex-1 flex flex-col px-[20px] pt-[24px] pb-[32px]">
          {/* Progress */}
          <div
            data-testid="onboarding-header"
            className="flex flex-wrap items-center justify-between gap-2 mb-[24px] min-h-[32px]"
          >
          {step !== 'welcome' && step !== 'language' && (
            <button
              type="button"
              onClick={goBack}
              className="h-11 w-11 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-secondary)] transition cursor-pointer"
              aria-label={t('onboarding.back')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          {showProgress ? (
            <>
              <OnboardingProgress
                steps={sequence}
                currentStep={stepIndex}
                label={t('onboarding.stepOf', { current: stepIndex, total: sequence.length })}
              />
            </>
          ) : (
            <div data-testid="onboarding-brand-lockup" className="min-w-0 flex-[1_1_140px] flex items-center gap-2.5">
              <span aria-hidden="true" className="shrink-0"><AppIcon size={22} variant="light" surface="brand" /></span>
              <span className="min-w-0 max-w-[180px] whitespace-normal break-words font-bold tracking-normal text-[var(--text-primary)]" style={{ fontSize: "clamp(12px, calc(12px * min(var(--nova-effective-font-scale, 1), 1.35)), 16px)", lineHeight: 1.25 }}>Mess&amp;Anger</span>
            </div>
          )}
          {step === 'welcome' && (
            <button
              type="button"
              data-testid="onboarding-language-button"
              onClick={() => setStep('language')}
              className="min-w-0 max-w-full flex-[0_1_auto] flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-[12px] py-[8px] font-medium text-[var(--text-secondary)] whitespace-normal break-words transition hover:bg-[var(--bg-hover)]" style={{ fontSize: "clamp(12px, calc(12px * min(var(--nova-effective-font-scale, 1), 1.35)), 16px)", lineHeight: 1.25 }}
            >
              <Globe className="w-[14px] h-[14px] shrink-0" />
              {currentLanguage?.nativeName ?? language.toUpperCase()}
            </button>
          )}
        </div>

        <div
          data-testid="onboarding-content"
          className="flex-1 min-h-max flex flex-col justify-center gap-[16px]"
        >
          {step === 'welcome' && (
            <div className="text-center space-y-[20px]" data-testid="onboarding-welcome">
              <div
                data-testid="onboarding-brand-mark"
                aria-hidden="true"
                className="mx-auto flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-[28px] border border-[var(--nova-accent-color)]/25 bg-[var(--nova-accent-color)]/[0.08]"
              >
                <AppIcon size={62} variant="light" surface="brand" />
              </div>
              <div className="space-y-2">
                <h1 className="font-bold tracking-tight break-words" style={{ color: 'var(--text-primary)', fontSize: "clamp(22px, calc(6vw * min(var(--nova-effective-font-scale, 1), 1.35)), 28px)", lineHeight: 1.15 }}>{t('onboarding.welcomeTitle')}</h1>
                <p className="leading-relaxed text-[var(--text-secondary)] break-words" style={{ fontSize: "clamp(13px, calc(13px * min(var(--nova-effective-font-scale, 1), 1.5)), 19.5px)", lineHeight: 1.5 }}>{t('onboarding.welcomeBody')}</p>
              </div>
              <div className="space-y-[8px]">
                <button type="button" data-testid="onboarding-create" disabled={!canCreateIdentity} className={`${primaryBtn} disabled:opacity-50 disabled:cursor-wait`} style={{ fontSize: "clamp(14px, calc(14px * min(var(--nova-effective-font-scale, 1), 1.5)), 21px)", lineHeight: 1.35 }} onClick={startCreate}>
                  <Sparkles className="w-4 h-4" />
                  {t('onboarding.createOption')}
                </button>
                <button
                  type="button"
                  data-testid="onboarding-welcome-restore"
                  disabled={!canStartOnboarding}
                  className="w-full min-h-12 py-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-semibold whitespace-normal break-words text-center transition cursor-pointer flex flex-wrap items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-wait"
                  style={{ fontSize: "clamp(14px, calc(14px * min(var(--nova-effective-font-scale, 1), 1.5)), 21px)", lineHeight: 1.35 }}
                  onClick={() => {
                    setPath('restore');
                    setError('');
                    setStep('choice');
                  }}
                >
                  <KeyRound className="w-4 h-4" />
                  {t('onboarding.restoreOption')}
                </button>
              </div>
              {!isInitialized && (
                <p role="status" aria-live="polite" className="text-xs text-[var(--text-tertiary)]">
                  {t('common.loading')}
                </p>
              )}
              {isInitialized && secureStorage === false && (
                <div data-testid="onboarding-secure-storage-unavailable" role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-left text-xs leading-relaxed text-amber-200">
                  <div className="font-semibold">{t('settings.secureStorageUnavailable')}</div>
                  <p className="mt-1 text-amber-100/80">{t('settings.secureStorageUnavailableHint')}</p>
                </div>
              )}
              {isInitialized && secureStorage !== false && dbAvailable === false && (
                <div data-testid="onboarding-encrypted-storage-unavailable" role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-left text-[12px] leading-relaxed text-amber-200">
                  <div className="font-semibold">{t('settings.encryptedStorageUnavailable')}</div>
                  <p className="mt-1 text-amber-100/80">{t('settings.secureStorageUnavailableHint')}</p>
                </div>
              )}
              {isInitialized && secureStorage !== false && dbAvailable !== false && !identity && (
                <p data-testid="onboarding-identity-recovery-required" role="status" className="text-xs leading-relaxed text-amber-200/90">
                  {t('onboarding.restoreBody')}
                </p>
              )}
              <p className="leading-relaxed text-[var(--text-tertiary)]" style={{ fontSize: "clamp(13px, calc(13px * min(var(--nova-effective-font-scale, 1), 1.5)), 19.5px)", lineHeight: 1.5 }}>
                {t('settings.lockLocalNote')}
              </p>
            </div>
          )}

          {step === 'language' && (
            <div className="space-y-4" data-testid="onboarding-language">
              <div className="text-center space-y-2">
                <h1 className="text-2xl font-bold tracking-tight">{t('onboarding.languageTitle')}</h1>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">{t('onboarding.languageBody')}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto no-scrollbar pr-1">
                {languages.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => changeLanguage(item.code)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition active:scale-95 ${
                      language === item.code
                        ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/60 text-[var(--text-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                    aria-pressed={language === item.code}
                  >
                    <span className="text-lg leading-none">{item.flag}</span>
                    <span className="text-[13px] font-medium truncate">{item.nativeName}</span>
                  </button>
                ))}
              </div>
              <button type="button" data-testid="onboarding-language-continue" className={primaryBtn} onClick={() => setStep('name')}>
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'name' && (
            <div className="space-y-4" data-testid="onboarding-name-step">
              <h2 className="text-lg font-bold text-center">{t('onboarding.nameLabel')}</h2>
              <p className="text-sm text-[var(--text-secondary)] text-center">{t('onboarding.nameBody')}</p>
              <input
                autoFocus
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                placeholder={t('onboarding.namePlaceholder')}
                className={inputCls}
                maxLength={32}
                aria-label={t('onboarding.nameLabel')}
                data-testid="onboarding-name"
                aria-invalid={nicknameTooShort}
                aria-describedby="onboarding-nickname-hint onboarding-nickname-length-hint"
              />
              <p id="onboarding-nickname-hint" className="text-xs text-[var(--text-tertiary)] text-center">
                {t('onboarding.nicknameHint')}
              </p>
              {nicknameTooShort && (
                <div
                  id="onboarding-nickname-length-hint"
                  className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3"
                  data-testid="onboarding-nickname-too-short"
                  role="status"
                  aria-live="polite"
                >
                  <p className="text-sm font-semibold text-amber-200">{t('onboarding.shortNicknameTitle')}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-tertiary)]">{t('onboarding.shortNicknameDesc')}</p>
                </div>
              )}
              <button
                type="button"
                data-testid="onboarding-name-continue"
                className={primaryBtn}
                disabled={!normalizedNickname}
                onClick={() => {
                  setError('');
                  setStep('avatar');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'avatar' && (
            <div className="space-y-4" data-testid="onboarding-avatar">
              <h2 className="text-lg font-bold text-center">{t('profile.addPhoto')}</h2>
              <p className="text-sm text-[var(--text-secondary)] text-center">{t('onboarding.avatarBody')}</p>
              <div className="relative mx-auto mb-4">
                <div className="relative w-24 h-24 mx-auto">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={nickname || t('profile.profile')}
                      className="w-full h-full rounded-full object-cover ring-4 ring-[var(--bg-app)] shadow-xl"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] flex items-center justify-center text-[var(--text-on-accent)] font-bold text-3xl shadow-xl ring-4 ring-[var(--bg-app)]">
                      {normalizedNickname.slice(1).charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <label className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/95 text-[var(--text-on-accent)] flex items-center justify-center shadow-lg cursor-pointer border-2 border-[var(--bg-app)] transition hover:scale-105 active:scale-95">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      data-testid="avatar-input"
                      aria-label={t('profile.changeAvatar')}
                      title={t('profile.changeAvatar')}
                      onChange={handleAvatarFileChange}
                      className="sr-only"
                    />
                    <Camera className="w-4 h-4" />
                  </label>
                </div>
                {avatarMessage && (
                  <p role="status" className="mb-2 max-w-[240px] text-center text-xs text-[var(--nova-accent-color)] mx-auto">
                    {avatarMessage}
                  </p>
                )}
              </div>
              <div className="space-y-[8px]">
                <button
                  type="button"
                  data-testid="onboarding-avatar-continue"
                  className={primaryBtn}
                  onClick={() => {
                    setError('');
                    setStep('identity');
                    triggerHaptic('light');
                  }}
                >
                  {t('onboarding.continue')}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  data-testid="onboarding-avatar-skip"
                  className={ghostBtn}
                  onClick={() => {
                    setError('');
                    setStep('identity');
                    triggerHaptic('light');
                  }}
                >
                  {t('onboarding.skip')}
                </button>
              </div>
            </div>
          )}

          {step === 'identity' && (
            <div className="space-y-4" data-testid="onboarding-identity">
              <h2 className="text-lg font-bold text-center">{t('onboarding.identityTitle')}</h2>
              <p className="text-sm text-[var(--text-secondary)] text-center">{t('onboarding.identityBody')}</p>

              <div className="space-y-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                  <div data-testid="onboarding-identity-phrase" className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-3">
                    {words.map((word, index) => (
                      <span data-testid="onboarding-identity-word" key={`${word}-${index}`} className="text-xs font-mono text-[var(--text-primary)]">
                        <span className="text-[var(--text-tertiary)] mr-1">{index + 1}</span>
                        {word}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button type="button" className={ghostBtn} onClick={copyPhrase}>
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? t('onboarding.copied') : t('onboarding.copyPhrase')}
                    </button>
                    <button type="button" className={ghostBtn} onClick={downloadPhrase}>
                      <Download className="w-3.5 h-3.5" />
                      {t('onboarding.downloadPhrase')}
                    </button>
                  </div>
                  <p className="text-[10.5px] text-amber-400/90 leading-relaxed text-center">{t('onboarding.seedWarning')}</p>
                </div>

                {/* Nova ID / Fingerprint */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">{t('onboarding.novaId')}</span>
                    <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                      <Fingerprint className="w-4 h-4 text-[var(--nova-accent-color)]" />
                    </div>
                  </div>
                  <div className="font-mono text-base text-[var(--text-primary)] break-all bg-[var(--bg-app)] p-3 rounded-xl border border-[var(--border)] select-all">
                    {identity?.fingerprint || '—'}
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)] mt-2 text-center">{t('onboarding.novaIdDesc')}</p>
                </div>
              </div>

              <button
                type="button"
                data-testid="onboarding-identity-continue"
                className={primaryBtn}
                onClick={() => {
                  setError('');
                  setStep('security');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'security' && (
            <div className="space-y-3" data-testid="onboarding-security">
              <h2 className="text-lg font-bold">{t('onboarding.securityTitle')}</h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{t('onboarding.securityBody')}</p>
              <input
                data-testid="onboarding-pin"
                value={pin}
                onChange={(event) => {
                  setPinValue(event.target.value.replace(/\D/g, '').slice(0, 4));
                  setError('');
                }}
                inputMode="numeric"
                type="password"
                autoComplete="off"
                maxLength={4}
                placeholder={t('onboarding.pinLabel')}
                aria-label={t('onboarding.pinLabel')}
                className={`${inputCls} font-mono tracking-[0.4em] text-center`}
              />
              <input
                data-testid="onboarding-pin-confirm"
                value={pinConfirm}
                onChange={(event) => {
                  setPinConfirm(event.target.value.replace(/\D/g, '').slice(0, 4));
                  setError('');
                }}
                inputMode="numeric"
                type="password"
                autoComplete="off"
                maxLength={4}
                placeholder={t('onboarding.pinConfirmLabel')}
                aria-label={t('onboarding.pinConfirmLabel')}
                className={`${inputCls} font-mono tracking-[0.4em] text-center`}
              />
              {error && (
                <p className="text-[12px] text-red-400" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}
              <button
                type="button"
                data-testid="onboarding-security-continue"
                className={primaryBtn}
                disabled={busy || (Boolean(pin || pinConfirm) && (pin.length !== 4 || pin !== pinConfirm))}
                onClick={() => {
                  if (pin && (pin.length !== 4 || pin !== pinConfirm)) {
                    setError(t('onboarding.pinMismatch'));
                    return;
                  }
                  setError('');
                  setStep('qrShare');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="onboarding-security-skip"
                className={ghostBtn}
                onClick={() => {
                  setPinValue('');
                  setPinConfirm('');
                  setError('');
                  setStep('qrShare');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.skip')}
              </button>
            </div>
          )}

          {step === 'qrShare' && (
            <div className="space-y-4" data-testid="onboarding-qr-share">
              <h2 className="text-lg font-bold text-center">{t('onboarding.shareTitle')}</h2>
              <p className="text-sm text-[var(--text-secondary)] text-center">{t('onboarding.shareBody')}</p>

              {/* QR Code */}
              <div className="flex flex-col items-center gap-4">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Nova ID QR Code" className="w-56 h-56 rounded-xl bg-[var(--bg-surface)] p-2" />
                ) : (
                  <div className="w-56 h-56 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center animate-pulse border border-[var(--border)]">
                    <div className="w-8 h-8 border-4 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <p className="text-xs text-[var(--text-tertiary)] text-center">{t('onboarding.qrDesc')}</p>
              </div>

              {/* Invite Link */}
              {inviteUrl && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">{t('onboarding.inviteLink')}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(inviteUrl, t('onboarding.linkCopied'))}
                      className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
                      aria-label={t('common.copy')}
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    readOnly
                    value={inviteUrl}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] outline-none"
                  />
                </div>
              )}

              {/* Share Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share && inviteUrl) {
                      navigator.share({
                        title: t('app.name'),
                        text: t('onboarding.shareText', { name: normalizedNickname.slice(1) }),
                        url: inviteUrl,
                      }).catch(() => {});
                    } else if (inviteUrl) {
                      copyToClipboard(inviteUrl, t('onboarding.linkCopied'));
                    }
                    triggerHaptic('light');
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] transition cursor-pointer active:scale-[0.98]"
                >
                  <Share2 className="w-4 h-4" />
                  <span className="font-medium">{t('common.share')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (inviteUrl) {
                      window.open(`mailto:?subject=${encodeURIComponent(t('app.name'))}&body=${encodeURIComponent(t('onboarding.shareText', { name: normalizedNickname.slice(1) }) + '\n\n' + inviteUrl)}`);
                    }
                    triggerHaptic('light');
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-primary)] transition cursor-pointer active:scale-[0.98]"
                >
                  <Mail className="w-4 h-4" />
                  <span className="font-medium">{t('onboarding.shareViaEmail')}</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="onboarding-qr-share-continue"
                className={primaryBtn}
                onClick={() => {
                  setError('');
                  setStep('addContact');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'addContact' && (
            <div className="space-y-4" data-testid="onboarding-add-contact">
              <h2 className="text-lg font-bold text-center">{t('onboarding.addContactTitle')}</h2>
              <p className="text-sm text-[var(--text-secondary)] text-center">{t('onboarding.addContactBody')}</p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowContactEdit(true);
                    setContactDraft({ id: '', name: '' });
                    triggerHaptic('light');
                  }}
                  className={optionCard}
                >
                  <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5 text-[var(--nova-accent-color)]" />
                  </div>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">{t('onboarding.scanQr')}</span>
                    <span className="block text-[11.5px] text-[var(--text-tertiary)] mt-0.5">{t('onboarding.scanQrDesc')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (inviteUrl) {
                      window.open(inviteUrl);
                    }
                    triggerHaptic('light');
                  }}
                  className={optionCard}
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center shrink-0">
                    <Link2 className="w-5 h-5 text-blue-400" />
                  </div>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">{t('onboarding.useInviteLink')}</span>
                    <span className="block text-[11.5px] text-[var(--text-tertiary)] mt-0.5">{t('onboarding.useInviteLinkDesc')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowContactEdit(true);
                    setContactDraft({ id: '', name: '' });
                    triggerHaptic('light');
                  }}
                  className={optionCard}
                >
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center shrink-0">
                    <Search className="w-5 h-5 text-purple-400" />
                  </div>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">{t('onboarding.searchById')}</span>
                    <span className="block text-[11.5px] text-[var(--text-tertiary)] mt-0.5">{t('onboarding.searchByIdDesc')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share && inviteUrl) {
                      navigator.share({
                        title: t('app.name'),
                        text: t('onboarding.shareText', { name: normalizedNickname.slice(1) }),
                        url: inviteUrl,
                      }).catch(() => {});
                    }
                    triggerHaptic('light');
                  }}
                  className={optionCard}
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                    <Share2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">{t('onboarding.shareMyId')}</span>
                    <span className="block text-[11.5px] text-[var(--text-tertiary)] mt-0.5">{t('onboarding.shareMyIdDesc')}</span>
                  </span>
                </button>
              </div>

              <button
                type="button"
                data-testid="onboarding-add-contact-continue"
                className={primaryBtn}
                onClick={() => {
                  setError('');
                  setStep('done');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="onboarding-add-contact-skip"
                className={ghostBtn}
                onClick={() => {
                  setError('');
                  setStep('done');
                  triggerHaptic('light');
                }}
              >
                {t('onboarding.skipForNow')}
              </button>
            </div>
          )}

          {step === 'backup' && (
            <div className="space-y-4" data-testid="onboarding-backup">
              <h2 className="text-lg font-bold">{t('settings.exportBackup')}</h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{t('onboarding.backupSetupBody')}</p>
              <label className="block text-sm font-medium" htmlFor="onboarding-backup-passphrase">
                {t('onboarding.backupPassphrase')}
              </label>
              <input
                id="onboarding-backup-passphrase"
                data-testid="onboarding-backup-passphrase"
                type="password"
                autoComplete="new-password"
                value={backupPassphrase}
                onChange={(event) => {
                  setBackupPassphrase(event.target.value);
                  setError('');
                }}
                className={inputCls}
              />
              <label className="block text-sm font-medium" htmlFor="onboarding-backup-confirm">
                {t('onboarding.backupConfirmPassphrase')}
              </label>
              <input
                id="onboarding-backup-confirm"
                data-testid="onboarding-backup-confirm"
                type="password"
                autoComplete="new-password"
                value={backupPassphraseConfirm}
                onChange={(event) => {
                  setBackupPassphraseConfirm(event.target.value);
                  setError('');
                }}
                className={inputCls}
              />
              {error && (
                <p className="text-[12px] text-red-400" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}
              <button
                type="button"
                data-testid="onboarding-backup-save"
                className={primaryBtn}
                disabled={busy || backupPassphrase.length < 8}
                onClick={saveOnboardingBackup}
              >
                <Download className="w-4 h-4" />
                {t('settings.exportBackup')}
              </button>
              <button
                type="button"
                data-testid="onboarding-backup-skip"
                className={ghostBtn}
                onClick={() => {
                  setBackupPassphrase('');
                  setBackupPassphraseConfirm('');
                  setError('');
                  setStep('done');
                }}
              >
                {t('onboarding.skip')}
              </button>
            </div>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4" data-testid="onboarding-done">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold">{t('onboarding.doneTitle')}</h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{t('onboarding.doneBody')}</p>
              {identity?.fingerprint && (
                <p className="text-[10.5px] font-mono text-[var(--text-tertiary)] break-all">{identity.fingerprint}</p>
              )}
              {!backupCreated && (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-3 text-left space-y-2">
                  <p className="text-sm leading-relaxed text-amber-200/85">{t('onboarding.backupReminder')}</p>
                  <button
                    type="button"
                    data-testid="onboarding-backup-open"
                    className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 py-2 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/15"
                    onClick={() => {
                      setError('');
                      setStep('backup');
                    }}
                  >
                    {t('onboarding.backupNow')}
                  </button>
                </div>
              )}
              {error && (
                <p data-testid="onboarding-finish-error" className="text-sm text-red-400" role="alert" aria-live="assertive">{error}</p>
              )}
              <button type="button" data-testid="onboarding-start-messaging" className={primaryBtn} disabled={busy} onClick={finish}>
                {t('onboarding.startMessaging')}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>

    <>
      {/* Modals - rendered at top level */}
      {avatarLightboxOpen && avatar && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setAvatarLightboxOpen(false)}
        >
          <img
            src={avatar}
            alt={nickname || t('profile.profile')}
            className="max-w-full max-h-full rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {showContactEdit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowContactEdit(false)}>
          <div className="bg-[var(--bg-surface)] rounded-2xl p-4 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">{t('onboarding.addContactManual')}</h3>
            <input
              value={contactDraft.id}
              onChange={(e) => setContactDraft(prev => ({ ...prev, id: e.target.value }))}
              placeholder={t('onboarding.contactId')}
              className={inputCls}
              autoFocus
            />
            <input
              value={contactDraft.name}
              onChange={(e) => setContactDraft(prev => ({ ...prev, name: e.target.value }))}
              placeholder={t('onboarding.contactName')}
              className={`${inputCls} mt-2`}
            />
            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={() => setShowContactEdit(false)}
                className="flex-1 px-4 py-2 rounded-xl border border-[var(--border)] text-[var(--text-primary)] font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  // Add contact logic here
                  setShowContactEdit(false);
                  triggerToast(t('onboarding.contactAdded'));
                }}
                className="flex-1 px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] font-semibold"
              >
                {t('common.add')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
    </>
  );
}

function createThumbnail(file: File, options: { maxWidth: number; maxHeight: number; quality: number }): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('No canvas context'));

      let { width, height } = img;
      const { maxWidth, maxHeight, quality } = options;

      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}