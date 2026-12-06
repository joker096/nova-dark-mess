import React, { useState } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { LazyMedia } from '@/components/LazyMedia';
import type { TFunction } from 'i18next';

interface TwoFactorSheetProps {
  open: boolean;
  onClose: () => void;
  is2FAEnabled: boolean;
  totpSecret: string | null;
  show2FASetup: boolean;
  setShow2FASetup: React.Dispatch<React.SetStateAction<boolean>>;
  otpInput: string;
  setOtpInput: React.Dispatch<React.SetStateAction<string>>;
  otpMsg: string | null;
  onEnable2FA: () => void;
  onDisable2FA: () => void;
  t: TFunction<'translation', undefined>;
}

export const TwoFactorSheet: React.FC<TwoFactorSheetProps> = ({
  open,
  onClose,
  is2FAEnabled,
  totpSecret,
  show2FASetup,
  setShow2FASetup,
  otpInput,
  setOtpInput,
  otpMsg,
  onEnable2FA,
  onDisable2FA,
  t,
}) => {
  if (!open) return null;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.twoFactorAuth')}
      testId="settings-2fa-sheet"
    >
      <div className="space-y-3">
        {!is2FAEnabled ? (
          <div className="p-4 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] mx-auto mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </div>
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.enable2FA')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)] mt-1">{t('settings.enable2FADesc')}</p>
            <button
              type="button"
              onClick={() => { setShow2FASetup(true); onEnable2FA(); }}
              className="w-full mt-3 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm"
            >
              {t('settings.enable2FABtn')}
            </button>
          </div>
        ) : (
          <>
            {show2FASetup && totpSecret && (
              <div className="p-4 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30 space-y-3">
                <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.2FASetupComplete')}</p>
                <p className="nova-caption text-[var(--nova-text-secondary)]">{t('settings.saveSecretKey')}</p>
                <div className="p-3 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] font-mono text-sm text-[var(--nova-text-primary)] text-center break-all">{totpSecret}</div>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(totpSecret)}
                  className="w-full py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm"
                >
                  {t('common.copy')}
                </button>
                <form className="space-y-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={t('settings.enterOTP')}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm"
                    maxLength={6}
                  />
                  {otpMsg && <p className="text-red-400 text-xs text-center">{otpMsg}</p>}
                  <button
                    type="submit"
                    onClick={(e) => { e.preventDefault(); if (otpInput.length === 6) { setShow2FASetup(false); } }}
                    className="w-full py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm"
                  >
                    {t('settings.verifyAndEnable')}
                  </button>
                </form>
              </div>
            )}

            <div className="pt-2 border-t border-[var(--nova-border)]">
              <button
                type="button"
                onClick={onDisable2FA}
                className="w-full py-2 rounded-lg bg-red-500/20 text-red-400 font-semibold text-sm hover:bg-red-500/30 transition"
              >
                {t('settings.disable2FA')}
              </button>
            </div>
          </>
        )}
      </div>
    </SettingsSheet>
  );
};