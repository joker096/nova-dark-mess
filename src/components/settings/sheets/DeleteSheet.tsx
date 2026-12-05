import React, { useState } from 'react';
import { SettingsSheet, HoldToConfirm } from '../settingsPrimitives';
import type { TFunction } from 'i18next';

interface DeleteSheetProps {
  open: boolean;
  onClose: () => void;
  clearDataConfirm: boolean;
  setClearDataConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  clearDataPin: string;
  setClearDataPin: React.Dispatch<React.SetStateAction<string>>;
  onDeleteAccount: () => void;
  t: TFunction<'translation', undefined>;
}

export const DeleteSheet: React.FC<DeleteSheetProps> = ({
  open,
  onClose,
  clearDataConfirm,
  setClearDataConfirm,
  clearDataPin,
  setClearDataPin,
  onDeleteAccount,
  t,
}) => {
  if (!open) return null;

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.deleteAccount')}
      testId="settings-delete-sheet"
    >
      <div className="space-y-3">
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <p className="font-semibold text-red-300">{t('settings.deleteWarning')}</p>
          </div>
          <p className="text-sm text-red-200">{t('settings.deleteWarningDesc')}</p>
        </div>

        {!clearDataConfirm ? (
          <button
            type="button"
            onClick={() => setClearDataConfirm(true)}
            className="w-full py-2 rounded-lg bg-red-500/20 text-red-400 font-semibold text-sm hover:bg-red-500/30 transition"
          >
            {t('settings.deleteAccountBtn')}
          </button>
        ) : (
          <div className="space-y-3">
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.enterPinToConfirm')}</p>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={clearDataPin}
              onChange={(e) => setClearDataPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t('settings.enterPinToConfirm')}
              className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm focus:outline-none focus:border-[var(--nova-accent-color)]"
              maxLength={6}
            />
            <HoldToConfirm
              onConfirm={onDeleteAccount}
              holdDuration={3000}
              buttonText={t('settings.confirmDelete')}
              holdText={t('settings.holdToConfirmDelete')}
              className="w-full"
            />
            <button
              type="button"
              onClick={() => { setClearDataConfirm(false); setClearDataPin(''); }}
              className="w-full py-2 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
            >
              {t('common.cancel')}
            </button>
          </div>
        )}
      </div>
    </SettingsSheet>
  );
};