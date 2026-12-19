import { AppIcon } from './AppIcon';
import { OnboardingProgress } from './OnboardingProgress';
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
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
import { copyTextToClipboard, saveTextFile, type TextSaveOutcome } from '../lib/ui/download';

interface OnboardingWizardProps {
  onDone: () => void;
}

type Step =
  | 'welcome'
  | 'language'
  | 'choice'
  | 'nickname'
  | 'phrase'
  | 'phraseCheck'
  | 'restoreBackup'
  | 'security'
  | 'backup'
  | 'done';

type RestoreMethod = 'phrase' | 'backup';

const PENDING_ONBOARDING_ACCOUNT_KEY = 'nova_onboarding_pending_account_id';

interface PhraseQuestion {
  index: number;
  correct: string;
  options: string[];
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a short "pick the word at position N" check so a user cannot move on
 * before the recovery phrase is actually written down. Positions are spread
 * across the phrase so the start and the end are both checked.
 */
function buildPhraseQuiz(mnemonic: string | undefined): PhraseQuestion[] {
  const words = (mnemonic ?? '').split(' ').filter(Boolean);
  if (words.length < 4) return [];
  const unique = Array.from(new Set(words));
  const picked: number[] = [];
  while (picked.length < Math.min(3, words.length)) {
    const index = Math.floor(Math.random() * words.length);
    if (!picked.includes(index)) picked.push(index);
  }
  return picked.map((index) => {
    const correct = words[index];
    const decoys = shuffle(unique.filter((word) => word !== correct)).slice(0, 3);
    return { index, correct, options: shuffle([correct, ...decoys]) };
  });
}

/**
 * First-launch setup. Two clearly separated paths:
 *  - create: nickname → recovery phrase → phrase check → PIN → backup;
 *  - restore: phrase or backup file → nickname → PIN.
 * Every optional step can be skipped and the PIN is never mandatory.
 */
export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ onDone }) => {
  const { t, language, changeLanguage, languages } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);

  // Android WebView can retain the old computed paint when an inline
  // !important declaration references a custom property whose value changes.
  // Resolve the shared document tokens after style recalculation and write the
  // resulting values directly. This keeps one canonical palette while avoiding
  // stale var() resolution in the full-screen onboarding surface.
  useLayoutEffect(() => {
    const root = dialogRef.current;
    if (!root) return;

    const applyThemePaint = () => {
      const themeStyles = getComputedStyle(document.documentElement);
      const canvas = themeStyles.getPropertyValue('--nova-canvas').trim();
      const primaryText = themeStyles.getPropertyValue('--nova-text-primary').trim();
      if (!canvas || !primaryText) return;

      // A global reduced-motion rule sets a tiny transition-duration on
      // every element. Since the initial transition-property is "all", WebView
      // can keep returning the old interpolated paint even when inline important
      // colors are already updated. The wizard canvas and headings do not animate.
      root.style.setProperty('transition', 'none', 'important');
      root.style.setProperty('background-color', canvas, 'important');
      root.style.setProperty('color', primaryText, 'important');
      root.querySelectorAll<HTMLElement>(
        'h1, h2, h3, input:not([type="checkbox"]):not([type="radio"]), textarea, select',
      ).forEach((element) => {
        // Inputs have their own theme-dependent background/border paint. Under
        // reduced motion the global rule shortens transition duration but leaves
        // transition-property: all, so WebView may keep the old field fill after
        // the document theme has already changed. Paint these controls instantly.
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
  const [restoreMethod, setRestoreMethod] = useState<RestoreMethod>('phrase');
  const [nickname, setNickname] = useState('');
  const [phraseInput, setPhraseInput] = useState('');
  const [pin, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState('');
  const [backupCreated, setBackupCreated] = useState(false);
  const [error, setError] = useState('');
  const [afterNickname, setAfterNickname] = useState<Step | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [phraseSaveNotice, setPhraseSaveNotice] = useState<{
    outcome: TextSaveOutcome;
    copied: boolean;
  } | null>(null);
  const [quizRound, setQuizRound] = useState(0);

  const words = useMemo(
    () => (identity?.mnemonic ? identity.mnemonic.split(' ') : []),
    [identity],
  );
  const quiz = useMemo(() => buildPhraseQuiz(identity?.mnemonic), [identity?.mnemonic]);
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

  const sequence: Step[] =
    path === 'restore'
      ? [
          'choice',
          restoreMethod === 'backup' ? 'restoreBackup' : 'phrase',
          'nickname',
          'security',
          'done',
        ]
      : path === 'create'
        ? ['nickname', 'phrase', 'phraseCheck', 'security', 'backup', 'done']
        : [];
  const stepIndex = sequence.indexOf(step) + 1;
  const showProgress = sequence.length > 0 && stepIndex > 0;

  const goBack = () => {
    setError('');
    switch (step) {
      case 'language':
      case 'choice':
        setStep('welcome');
        break;
      case 'nickname':
        setStep(
          path === 'restore'
            ? restoreMethod === 'backup'
              ? 'restoreBackup'
              : 'choice'
            : 'welcome',
        );
        break;
      case 'phrase':
        setStep(path === 'restore' ? 'choice' : 'nickname');
        break;
      case 'phraseCheck':
        setStep('phrase');
        break;
      case 'restoreBackup':
        setStep('choice');
        break;
      case 'security':
        setStep(path === 'restore' ? 'nickname' : 'phraseCheck');
        break;
      case 'backup':
        setStep('security');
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
    setRestoreMethod('phrase');
    setError('');
    setStep('nickname');
  };

  const startRestore = () => {
    if (!canStartOnboarding) return;
    setPath('restore');
    setError('');
    setStep('choice');
  };

  const askForNickname = (option: RestoreMethod) => {
    // `@nova` is the placeholder of a fresh local account, not a chosen name.
    const saved = (account.nickname ?? '').replace(/^@+/, '').trim();
    setNickname(saved && saved.toLowerCase() !== 'nova' && saved.toLowerCase() !== 'nova_user' ? saved : '');
    setAfterNickname('security');
    setBackupCreated(option === 'backup');
    setStep('nickname');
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
      // A restored identity can reach this screen without a nickname, so send the
      // user back to pick one instead of failing on save.
      if (!normalizedNickname) {
        setAfterNickname('done');
        setStep('nickname');
        return;
      }

      // A previous attempt may have saved the account before the native
      // Keystore finished writing the PIN. Reuse that exact pending account so
      // retrying finish never creates a duplicate identity entry.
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
        // Persist the retry token before writing the account. If the account
        // write succeeds but PIN storage fails, the next tap reuses its ID.
        try {
          localStorage.setItem(PENDING_ONBOARDING_ACCOUNT_KEY, onboardingAccount.id);
        } catch {
          // Account persistence below still reports its own storage failure.
        }
      }

      addAccount({
        ...onboardingAccount,
        nickname: normalizedNickname,
        displayName: normalizedNickname.slice(1),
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
        // Completing onboarding is more important than clearing this hint.
      }
      onDone();
    } catch (e) {
      console.error('onboarding: finish failed', e);
      setError(e instanceof Error ? e.message : t('premium.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    setError('');
    try {
      const phrase = phraseInput.trim().toLowerCase().replace(/\s+/g, ' ');
      await restoreIdentityFromMnemonic(phrase);
      setPath('restore');
      askForNickname('phrase');
    } catch {
      setError(t('onboarding.restoreFailed'));
    } finally {
      setBusy(false);
    }
  };

  const restoreFromBackupFile = async () => {
    if (!backupFile) {
      setError(t('onboarding.restoreFailed'));
      return;
    }
    if (backupPassphrase.length < 8) {
      setError(t('settings.passphraseTooShort'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      await importEncryptedBackup(await backupFile.text(), backupPassphrase);
      setPath('restore');
      setBackupFile(null);
      setBackupPassphrase('');
      askForNickname('backup');
    } catch (e) {
      console.error('onboarding: backup restore failed', e);
      setError(e instanceof Error ? e.message : t('onboarding.restoreFailed'));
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
      // Revoking right away can abort the download in some WebViews.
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
    // Copy first, while the click's user activation is still fresh; the picker
    // then consumes the same activation to open its save dialog. Only claim the
    // copy when it actually succeeded: some WebViews reject clipboard writes.
    const copied = await copyTextToClipboard(identity.mnemonic);
    if (copied) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
    const outcome = await saveTextFile('mess-and-anger-recovery-phrase.txt', body);
    setPhraseSaveNotice({ outcome, copied });
    window.setTimeout(() => setPhraseSaveNotice(null), 12_000);
  };

  const phraseSaveMessage = (() => {
    if (!phraseSaveNotice) return '';
    const { outcome, copied } = phraseSaveNotice;
    const clipboardNote = copied
      ? language === 'ru'
        ? ' Фраза также скопирована в буфер обмена.'
        : ' The phrase is also copied to your clipboard.'
      : '';
    if (language === 'ru') {
      switch (outcome) {
        case 'saved':
          return `Файл сохранён.${clipboardNote}`;
        case 'shared':
          return `Открыто системное меню «Поделиться». Выберите «Файлы» или облако, чтобы сохранить фразу.${clipboardNote}`;
        case 'downloaded':
          return `Скачивание запрошено. Если файл не появился, нажмите «Скопировать фразу» выше — слова также показаны на экране.${clipboardNote}`;
        case 'cancelled':
          return `Сохранение отменено. Фраза осталась на экране — скопируйте её кнопкой выше.${clipboardNote}`;
        default:
          return `Не удалось сохранить файл. Скопируйте фразу кнопкой выше — она также показана на экране.${clipboardNote}`;
      }
    }
    switch (outcome) {
      case 'saved':
        return `File saved.${clipboardNote}`;
      case 'shared':
        return `The system share sheet is open. Choose Files or cloud storage to keep the phrase.${clipboardNote}`;
      case 'downloaded':
        return `Download requested. If no file appeared, use "Copy phrase" above — the words are also shown on screen.${clipboardNote}`;
      case 'cancelled':
        return `Save cancelled. The phrase is still on screen — copy it with the button above.${clipboardNote}`;
      default:
        return `Could not save the file. Copy the phrase with the button above — the words are also shown on screen.${clipboardNote}`;
    }
  })();

  const answerPhraseQuestion = (answer: string) => {
    const question = quiz[quizRound];
    if (!question) return;
    if (answer !== question.correct) {
      setError(t('onboarding.phraseCheckWrong'));
      return;
    }
    setError('');
    if (quizRound + 1 < quiz.length) {
      setQuizRound(quizRound + 1);
      return;
    }
    setQuizRound(0);
    setStep('security');
  };

  const nextAfterSecurity = (): Step => (path === 'restore' ? 'done' : 'backup');

  const skipSecurity = () => {
    setPinValue('');
    setPinConfirm('');
    setError('');
    setStep(nextAfterSecurity());
  };

  const primaryBtn =
    // Keep the label explicitly white on the filled burgundy action surface.
    'nova-action-cta w-full min-h-12 py-2.5 rounded-xl bg-[var(--nova-accent-color,#9f1239)] hover:brightness-110 text-[#ffffff] text-sm font-semibold whitespace-normal break-words text-center transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex flex-wrap items-center justify-center gap-2 cursor-pointer';
  const ghostBtn =
    'w-full min-h-11 py-2.5 rounded-xl bg-[var(--fixed-white-4)] hover:bg-[var(--fixed-white-8)] border border-[var(--fixed-white-10)] text-[var(--fixed-white-75)] text-sm font-semibold transition cursor-pointer flex items-center justify-center gap-2';
  const inputCls =
    'w-full min-h-11 bg-[var(--nova-field-bg)] border border-[var(--nova-field-border)] focus:border-[var(--nova-field-border-focus)] rounded-lg px-3.5 py-2.5 text-base text-[var(--nova-text-primary)] placeholder-[var(--nova-field-placeholder)] outline-none transition';
  const optionCard =
    'w-full text-left p-3.5 rounded-lg bg-[var(--fixed-white-4)] hover:bg-[var(--fixed-white-7)] border border-[var(--fixed-white-10)] transition cursor-pointer flex gap-3 items-start';

  return (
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
              className="h-11 w-11 rounded-full bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-10)] flex items-center justify-center text-[var(--fixed-white-70)] transition cursor-pointer"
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
              <span className="min-w-0 max-w-[180px] whitespace-normal break-words font-bold tracking-normal text-[var(--fixed-white-85)]" style={{ fontSize: "clamp(12px, calc(12px * min(var(--nova-effective-font-scale, 1), 1.35)), 16px)", lineHeight: 1.25 }}>Mess&amp;Anger</span>
            </div>
          )}
          {step === 'welcome' && (
            <button
              type="button"
              data-testid="onboarding-language-button"
              onClick={() => setStep('language')}
              className="min-w-0 max-w-full flex-[0_1_auto] flex items-center gap-1.5 rounded-full border border-[var(--fixed-white-10)] bg-[var(--fixed-white-4)] px-[12px] py-[8px] font-medium text-[var(--fixed-white-80)] whitespace-normal break-words transition hover:bg-[var(--fixed-white-8)]" style={{ fontSize: "clamp(12px, calc(12px * min(var(--nova-effective-font-scale, 1), 1.35)), 16px)", lineHeight: 1.25 }}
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
                className="mx-auto flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-xl border border-[var(--nova-accent-color,#9f1239)]/25 bg-[var(--nova-accent-color,#9f1239)]/[0.08]"
              >
                <AppIcon size={52} variant="light" surface="brand" />
              </div>
              <div className="space-y-2">
                <h1 className="font-bold tracking-tight break-words" style={{ color: 'var(--nova-text-primary)', fontSize: "clamp(22px, calc(6vw * min(var(--nova-effective-font-scale, 1), 1.35)), 28px)", lineHeight: 1.15 }}>{t('onboarding.welcomeTitle')}</h1>
                <p className="leading-relaxed text-[var(--fixed-white-65)] break-words" style={{ fontSize: "clamp(13px, calc(13px * min(var(--nova-effective-font-scale, 1), 1.5)), 19.5px)", lineHeight: 1.5 }}>{t('onboarding.welcomeBody')}</p>
              </div>
              <div className="space-y-[8px]">
                <button type="button" data-testid="onboarding-create" disabled={!canCreateIdentity} className={`${primaryBtn} disabled:opacity-50 disabled:cursor-wait`} style={{ fontSize: "clamp(14px, calc(14px * min(var(--nova-effective-font-scale, 1), 1.5)), 21px)", lineHeight: 1.35 }} onClick={startCreate}>
                  <UserRound className="w-4 h-4" />
                  {t('onboarding.createOption')}
                </button>
                <button
                  type="button"
                  data-testid="onboarding-welcome-restore"
                  disabled={!canStartOnboarding}
                  className="w-full min-h-12 py-3 rounded-2xl border border-[var(--fixed-white-10)] bg-[var(--fixed-white-3)] hover:bg-[var(--fixed-white-7)] text-[var(--fixed-white-80)] text-sm font-semibold whitespace-normal break-words text-center transition cursor-pointer flex flex-wrap items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-wait"
                  style={{ fontSize: "clamp(14px, calc(14px * min(var(--nova-effective-font-scale, 1), 1.5)), 21px)", lineHeight: 1.35 }}
                  onClick={startRestore}
                >
                  <KeyRound className="w-4 h-4" />
                  {t('onboarding.restoreOption')}
                </button>
              </div>
              {!isInitialized && (
                <p role="status" aria-live="polite" className="text-xs text-[var(--fixed-white-60)]">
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
              <p className="leading-relaxed text-[var(--fixed-white-55)]" style={{ fontSize: "clamp(13px, calc(13px * min(var(--nova-effective-font-scale, 1), 1.5)), 19.5px)", lineHeight: 1.5 }}>
                {t('settings.lockLocalNote')}
              </p>
            </div>
          )}

          {step === 'language' && (
            <div className="space-y-4" data-testid="onboarding-language">
              <div className="text-center space-y-2">
                <h1 className="text-2xl font-bold tracking-tight">{t('onboarding.languageTitle')}</h1>
                <p className="text-[13px] leading-relaxed text-[var(--fixed-white-65)]">{t('onboarding.languageBody')}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto no-scrollbar pr-1">
                {languages.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => changeLanguage(item.code)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition active:scale-95 ${
                      language === item.code
                        ? 'bg-[var(--nova-accent-color,#9f1239)]/15 border-[var(--nova-accent-color,#9f1239)]/60 text-[var(--fixed-white-100)]'
                        : 'bg-[var(--fixed-white-4)] border-[var(--fixed-white-10)] text-[var(--fixed-white-80)] hover:bg-[var(--fixed-white-8)]'
                    }`}
                    aria-pressed={language === item.code}
                  >
                    <span className="text-lg leading-none">{item.flag}</span>
                    <span className="text-[13px] font-medium truncate">{item.nativeName}</span>
                  </button>
                ))}
              </div>
              <button type="button" className={primaryBtn} onClick={() => setStep('welcome')}>
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'choice' && (
            <div className="space-y-3" data-testid="onboarding-choice">
              <h2 className="text-lg font-bold">{t('onboarding.restoreOption')}</h2>
              <p className="text-sm leading-6 text-[var(--fixed-white-70)]">
                {t('onboarding.restoreOptionDesc')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setRestoreMethod('phrase');
                  setError('');
                  setStep('phrase');
                }}
                className={optionCard}
              >
                <KeyRound className="w-5 h-5 mt-0.5 text-[var(--nova-accent-color,#9f1239)] shrink-0" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--fixed-white-100)]">
                    {t('onboarding.restoreTitle')}
                  </span>
                  <span className="block text-[11.5px] text-[var(--fixed-white-55)] mt-0.5">
                    {t('onboarding.restoreBody')}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestoreMethod('backup');
                  setBackupFile(null);
                  setBackupPassphrase('');
                  setError('');
                  setStep('restoreBackup');
                }}
                className={optionCard}
              >
                <Upload className="w-5 h-5 mt-0.5 text-[var(--nova-accent-color,#9f1239)] shrink-0" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--fixed-white-100)]">
                    {t('settings.importBackup')}
                  </span>
                  <span className="block text-[11.5px] text-[var(--fixed-white-55)] mt-0.5">
                    {t('onboarding.restoreBackupBody')}
                  </span>
                </span>
              </button>
            </div>
          )}

          {step === 'nickname' && (
            <div className="space-y-4" data-testid="onboarding-nickname">
              <h2 className="text-lg font-bold">{t('onboarding.nameLabel')}</h2>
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
              <p id="onboarding-nickname-hint" className="text-xs text-[var(--fixed-white-60)]">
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
                  <p className="text-sm font-semibold text-amber-200">
                    {t('onboarding.shortNicknameTitle')}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fixed-white-65)]">
                    {t('onboarding.shortNicknameDesc')}
                  </p>
                </div>
              )}
              <button
                type="button"
                data-testid="onboarding-nickname-continue"
                className={primaryBtn}
                disabled={!normalizedNickname}
                onClick={() => {
                  const next = afterNickname ?? 'phrase';
                  setAfterNickname(null);
                  setError('');
                  setStep(next);
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 'phrase' && path === 'restore' && (
            <div className="space-y-3" data-testid="onboarding-restore">
              <h2 className="text-lg font-bold">{t('onboarding.restoreTitle')}</h2>
              <p className="text-[12px] leading-relaxed text-[var(--fixed-white-60)]">{t('onboarding.restoreBody')}</p>
              <textarea
                value={phraseInput}
                onChange={(event) => {
                  setPhraseInput(event.target.value);
                  setError('');
                }}
                placeholder={t('onboarding.phrasePlaceholder')}
                aria-label={t('onboarding.phraseLabel')}
                rows={4}
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={`${inputCls} font-mono text-[12.5px] resize-none`}
              />
              {error && (
                <p className="text-xs text-red-400" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}
              <button
                type="button"
                className={primaryBtn}
                disabled={busy || !phraseInput.trim()}
                onClick={restore}
              >
                {t('onboarding.restoreAction')}
              </button>
              <button
                type="button"
                className={ghostBtn}
                onClick={() => {
                  setPhraseInput('');
                  setError('');
                  setPath('create');
                  setStep('nickname');
                }}
              >
                {t('onboarding.createOption')}
              </button>
            </div>
          )}

          {step === 'phrase' && path !== 'restore' && (
            <div className="space-y-3" data-testid="onboarding-seed">
              <h2 className="text-lg font-bold">{t('onboarding.identityTitle')}</h2>
              <p className="text-[12px] leading-relaxed text-[var(--fixed-white-60)]">{t('onboarding.identityBody')}</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--fixed-white-10)] bg-[var(--fixed-white-3)] p-3">
                {words.map((word, index) => (
                  <span key={`${word}-${index}`} className="text-xs font-mono text-[var(--fixed-white-90)]">
                    <span className="text-[var(--fixed-white-30)] mr-1">{index + 1}</span>
                    {word}
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <button type="button" className={ghostBtn} onClick={copyPhrase}>
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t('onboarding.copied') : t('onboarding.copyPhrase')}
                </button>
                <button type="button" className={ghostBtn} onClick={downloadPhrase}>
                  <Download className="w-3.5 h-3.5" />
                  {t('onboarding.downloadPhrase')}
                </button>
              </div>
              {phraseSaveMessage && (
                <p role="status" className="text-[10.5px] text-emerald-300/90 leading-relaxed">
                  {phraseSaveMessage}
                </p>
              )}
              <p className="text-[10.5px] text-amber-400/90 leading-relaxed">{t('onboarding.seedWarning')}</p>
              {error && (
                <p className="text-[12px] text-red-400" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}
              <button
                type="button"
                data-testid="onboarding-saved-phrase"
                className={primaryBtn}
                onClick={() => {
                  setQuizRound(0);
                  setError('');
                  setStep('phraseCheck');
                }}
              >
                {t('onboarding.savedPhrase')}
              </button>
            </div>
          )}

          {step === 'phraseCheck' && (
            <div className="space-y-4" data-testid="onboarding-phrase-check" data-round={String(quizRound)}>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold">{t('onboarding.phraseCheckTitle')}</h2>
                <p className="text-[12px] leading-relaxed text-[var(--fixed-white-60)]">
                  {t('onboarding.phraseCheckPrompt', {
                    position: (quiz[quizRound]?.index ?? 0) + 1,
                  })}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {quiz.map((question, index) => (
                  <span
                    key={question.index}
                    className={`h-1 flex-1 rounded-full transition ${
                      index < quizRound ? 'bg-[var(--nova-accent-color,#9f1239)]' : 'bg-[var(--fixed-white-10)]'
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(quiz[quizRound]?.options ?? []).map((option) => (
                  <button
                    key={option}
                    type="button"
                    data-testid="phrase-check-option"
                    onClick={() => answerPhraseQuestion(option)}
                    className="rounded-xl border border-[var(--fixed-white-10)] bg-[var(--fixed-white-4)] px-3 py-2.5 text-[12.5px] font-mono text-[var(--fixed-white-85)] transition hover:bg-[var(--fixed-white-8)] active:scale-95"
                  >
                    {option}
                  </button>
                ))}
              </div>
              {error && (
                <p className="text-[12px] text-red-400" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}
            </div>
          )}

          {step === 'restoreBackup' && (
            <div className="space-y-3" data-testid="onboarding-restore-backup">
              <h2 className="text-lg font-bold">{t('settings.importBackup')}</h2>
              <p className="text-[12px] leading-relaxed text-[var(--fixed-white-60)]">{t('onboarding.restoreBackupBody')}</p>
              <label className="block text-[12px] font-medium text-[var(--fixed-white-70)]" htmlFor="onboarding-backup-file">
                {t('onboarding.backupFileLabel')}
              </label>
              <input
                id="onboarding-backup-file"
                type="file"
                accept=".nova-backup"
                aria-label={t('onboarding.backupFileLabel')}
                onChange={(event) => {
                  setBackupFile(event.target.files?.[0] ?? null);
                  setError('');
                }}
                className="w-full text-xs text-[var(--fixed-white-70)] file:mr-3 file:rounded-xl file:border file:border-[var(--fixed-white-10)] file:bg-[var(--fixed-white-5)] file:px-3 file:py-2 file:text-xs file:text-[var(--fixed-white-80)]"
              />
              <label className="block text-[12px] font-medium text-[var(--fixed-white-70)]" htmlFor="onboarding-restore-passphrase">
                {t('onboarding.backupPassphrase')}
              </label>
              <input
                id="onboarding-restore-passphrase"
                type="password"
                autoComplete="new-password"
                value={backupPassphrase}
                onChange={(event) => {
                  setBackupPassphrase(event.target.value);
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
                className={primaryBtn}
                disabled={busy || !backupFile || backupPassphrase.length < 8}
                onClick={restoreFromBackupFile}
              >
                {t('settings.importBackup')}
              </button>
            </div>
          )}

          {step === 'security' && (
            <div className="space-y-3" data-testid="onboarding-security">
              <h2 className="text-lg font-bold">{t('onboarding.securityTitle')}</h2>
              <p className="text-[12px] leading-relaxed text-[var(--fixed-white-60)]">{t('onboarding.securityBody')}</p>
              <input
                data-testid="onboarding-pin"
                value={pin}
                onChange={(event) => {
                  setPinValue(event.target.value.replace(/\D/g, '').slice(0, 4));
                  setError('');
                }}
                inputMode="numeric"
                type="password"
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
                disabled={busy || (!!pin && pin !== pinConfirm)}
                onClick={() => {
                  if (pin && pin !== pinConfirm) {
                    setError(t('onboarding.pinMismatch'));
                    return;
                  }
                  setError('');
                  setStep(nextAfterSecurity());
                }}
              >
                {t('onboarding.continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" data-testid="onboarding-security-skip" className={ghostBtn} onClick={skipSecurity}>
                {t('onboarding.skip')}
              </button>
            </div>
          )}

          {step === 'backup' && (
            <div className="space-y-3" data-testid="onboarding-backup">
              <h2 className="text-lg font-bold">{t('settings.exportBackup')}</h2>
              <p className="text-[12px] leading-relaxed text-[var(--fixed-white-60)]">{t('onboarding.backupSetupBody')}</p>
              <label className="block text-[12px] font-medium text-[var(--fixed-white-70)]" htmlFor="onboarding-backup-passphrase">
                {t('onboarding.backupPassphrase')}
              </label>
              <input
                id="onboarding-backup-passphrase"
                type="password"
                autoComplete="new-password"
                value={backupPassphrase}
                onChange={(event) => {
                  setBackupPassphrase(event.target.value);
                  setError('');
                }}
                className={inputCls}
              />
              <label className="block text-[12px] font-medium text-[var(--fixed-white-70)]" htmlFor="onboarding-backup-confirm">
                {t('onboarding.backupConfirmPassphrase')}
              </label>
              <input
                id="onboarding-backup-confirm"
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
              <p className="text-[12.5px] leading-relaxed text-[var(--fixed-white-60)]">{t('onboarding.doneBody')}</p>
              {identity?.fingerprint && (
                <p className="text-[10.5px] font-mono text-[var(--fixed-white-40)] break-all">{identity.fingerprint}</p>
              )}
              {!backupCreated && (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-3 text-left space-y-2">
                  <p className="text-[11.5px] leading-relaxed text-amber-200/85">
                    {t('onboarding.backupReminder')}
                  </p>
                  <button
                    type="button"
                    className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 py-2 text-[11.5px] font-semibold text-amber-200 transition hover:bg-amber-400/15"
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
                <p data-testid="onboarding-finish-error" className="text-[12px] text-red-400" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}
              <button type="button" data-testid="onboarding-start-messaging" className={primaryBtn} disabled={busy} onClick={finish}>
                {t('onboarding.startMessaging')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;