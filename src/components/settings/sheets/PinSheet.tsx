import React, { useState, useEffect } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { Typography } from '@/lib/ui';
import type { TFunction } from 'i18next';

interface PinSheetProps {
  open: boolean;
  onClose: () => void;
  pinEnabled: boolean;
  pinLength: number;
  setPinLength: (length: number) => void;
  lockOnHide: boolean;
  setLockOnHide: (enabled: boolean) => void;
  isCreatingPin: boolean;
  setIsCreatingPin: (enabled: boolean) => void;
  isRemovingPin: boolean;
  setIsRemovingPin: (enabled: boolean) => void;
  pinInput: string;
  setPinInput: (value: string) => void;
  pinMsg: string | null;
  setPinMsg: (msg: string | null) => void;
  biometricSupported: boolean;
  biometricEnabled: boolean;
  setBiometricEnabled: (enabled: boolean) => void;
  onCreatePin: () => void;
  onRemovePin: () => void;
  onVerifyPin: () => void;
  t: TFunction<'translation', undefined>;
}

export const PinSheet: React.FC<PinSheetProps> = ({
  open,
  onClose,
  pinEnabled,
  pinLength,
  setPinLength,
  lockOnHide,
  setLockOnHide,
  isCreatingPin,
  setIsCreatingPin,
  isRemovingPin,
  setIsRemovingPin,
  pinInput,
  setPinInput,
  pinMsg,
  setPinMsg,
  biometricSupported,
  biometricEnabled,
  setBiometricEnabled,
  onCreatePin,
  onRemovePin,
  onVerifyPin,
  t,
}) => {
  if (!open) return null;

  const [confirmInput, setConfirmInput] = useState('');

  useEffect(() => {
    setPinInput('');
    setConfirmInput('');
  }, [open, setPinInput]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingPin) {
      if (pinInput.length < 4) return;
      if (pinInput !== confirmInput) {
        setPinMsg(t('settings.pinsDoNotMatch'));
        return;
      }
      onCreatePin();
    } else if (isRemovingPin) {
      onVerifyPin();
    }
  };

  return (
    <SettingsSheet
      open={open}
      onClose={() => {
        setPinInput('');
        setConfirmInput('');
        onClose();
      }}
      title={pinEnabled ? t('settings.changePin') : t('settings.setPin')}
      description={pinEnabled ? t('settings.changePinDesc') : t('settings.setPinDesc')}
      testId="settings-pin-sheet"
    >
      <div className="space-y-3">
        {pinMsg && (
          <div className="p-2 rounded-lg bg-red-500/20 text-red-400 text-xs text-center">{pinMsg}</div>
        )}

        {!pinEnabled || isCreatingPin ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, pinLength))}
              placeholder={t('settings.enterNewPin')}
              className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
              maxLength={pinLength}
            />
            {isCreatingPin && (
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value.replace(/\D/g, '').slice(0, pinLength))}
                placeholder={t('settings.confirmNewPin')}
                className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
                maxLength={pinLength}
              />
            )}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => onClose()}
                className="flex-1 py-2 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isCreatingPin && (pinInput.length < 4 || pinInput !== confirmInput) || isRemovingPin && !pinInput}
                className="flex-1 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
              >
                {isCreatingPin ? t('settings.setPinBtn') : t('settings.verifyPinBtn')}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
                <p className="text-xl font-bold text-[var(--nova-text-primary)]">{pinLength}</p>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.pinLength')}</Typography.Caption>
              </div>
              <div className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
                <p className="text-xl font-bold text-[var(--nova-text-primary)]">{lockOnHide ? t('common.on') : t('common.off')}</p>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.lockOnHide')}</Typography.Caption>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <div>
                <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.lockOnHide')}</p>
                <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.lockOnHideDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => setLockOnHide(!lockOnHide)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
                  lockOnHide ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
                }`}
              >
                <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${lockOnHide ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            {biometricSupported && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                <div>
                  <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.biometricUnlock')}</p>
                  <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.biometricUnlockDesc')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBiometricEnabled(!biometricEnabled)}
                  disabled={!pinEnabled}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${
                    biometricEnabled ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${biometricEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-[var(--nova-border)]">
              <button
                type="button"
                onClick={() => { setIsRemovingPin(true); setPinMsg(null); }}
                className="w-full py-2 rounded-lg bg-red-500/20 text-red-400 font-semibold text-sm hover:bg-red-500/30 transition"
              >
                {t('settings.removePin')}
              </button>
            </div>
          </div>
        )}
      </div>
    </SettingsSheet>
  );
};