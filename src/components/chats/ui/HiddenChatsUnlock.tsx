import React, { useState } from 'react';
import { IconLock as Lock, IconFingerprint as Fingerprint, IconLoader2 as Loader2 } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface HiddenChatsUnlockProps {
  isOpen: boolean;
  onClose: () => void;
  hiddenChatsUnlocked: boolean;
  hasHiddenChats: boolean;
  pinEnabled: boolean;
  isAuthenticating: boolean;
  hiddenUnlockBusy: boolean;
  hiddenPinInput: string;
  setHiddenPinInput: (value: string) => void;
  showHiddenPinPrompt: boolean;
  setShowHiddenPinPrompt: (value: boolean) => void;
  hiddenPinError: boolean;
  setHiddenPinError: (value: boolean) => void;
  onUnlockHiddenChats: () => Promise<void>;
  onUnlockHiddenChatsWithPin: (pin: string) => Promise<boolean>;
  t: TFunction<'translation', undefined>;
}

export const HiddenChatsUnlock: React.FC<HiddenChatsUnlockProps> = ({
  isOpen,
  onClose,
  hiddenChatsUnlocked,
  hasHiddenChats,
  pinEnabled,
  isAuthenticating,
  hiddenUnlockBusy,
  hiddenPinInput,
  setHiddenPinInput,
  showHiddenPinPrompt,
  setShowHiddenPinPrompt,
  hiddenPinError,
  setHiddenPinError,
  onUnlockHiddenChats,
  onUnlockHiddenChatsWithPin,
  t,
}) => {
  if (!isOpen || hiddenChatsUnlocked || !hasHiddenChats) return null;

  const handleBiometricUnlock = async () => {
    if (hiddenUnlockBusy) return;
    await onUnlockHiddenChats();
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hiddenUnlockBusy) return;
    const ok = await onUnlockHiddenChatsWithPin(hiddenPinInput);
    if (ok) {
      setHiddenPinInput("");
      setShowHiddenPinPrompt(false);
    } else {
      setHiddenPinError(true);
      setHiddenPinInput("");
    }
  };

  return (
    <div className="px-4 py-2 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]">
      <div className="flex items-center gap-2">
        <Lock className="w-4 h-4 text-[var(--nova-text-muted)]" />
        <Typography.Label className="text-[var(--nova-text-secondary)]">
          {t('chats.hiddenChatsLocked', { defaultValue: 'Hidden chats are locked' })}
        </Typography.Label>
        <button
          onClick={handleBiometricUnlock}
          className="ml-auto px-3 py-1 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          disabled={isAuthenticating || hiddenUnlockBusy}
        >
          {isAuthenticating || hiddenUnlockBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Fingerprint className="w-3.5 h-3.5" />
          )}
          {t('chats.unlockHidden', { defaultValue: 'Unlock' })}
        </button>
      </div>
      {showHiddenPinPrompt && (
        <form className="mt-2 flex items-center gap-2" onSubmit={handlePinSubmit}>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            value={hiddenPinInput}
            onChange={(event) => {
              setHiddenPinInput(event.target.value.replace(/\D/g, '').slice(0, 6));
              setHiddenPinError(false);
            }}
            placeholder={t('chats.enterPinToUnlock', { defaultValue: 'Enter passcode' })}
            className={`flex-1 px-3 py-1.5 rounded-xl border bg-[var(--nova-surface)] text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none ${
              hiddenPinError
                ? 'border-red-500/70'
                : 'border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)]'
            }`}
            maxLength={6}
            aria-label={t('chats.enterPinToUnlock', { defaultValue: 'Enter passcode' })}
            aria-invalid={hiddenPinError}
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold cursor-pointer disabled:opacity-50"
            disabled={hiddenUnlockBusy || hiddenPinInput.length < 4}
          >
            {t('common.confirm', { defaultValue: 'Confirm' })}
          </button>
        </form>
      )}
      {hiddenPinError && (
        <p className="mt-1 nova-caption text-red-400">
          {t('chats.wrongPin', { defaultValue: 'Wrong passcode' })}
        </p>
      )}
    </div>
  );
};