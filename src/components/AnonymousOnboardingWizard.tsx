import React, { useMemo, useState, useCallback } from 'react';
import { IconArrowLeft as ArrowLeft, IconArrowRight as ArrowRight, IconCheck as Check, IconCopy as Copy, IconDownload as Download, IconKey as KeyRound, IconShieldCheck as ShieldCheck, IconSparkles as Sparkles, IconUserCircle as UserCircle, IconLock as Lock, IconLockOpen as Unlock, IconEye as Eye, IconEyeOff as EyeOff, IconAlertTriangle as AlertTriangle } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';
import { completeOnboarding, type OnboardingPath } from '../lib/onboarding';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { copyTextToClipboard, saveTextFile, type TextSaveOutcome } from '../lib/ui/download';
import { Typography } from '../lib/ui';

type Step = 'welcome' | 'phrase' | 'phraseCheck' | 'pin' | 'done';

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

export const AnonymousOnboardingWizard: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const {
    identity,
    restoreIdentityFromMnemonic,
    setPin,
    setPinLength,
    exportEncryptedBackup,
  } = useSecurity();

  const [step, setStep] = useState<Step>('welcome');
  const [phraseInput, setPhraseInput] = useState('');
  const [pin, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinLength, setPinLengthState] = useState(6);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [phraseSaveNotice, setPhraseSaveNotice] = useState<{
    outcome: TextSaveOutcome;
    copied: boolean;
  } | null>(null);
  const [quizRound, setQuizRound] = useState(0);
  const [skipPin, setSkipPin] = useState(false);

  const words = useMemo(
    () => (identity?.mnemonic ? identity.mnemonic.split(' ') : []),
    [identity],
  );
  const quiz = useMemo(() => buildPhraseQuiz(identity?.mnemonic), [identity?.mnemonic]);

  const sequence: Step[] = ['welcome', 'phrase', 'phraseCheck', 'pin', 'done'];
  const stepIndex = sequence.indexOf(step) + 1;

  const goBack = () => {
    setError('');
    switch (step) {
      case 'phrase':
        setStep('welcome');
        break;
      case 'phraseCheck':
        setStep('phrase');
        break;
      case 'pin':
        setStep('phraseCheck');
        break;
    }
  };

  const goNext = async (selectedOption?: string) => {
    setError('');
    switch (step) {
      case 'welcome':
        setStep('phrase');
        break;
      case 'phrase':
        if (!showMnemonic) {
          setShowMnemonic(true);
          return;
        }
        setStep('phraseCheck');
        break;
      case 'phraseCheck': {
        if (quiz.length === 0) {
          setStep('pin');
          return;
        }
        const currentQuestion = quiz[quizRound];
        // A quiz option is passed in directly: reading phraseInput here would
        // see the value from before the click's setPhraseInput landed, and the
        // first click always failed with "Please select a word".
        const selected = (selectedOption ?? phraseInput).trim().toLowerCase();
        if (!selected) {
          setError(t('onboarding.phraseCheck.required', { defaultValue: 'Please select a word' }));
          return;
        }
        if (selected !== currentQuestion.correct.toLowerCase()) {
          setError(t('onboarding.phraseCheck.wrong', { defaultValue: 'Incorrect word. Please try again.' }));
          return;
        }
        if (quizRound >= quiz.length - 1) {
          setStep('pin');
        } else {
          setQuizRound((r) => r + 1);
          setPhraseInput('');
        }
        break;
      }
      case 'pin':
        if (skipPin || !pin) {
          await finish();
          return;
        }
        if (pin.length < pinLength) {
          setError(t('onboarding.pin.tooShort', { defaultValue: 'PIN must be at least {length} digits', length: pinLength }));
          return;
        }
        if (pin !== pinConfirm) {
          setError(t('onboarding.pin.mismatch', { defaultValue: 'PINs do not match' }));
          return;
        }
        try {
          setBusy(true);
          await setPin(pin);
          await finish();
        } catch (err) {
          setError(t('onboarding.pin.error', { defaultValue: 'Failed to set PIN' }));
        } finally {
          setBusy(false);
        }
        break;
      case 'done':
        finish();
        break;
    }
  };

  const finish = async () => {
    completeOnboarding('create');
    onDone();
  };

  const copyMnemonic = async () => {
    if (!identity?.mnemonic) return;
    const copied = await copyTextToClipboard(identity.mnemonic);
    const outcome: TextSaveOutcome = copied ? 'saved' : 'failed';
    setPhraseSaveNotice({ outcome, copied: true });
    setTimeout(() => setPhraseSaveNotice(null), 3000);
  };

  const saveMnemonicFile = async () => {
    if (!identity?.mnemonic) return;
    const outcome = await saveTextFile(identity.mnemonic, 'nova-recovery-phrase.txt');
    setPhraseSaveNotice({ outcome, copied: false });
    setTimeout(() => setPhraseSaveNotice(null), 3000);
  };

  const handleMnemonicInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPhraseInput(e.target.value);
  };

  const handleMnemonicPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').trim();
    setPhraseInput(text);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--nova-surface-overlay)] backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg animate-in slide-in-from-bottom-4 duration-300">
        {/* Progress indicator */}
        {step !== 'welcome' && step !== 'done' && (
          <div className="px-6 py-4 border-b border-[var(--nova-border-subtle)]">
            <div className="flex items-center gap-2">
              {sequence.slice(0, -1).map((s, i) => (
                <React.Fragment key={s}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    i + 1 < stepIndex
                      ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                      : i + 1 === stepIndex
                        ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/30'
                        : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]'
                  }`}>
                    {i + 1 < stepIndex ? <Check className="w-4 h-4" /> : <span>{i + 1}</span>}
                  </div>
                  {i < sequence.length - 2 && (
                    <div className={`flex-1 h-1 mx-2 rounded transition-colors ${
                      i + 1 < stepIndex ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-border-subtle)]'
                    }`} />
                  )}
                </React.Fragment>
              ))}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                stepIndex === sequence.length
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                  : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]'
              }`}>
                <Check className="w-4 h-4" />
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* WELCOME */}
          {step === 'welcome' && (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center mx-auto">
                <Sparkles className="w-8 h-8 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Title as="h1" id="onboarding-title" className="text-2xl">
                  {t('onboarding.welcome.title', { defaultValue: 'Welcome to Nova' })}
                </Typography.Title>
                <Typography.Body className="text-[var(--nova-text-muted)] mt-2">
                  {t('onboarding.welcome.subtitle', { defaultValue: 'A truly anonymous, encrypted messenger. No phone number. No email. No tracking.' })}
                </Typography.Body>
              </div>
              <div className="space-y-3 pt-4">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-left">
                  <ShieldCheck className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
                  <div>
                    <Typography.Label className="font-medium">{t('onboarding.welcome.feature1.title', { defaultValue: 'Anonymous identity' })}</Typography.Label>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{t('onboarding.welcome.feature1.desc', { defaultValue: 'Ed25519 keypair generated on your device. No server knows who you are.' })}</Typography.Caption>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-left">
                  <KeyRound className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
                  <div>
                    <Typography.Label className="font-medium">{t('onboarding.welcome.feature2.title', { defaultValue: 'End-to-end encryption' })}</Typography.Label>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{t('onboarding.welcome.feature2.desc', { defaultValue: 'Double Ratchet + X3DH. Messages are encrypted before they leave your device.' })}</Typography.Caption>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-left">
                  <Lock className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
                  <div>
                    <Typography.Label className="font-medium">{t('onboarding.welcome.feature3.title', { defaultValue: 'On-device transcription' })}</Typography.Label>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{t('onboarding.welcome.feature3.desc', { defaultValue: 'Voice notes transcribed locally with Whisper.cpp. No cloud, no logs.' })}</Typography.Caption>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PHRASE */}
          {step === 'phrase' && (
            <div className="space-y-6">
              <div>
                <Typography.Title as="h2" className="text-xl">{t('onboarding.phrase.title', { defaultValue: 'Your Recovery Phrase' })}</Typography.Title>
                <Typography.Body className="text-[var(--nova-text-muted)] mt-1">
                  {t('onboarding.phrase.subtitle', { defaultValue: 'This 24-word phrase is the only way to recover your identity. Write it down and store it safely. No one can reset it for you.' })}
                </Typography.Body>
              </div>

              {!showMnemonic ? (
                <button
                  type="button"
                  onClick={() => setShowMnemonic(true)}
                  className="w-full py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition"
                >
                  {t('onboarding.phrase.show', { defaultValue: 'Show my recovery phrase' })}
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Typography.Label>{t('onboarding.phrase.words', { defaultValue: '24 words' })}</Typography.Label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={copyMnemonic}
                          className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                          aria-label={t('onboarding.phrase.copy', { defaultValue: 'Copy phrase' })}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={saveMnemonicFile}
                          className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                          aria-label={t('onboarding.phrase.save', { defaultValue: 'Save to file' })}
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMnemonic(!showMnemonic)}
                          className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                          aria-label={showMnemonic ? t('common.hide') : t('common.show')}
                        >
                          {showMnemonic ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono text-sm">
                      {words.map((word, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 p-2 rounded-lg bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]"
                        >
                          <span className="w-6 text-[var(--nova-text-muted)] text-right">{i + 1}.</span>
                          <span className="flex-1 truncate">{word}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <Typography.Label className="font-medium">{t('onboarding.phrase.warning', { defaultValue: 'Important' })}</Typography.Label>
                      <Typography.Caption>
                        {t('onboarding.phrase.warningDesc', { defaultValue: 'Anyone with this phrase controls your identity. Never share it. Never screenshot it. Store it offline.' })}
                      </Typography.Caption>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('phraseCheck')}
                    disabled={!showMnemonic}
                    className="w-full py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
                  >
                    {t('onboarding.phrase.continue', { defaultValue: 'I have written it down — continue' })}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PHRASE CHECK */}
          {step === 'phraseCheck' && (
            <div className="space-y-6">
              <div>
                <Typography.Title as="h2" className="text-xl">{t('onboarding.phraseCheck.title', { defaultValue: 'Verify your phrase' })}</Typography.Title>
                <Typography.Body className="text-[var(--nova-text-muted)] mt-1">
                  {t('onboarding.phraseCheck.subtitle', { defaultValue: 'Select the word at position {{position}}', position: quiz[quizRound]?.index + 1 || 1 })}
                </Typography.Body>
              </div>

              {quiz.length > 0 ? (
                <div className="space-y-4">
                  <div className="bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] rounded-xl p-4">
                    <div className="flex flex-wrap gap-2">
                      {quiz[quizRound]?.options.map((option, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setPhraseInput(option);
                            void goNext(option);
                          }}
                          className="flex-1 min-w-[80px] py-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] font-medium hover:border-[var(--nova-accent-color)]/50 hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.98] transition"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep('pin')}
                  className="w-full py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition"
                >
                  {t('common.continue', { defaultValue: 'Continue' })}
                </button>
              )}
            </div>
          )}

          {/* PIN */}
          {step === 'pin' && (
            <div className="space-y-6">
              <div>
                <Typography.Title as="h2" className="text-xl">{t('onboarding.pin.title', { defaultValue: 'App Lock' })}</Typography.Title>
                <Typography.Body className="text-[var(--nova-text-muted)] mt-1">
                  {t('onboarding.pin.subtitle', { defaultValue: 'Add a PIN to lock the app. You can skip this and enable it later in Settings.' })}
                </Typography.Body>
              </div>

              {!skipPin && (
                <div className="space-y-4">
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="pinLength"
                        value="4"
                        checked={pinLength === 4}
                        onChange={() => setPinLengthState(4)}
                        className="w-4 h-4 accent-[var(--nova-accent-color)]"
                      />
                      <Typography.Body>{t('onboarding.pin.length4', { defaultValue: '4 digits' })}</Typography.Body>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer mt-2">
                      <input
                        type="radio"
                        name="pinLength"
                        value="6"
                        checked={pinLength === 6}
                        onChange={() => setPinLengthState(6)}
                        className="w-4 h-4 accent-[var(--nova-accent-color)]"
                      />
                      <Typography.Body>{t('onboarding.pin.length6', { defaultValue: '6 digits (more secure)' })}</Typography.Body>
                    </label>
                  </div>

                  <div className="space-y-3">
                    <label htmlFor="pin" className="block text-sm font-medium text-[var(--nova-text-secondary)]">
                      {t('onboarding.pin.enter', { defaultValue: 'Enter PIN' })}
                    </label>
                    <input
                      id="pin"
                      type="password"
                      inputMode="numeric"
                      value={pin}
                      onChange={(e) => setPinValue(e.target.value)}
                      maxLength={pinLength}
                      className="w-full px-4 py-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] focus:outline-none text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] text-2xl tracking-widest font-mono"
                      placeholder="••••"
                      autoFocus
                    />
                  </div>

                  <div className="space-y-3">
                    <label htmlFor="pinConfirm" className="block text-sm font-medium text-[var(--nova-text-secondary)]">
                      {t('onboarding.pin.confirm', { defaultValue: 'Confirm PIN' })}
                    </label>
                    <input
                      id="pinConfirm"
                      type="password"
                      inputMode="numeric"
                      value={pinConfirm}
                      onChange={(e) => setPinConfirm(e.target.value)}
                      maxLength={pinLength}
                      className="w-full px-4 py-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] focus:outline-none text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] text-2xl tracking-widest font-mono"
                      placeholder="••••"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-[var(--nova-border-subtle)] hover:border-[var(--nova-accent-color)]/50 hover:bg-[var(--nova-accent-color)]/5 transition">
                  <input
                    type="checkbox"
                    checked={skipPin}
                    onChange={(e) => setSkipPin(e.target.checked)}
                    className="w-5 h-5 accent-[var(--nova-accent-color)]"
                  />
                  <div className="flex-1 text-left">
                    <Typography.Label className="font-medium">{t('onboarding.pin.skip', { defaultValue: 'Skip PIN for now' })}</Typography.Label>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{t('onboarding.pin.skipDesc', { defaultValue: 'You can enable it later in Settings → Security' })}</Typography.Caption>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* DONE */}
          {step === 'done' && (
            <div className="text-center space-y-6 py-4">
              <div className="w-20 h-20 rounded-full bg-[var(--nova-accent-color)]/15 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-10 h-10 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Title as="h1" className="text-2xl">{t('onboarding.done.title', { defaultValue: 'You are ready' })}</Typography.Title>
                <Typography.Body className="text-[var(--nova-text-muted)] mt-2">
                  {t('onboarding.done.subtitle', { defaultValue: 'Your anonymous identity is created. Start messaging securely.' })}
                </Typography.Body>
              </div>
              <div className="space-y-3 pt-4">
                <div className="flex items-center justify-center gap-3 p-3 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)]">
                  <UserCircle className="w-5 h-5 text-[var(--nova-accent-color)]" />
                  <div className="text-left">
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{t('onboarding.done.fingerprint', { defaultValue: 'Your fingerprint' })}</Typography.Caption>
                    <Typography.Body className="font-mono text-xs break-all">{identity?.fingerprint}</Typography.Body>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ERROR */}
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm" role="alert">
              {error}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="px-6 py-4 border-t border-[var(--nova-border-subtle)] flex items-center justify-between gap-3">
          {step !== 'welcome' && step !== 'done' && (
            <button
              type="button"
              onClick={goBack}
              disabled={busy}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('common.back', { defaultValue: 'Back' })}</span>
            </button>
          )}
          {step !== 'done' && (
            <button
              type="button"
              onClick={() => void goNext()}
              disabled={busy}
              className="ml-auto flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
            >
              <span>{step === 'phrase' && !showMnemonic ? t('onboarding.phrase.show', { defaultValue: 'Show my recovery phrase' }) : t('common.continue', { defaultValue: 'Continue' })}</span>
              {busy ? (
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
            </button>
          )}
          {step === 'done' && (
            <button
              type="button"
              onClick={finish}
              className="ml-auto w-full py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition"
            >
              {t('onboarding.done.start', { defaultValue: 'Start messaging' })}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnonymousOnboardingWizard;