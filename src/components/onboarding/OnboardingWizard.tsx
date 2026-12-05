import React, { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSecurity } from '../../hooks/useSecurity';
import { useAccount } from '../../hooks/useAccount';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { copyTextToClipboard, saveTextFile, type TextSaveOutcome } from '../../lib/ui/download';
import { Typography } from '../../lib/ui';
import { TOUCH_TARGET, ICON_SIZE } from '../../lib/ui/designTokens';
import { OnboardingProgress } from './OnboardingProgress';
import { WelcomeStep } from './WelcomeStep';
import { LanguageStep } from './LanguageStep';
import { ChoiceStep } from './ChoiceStep';
import { NicknameStep } from './NicknameStep';
import { ShortNicknamePaymentStep } from './ShortNicknamePaymentStep';
import { PhraseStep } from './PhraseStep';
import { PhraseCheckStep } from './PhraseCheckStep';
import { RestoreBackupStep } from './RestoreBackupStep';
import { SecurityStep } from './SecurityStep';
import { BackupStep } from './BackupStep';
import { DoneStep } from './DoneStep';

import {
  MIN_FREE_NICKNAME_LENGTH,
  normalizeNickname,
  isShortNicknamePaid,
  setShortNicknamePaid
} from '../../lib/account/account';
import { openPaymentUrl } from '../../lib/premium';
import { createAccountFromOnboarding, loadAllAccounts } from '../../lib/account/multiAccount';
import { completeOnboarding, type OnboardingPath } from '../../lib/onboarding';
import { getIdentityFingerprint } from '../../lib/crypto/identity';
import { useTranslation } from 'react-i18next';

interface OnboardingWizardProps {
  onDone: () => void;
}

type Step =
  | 'welcome'
  | 'language'
  | 'choice'
  | 'nickname'
  | 'shortNicknamePayment'
  | 'phrase'
  | 'phraseCheck'
  | 'restoreBackup'
  | 'security'
  | 'backup'
  | 'done';

type RestoreMethod = 'phrase' | 'backup';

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

export const OnboardingWizard: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { t, language, changeLanguage, languages } = useLanguage();
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const {
    identity,
    restoreIdentityFromMnemonic,
    setPin,
    setPinLength,
    exportEncryptedBackup,
    importEncryptedBackup,
  } = useSecurity();
  const { account, updateAccount: _updateAccount, addAccount, switchAccount } = useAccount();

  const isAddingAccount = useMemo(() => {
    try {
      const existing = loadAllAccounts();
      return existing.length > 0 && existing.some((entry) => entry.isPrimary);
    } catch {
      return false;
    }
  }, []);

  const [step, setStep] = useState<'welcome' | 'language' | 'choice' | 'nickname' | 'shortNicknamePayment' | 'phrase' | 'phraseCheck' | 'restoreBackup' | 'security' | 'backup' | 'done'>('welcome');
  const [path, setPath] = useState<'create' | 'restore' | null>(null);
  const [restoreMethod, setRestoreMethod] = useState<'phrase' | 'backup'>('phrase');
  const [nickname, setNickname] = useState('');
  const [phraseInput, setPhraseInput] = useState('');
  const [pin, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState('');
  const [backupCreated, setBackupCreated] = useState(false);
  const [error, setError] = useState('');
  const [afterNickname, setAfterNickname] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shortNicknamePending, setShortNicknamePending] = useState(false);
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

  const currentLanguage = languages.find((item) => item.code === language);

  const sequence: string[] =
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
      case 'shortNicknamePayment':
        setStep('nickname');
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

  const startCreate = () => {
    setPath('create');
    setRestoreMethod('phrase');
    setError('');
    setStep('nickname');
  };

  const startRestore = () => {
    setPath('restore');
    setError('');
    setStep('choice');
  };

  const askForNickname = (option: 'phrase' | 'backup') => {
    const saved = (account.nickname ?? '').replace(/^@+/, '').trim();
    setNickname(saved && saved.toLowerCase() !== 'nova' && saved.toLowerCase() !== 'nova_user' ? saved : '');
    setAfterNickname('security');
    setBackupCreated(option === 'backup');
    setStep('nickname');
  };

  const finish = async () => {
    setBusy(true);
    setError('');
    try {
      if (!normalizedNickname) {
        setAfterNickname('done');
        setStep('nickname');
        return;
      }

      const nicknameWithoutAt = normalizedNickname.slice(1);
      if (nicknameWithoutAt.length < MIN_FREE_NICKNAME_LENGTH && !isShortNicknamePaid()) {
        setShortNicknamePending(true);
        setStep('shortNicknamePayment');
        return;
      }

      const newAccount = createAccountFromOnboarding(
        normalizedNickname,
        normalizedNickname.slice(1),
        '',
        '',
        'Online'
      );
      addAccount(newAccount);
      if (isAddingAccount) {
        switchAccount(newAccount.id);
        completeOnboarding(path ?? 'create');
        onDone();
        return;
      }

      switchAccount(newAccount.id);

      if (pin) {
        try {
          await setPin(pin);
          setPinLength(pin.length === 6 ? 6 : 4);
        } catch (e) {
          console.error('onboarding: setPin failed', e);
          setError('Premium error');
          return;
        }
      }
      completeOnboarding(path ?? 'create');
      onDone();
    } catch (e) {
      console.error('onboarding: finish failed', e);
      setError(e instanceof Error ? e.message : 'Premium error');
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
      setError('Restore failed');
    } finally {
      setBusy(false);
    }
  };

  const restoreFromBackupFile = async () => {
    if (!backupFile) {
      setError('Restore failed');
      return;
    }
    if (backupPassphrase.length < 8) {
      setError('Passphrase too short');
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
      setError(e instanceof Error ? e.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  };

  const saveOnboardingBackup = async () => {
    if (backupPassphrase.length < 8) {
      setError('Passphrase too short');
      return;
    }
    if (backupPassphrase !== backupPassphraseConfirm) {
      setError('Passphrase mismatch');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const blob = await exportEncryptedBackup(backupPassphrase, []);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nova_backup_${new Date().toISOString().slice(0, 10)}.nova-backup`;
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
      setError('Backup export failed');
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
      setError('Copy failed');
    }
  };

  const downloadPhrase = async () => {
    if (!identity?.mnemonic) return;
    const body = [
      'Nova Dark Messenger — recovery phrase',
      '',
      identity.mnemonic,
      '',
      'Anyone with these words can restore this account. Keep this file offline.',
    ].join('\n');
    const copied = await copyTextToClipboard(identity.mnemonic);
    if (copied) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
    const outcome = await saveTextFile('nova-recovery-phrase.txt', body);
    setPhraseSaveNotice({ outcome, copied });
    window.setTimeout(() => setPhraseSaveNotice(null), 12_000);
  };

  const phraseSaveMessage = (() => {
    if (!phraseSaveNotice) return '';
    const { outcome, copied } = phraseSaveNotice;
    const clipboardNote = copied
      ? ' The phrase is also copied to your clipboard.'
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
      setError('Wrong answer');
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

  const nextAfterSecurity = () => (path === 'restore' ? 'done' : 'backup');

  const skipSecurity = () => {
    setPinValue('');
    setPinConfirm('');
    setError('');
    setStep(nextAfterSecurity());
  };

  const skipPhraseCheck = () => {
    setQuizRound(0);
    setError('');
    setStep('security');
  };

  const skipBackup = () => {
    setBackupPassphrase('');
    setBackupPassphraseConfirm('');
    setError('');
    setStep('done');
  };

  const primaryBtnClass =
    'w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer';
  const ghostBtnClass =
    'w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2';
  const inputClass =
    'w-full bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition';
  const optionCardClass =
    'w-full text-left p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 transition cursor-pointer flex gap-3 items-start';

  const words = [];
  const quiz = [];

  const [step, setStep] = useState('welcome');
  const [path, setPath] = useState<'create' | 'restore' | null>(null);
  const [restoreMethod, setRestoreMethod] = useState<'phrase' | 'backup'>('phrase');
  const [nickname, setNickname] = useState('');
  const [phraseInput, setPhraseInput] = useState('');
  const [pin, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState('');
  const [backupCreated, setBackupCreated] = useState(false);
  const [error, setError] = useState('');
  const [afterNickname, setAfterNickname] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shortNicknamePending, setShortNicknamePending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [phraseSaveNotice, setPhraseSaveNotice] = useState<any>(null);
  const [quizRound, setQuizRound] = useState(0);

  const currentLanguage = languages.find((item) => item.code === language);

  const sequence: string[] =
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
      case 'shortNicknamePayment':
        setStep('nickname');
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

  return (
    <div
      ref={React.useRef<HTMLDivElement>(null)}
      role="dialog"
      aria-modal="true"
      aria-label="Nova Dark Messenger"
      className="fixed inset-0 z-[100] bg-[#0b0c10] text-white flex flex-col overflow-y-auto no-scrollbar"
      data-testid="onboarding-wizard"
      data-theme-preserve="dark"
    >
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col px-5 pt-6 pb-8">
        <div className="flex items-center gap-2 mb-6 min-h-11">
          {step !== 'welcome' && step !== 'language' && (
            <button
              type="button"
              onClick={goBack}
              className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70 transition cursor-pointer"
              aria-label="Back"
            >
              <span className="w-4 h-4">←</span>
            </button>
          )}
          {showProgress ? (
            <OnboardingProgress sequence={sequence} stepIndex={sequence.indexOf(step) + 1} t={(k: string) => k} />
          ) : (
            <div className="flex-1" />
          )}
          {step === 'welcome' && (
            <button
              type="button"
              onClick={() => setStep('language')}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 nova-caption font-medium text-white/70 transition hover:bg-white/[0.08]"
            >
              <span className="w-3.5 h-3.5">🌐</span>
              {currentLanguage?.nativeName ?? language.toUpperCase()}
            </button>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-center gap-4">
          {step === 'welcome' && (
            <WelcomeStep
              currentLanguage={currentLanguage}
              language={language}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              onStartCreate={() => { setPath('create'); setRestoreMethod('phrase'); setError(''); setStep('nickname'); }}
              onStartRestore={() => { setPath('restore'); setError(''); setStep('choice'); }}
              onLanguageChange={() => setStep('language')}
              t={(k: string) => k}
            />
          )}

          {step === 'language' && (
            <LanguageStep
              languages={languages}
              language={language}
              changeLanguage={changeLanguage}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              onContinue={() => setStep('welcome')}
              t={(k: string) => k}
            />
          )}

          {step === 'choice' && (
            <ChoiceStep
              setRestoreMethod={setRestoreMethod}
              setError={setError}
              setStep={setStep}
              optionCardClass="w-full text-left p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 transition cursor-pointer flex gap-3 items-start"
              t={(k: string) => k}
            />
          )}

          {step === 'nickname' && (
            <NicknameStep
              nickname={nickname}
              setNickname={setNickname}
              normalizedNickname={normalizedNickname}
              afterNickname={afterNickname}
              setAfterNickname={setAfterNickname}
              setError={setError}
              setStep={setStep}
              isShortNicknamePaid={isShortNicknamePaid}
              inputClass="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition"
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              t={(k: string) => k}
            />
          )}

          {step === 'shortNicknamePayment' && (
            <ShortNicknamePaymentStep
              normalizedNickname={normalizedNickname}
              afterNickname={afterNickname}
              setAfterNickname={setAfterNickname}
              setShortNicknamePaid={setShortNicknamePaid}
              setShortNicknamePending={setShortNicknamePending}
              setError={setError}
              setBusy={setBusy}
              setStep={setStep}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              ghostBtnClass="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
              t={(k: string) => k}
            />
          )}

          {step === 'phrase' && path === 'restore' && (
            <div className="space-y-3" data-testid="onboarding-restore">
              <Typography.Title size="md" as="h2">{t('onboarding.restoreTitle')}</Typography.Title>
              <p className="text-xs leading-relaxed text-white/60">{t('onboarding.restoreBody')}</p>
              <textarea
                value={phraseInput}
                onChange={(event) => { setPhraseInput(event.target.value); setError(''); }}
                placeholder="Enter your recovery phrase"
                aria-label="Recovery phrase"
                rows={4}
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#171821] border border-white/10 focus:border-[var(--nova-accent-color,#ff4e18)] rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition font-mono text-xs resize-none"
              />
              <button type="button" className="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer" disabled={false} onClick={restore}>
                {t('onboarding.restoreAction')}
              </button>
              <button type="button" className="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2" onClick={() => { setPhraseInput(''); setError(''); setPath('create'); setStep('nickname'); }}>
                {t('onboarding.createOption')}
              </button>
            </div>
          )}

          {step === 'phrase' && path !== 'restore' && (
            <PhraseStep
              words={words}
              copied={copied}
              phraseSaveMessage={phraseSaveMessage}
              error={error}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              ghostBtnClass="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
              onCopyPhrase={copyPhrase}
              onDownloadPhrase={downloadPhrase}
              onContinue={() => { setQuizRound(0); setError(''); setStep('phraseCheck'); }}
              onSkipPhraseCheck={skipPhraseCheck}
              t={(k: string) => k}
            />
          )}

          {step === 'phraseCheck' && (
            <PhraseCheckStep
              quiz={quiz}
              quizRound={quizRound}
              error={error}
              ghostBtnClass="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
              onAnswer={answerPhraseQuestion}
              onSkip={skipPhraseCheck}
              t={(k: string) => k}
            />
          )}

          {step === 'restoreBackup' && (
            <RestoreBackupStep
              backupFile={backupFile}
              setBackupFile={setBackupFile}
              backupPassphrase={backupPassphrase}
              setBackupPassphrase={setBackupPassphrase}
              error={error}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              onRestore={restoreFromBackupFile}
              t={(k: string) => k}
            />
          )}

          {step === 'security' && (
            <SecurityStep
              pin={pin}
              setPin={setPinValue}
              pinConfirm={pinConfirm}
              setPinConfirm={setPinConfirm}
              error={error}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              ghostBtnClass="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
              onContinue={() => { setError(''); setStep(nextAfterSecurity()); }}
              onSkip={skipSecurity}
              t={(k: string) => k}
            />
          )}

          {step === 'backup' && (
            <BackupStep
              backupPassphrase={backupPassphrase}
              setBackupPassphrase={setBackupPassphrase}
              backupPassphraseConfirm={backupPassphraseConfirm}
              setBackupPassphraseConfirm={setBackupPassphraseConfirm}
              error={error}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              ghostBtnClass="w-full py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/75 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
              onSave={saveOnboardingBackup}
              onSkip={skipBackup}
              t={(k: string) => k}
            />
          )}

          {step === 'done' && (
            <DoneStep
              identity={identity}
              backupCreated={backupCreated}
              error={error}
              primaryBtnClass="w-full py-3 rounded-2xl bg-[var(--nova-accent-color,#ff4e18)] hover:brightness-110 text-[#ffffff] text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              onBackupNow={() => { setError(''); setStep('backup'); }}
              onFinish={finish}
              t={(k: string) => k}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;