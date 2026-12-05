import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface RecordingConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  recordingConsent: boolean;
  setRecordingConsent: (value: boolean) => void;
  recordingError: string;
  setRecordingError: (value: string) => void;
  onStartRecording: () => void;
  t: TFunction<'translation', undefined>;
}

export const RecordingConsentModal: React.FC<RecordingConsentModalProps> = ({
  isOpen,
  onClose,
  recordingConsent,
  setRecordingConsent,
  recordingError,
  setRecordingError,
  onStartRecording,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-recording-consent-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[var(--nova-border-color)] bg-[var(--nova-canvas)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id="call-recording-consent-title" className="text-lg font-bold">
            {t('videoCall.recordingConsentTitle')}
          </h2>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0"
            title={t('common.cancel')}
          >
            <span className="w-4 h-4">✕</span>
          </button>
        </div>
        <p className="mt-3 text-sm text-[var(--nova-text-secondary)]">
          {t('videoCall.recordingConsentDescription')}
        </p>
        <label className="mt-4 flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={recordingConsent}
            onChange={(event) => {
              setRecordingError('');
            }}
            className="mt-0.5"
          />
          <span>{t('videoCall.recordingConsentCheck')}</span>
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-[var(--nova-overlay-medium)] text-sm"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={() => {
              onStartRecording();
            }}
            disabled={!recordingConsent}
            className="px-4 py-2 rounded-lg bg-red-600 text-[var(--nova-text-primary)] text-sm disabled:opacity-40"
          >
            {t('videoCall.record')}
          </button>
        </div>
      </div>
    </div>
  );
};