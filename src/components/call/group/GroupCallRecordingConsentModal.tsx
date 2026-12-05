import React from 'react';
import { IconClose as Close } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import { COMPOSER_BUTTON } from '../../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface GroupCallRecordingConsentModalProps {
  showRecordingConsent: boolean;
  setShowRecordingConsent: (value: boolean) => void;
  recordingConsent: boolean;
  setRecordingConsent: (value: boolean) => void;
  recordingBusy: boolean;
  recordingError: string;
  onConfirmStartRecording: () => void;
  t: (key: string) => string;
}

export const GroupCallRecordingConsentModal: React.FC<GroupCallRecordingConsentModalProps> = ({
  showRecordingConsent,
  setShowRecordingConsent,
  recordingConsent,
  setRecordingConsent,
  recordingBusy,
  recordingError,
  onConfirmStartRecording,
  t,
}) => {
  if (!showRecordingConsent) return null;

  return (
    <div
      className="absolute inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-recording-consent-title"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-sm rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-5 shadow-lg text-[var(--nova-text-primary)]">
        <div className="flex items-start justify-between gap-4">
          <h2 id="group-recording-consent-title" className="text-lg font-bold">
            {t('call.recordingConsentTitle')}
          </h2>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowRecordingConsent(false);
              setRecordingConsent(false);
            }}
            className={`rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition`}
            title={t('common.cancel')}
            aria-label={t('common.cancel')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-3 text-sm text-white/70">
          {t('call.recordingConsentDescription')}
        </p>
        <label className="mt-4 flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={recordingConsent}
            onChange={(event) => setRecordingConsent(event.target.checked)}
            className="mt-0.5"
          />
          <span>{t('call.recordingConsentCheck')}</span>
        </label>
        {recordingError && (
          <p className="mt-3 text-xs text-red-400" role="alert">{recordingError}</p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowRecordingConsent(false);
              setRecordingConsent(false);
            }}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm transition"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
            }}
            disabled={!recordingConsent || recordingBusy}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm disabled:opacity-40 transition"
          >
            {t('call.record')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupCallRecordingConsentModal;