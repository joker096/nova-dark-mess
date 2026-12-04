import React, { useState, useCallback, useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
import {
  IconSettings as Cog,
  IconX as X,
  IconCheck as Check,
  IconLoader2 as Loader2,
  IconMicrophone as Mic,
  IconTypography as TextIcon,
  IconCopy as Copy,
  IconDownload as Download,
  IconWorld as Languages,
} from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { transcribeVoiceMessage, TranscriptionResult, isTranscriptionAvailable, WHISPER_MODELS } from '../lib/voice/voiceTranscription';

export interface VoiceTranscriptionHandle {
  transcribe: (audioBlob: Blob) => Promise<TranscriptionResult>;
  cancel: () => void;
}

export interface VoiceTranscriptionProps {
  audioUrl: string;
  onTranscriptionComplete?: (result: TranscriptionResult) => void;
  onClose?: () => void;
  autoTranscribe?: boolean;
}

const SUPPORTED_LANGUAGES = [
  { code: 'auto', name: 'Auto-detect' },
  { code: 'en', name: 'English' },
  { code: 'ru', name: 'Русский' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
];

export const VoiceTranscription = forwardRef<VoiceTranscriptionHandle, VoiceTranscriptionProps>(
  ({ audioUrl, onTranscriptionComplete, onClose, autoTranscribe = false }, ref) => {
    const { t } = useLanguage();
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [result, setResult] = useState<TranscriptionResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [language, setLanguage] = useState('auto');
    const [model, setModel] = useState('tiny');
    const [progress, setProgress] = useState(0);
    const [showSettings, setShowSettings] = useState(false);
    const abortControllerRef = useRef<AbortController | null>(null);

    useImperativeHandle(ref, () => ({
      transcribe: handleTranscribe,
      cancel: handleCancel,
    }), []);

    useEffect(() => {
      if (autoTranscribe && audioUrl) {
        handleTranscribeFromUrl(audioUrl);
      }
    }, [audioUrl, autoTranscribe]);

    const handleTranscribeFromUrl = useCallback(async (url: string) => {
      try {
        const response = await fetch(url);
        const blob = await response.blob();
        await handleTranscribe(blob);
      } catch (err) {
        setError(t('voiceTranscription.fetchFailed'));
      }
    }, [t]);

    const handleTranscribe = useCallback(async (audioBlob: Blob): Promise<TranscriptionResult> => {
      setIsTranscribing(true);
      setError(null);
      setProgress(0);
      abortControllerRef.current = new AbortController();

      try {
        const progressInterval = setInterval(() => {
          setProgress((p) => Math.min(p + 5, 90));
        }, 200);

        const transcription = await transcribeVoiceMessage(audioBlob, { language, model });

        clearInterval(progressInterval);
        setProgress(100);

        setResult(transcription);
        onTranscriptionComplete?.(transcription);
        return transcription;
      } catch (err) {
        const errorResult: TranscriptionResult = {
          text: '',
          language,
          duration: 0,
        };
        setError(err instanceof Error ? err.message : t('voiceTranscription.error'));
        return errorResult;
      } finally {
        setIsTranscribing(false);
        setTimeout(() => setProgress(0), 500);
      }
    }, [language, model, t, onTranscriptionComplete]);

    const handleCancel = useCallback(() => {
      abortControllerRef.current?.abort();
      setIsTranscribing(false);
      setProgress(0);
    }, []);

    const handleCopy = useCallback(async () => {
      if (result?.text) {
        await navigator.clipboard.writeText(result.text);
      }
    }, [result]);

    const handleDownload = useCallback(() => {
      if (result?.text) {
        const blob = new Blob([result.text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcription_${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
      }
    }, [result]);

    const available = isTranscriptionAvailable();

    return (
      <div className="bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-color)] rounded-2xl shadow-2xl overflow-hidden max-w-md w-full mx-4 animate-in slide-in-from-bottom-2 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-color)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--nova-accent-color)]" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--nova-text-primary)]">{t('voiceTranscription.title')}</h3>
              <p className="text-xs text-[var(--nova-text-muted)]">{t('voiceTranscription.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
              aria-label={t('voiceTranscription.settings')}
            >
              <Cog className="w-4 h-4" />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {showSettings && (
          <div className="p-4 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]/50 space-y-4">
            <div>
              <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('voiceTranscription.language')}</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>{lang.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('voiceTranscription.model')}</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
              >
                {WHISPER_MODELS.map((m) => (
                  <option key={m.name} value={m.name}>{m.name} ({m.size})</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="p-4 space-y-4">
          {!result && !isTranscribing && !error && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-[var(--nova-overlay-weak)] flex items-center justify-center mx-auto mb-4">
                <Mic className="w-10 h-10 sm:w-11 sm:h-11 text-[var(--nova-text-muted)]" />
              </div>
              <p className="text-[var(--nova-text-secondary)]">{t('voiceTranscription.readyToTranscribe')}</p>
              <p className="text-xs text-[var(--nova-text-muted)] mt-1">{t('voiceTranscription.clickToStart')}</p>
              {!available && (
                <p className="nova-caption text-amber-400 mt-2">{t('voiceTranscription.fallbackMode')}</p>
              )}
            </div>
          )}

          {isTranscribing && (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full border-4 border-[var(--nova-border-color)] border-t-[var(--nova-accent-color)] animate-spin" />
                <span className="text-[var(--nova-text-primary)] font-medium">{t('voiceTranscription.transcribing')}</span>
              </div>
              <div className="h-2 bg-[var(--nova-overlay-weak)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--nova-accent-color)] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-[var(--nova-text-muted)] text-center">{progress}%</p>
              <button
                onClick={handleCancel}
                className="w-full px-4 py-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-950/70 text-sm mx-auto max-w-xs"
              >
                {t('voiceTranscription.cancel')}
              </button>
            </div>
          )}

          {error && !result && (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-red-950/30 flex items-center justify-center mx-auto mb-3 border border-red-500/30">
                <X className="w-6 h-6 text-red-400" />
              </div>
              <p className="text-red-400">{error}</p>
              <button
                onClick={() => handleTranscribeFromUrl(audioUrl)}
                className="mt-3 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] hover:brightness-110 text-white text-sm"
              >
                {t('common.retry')}
              </button>
            </div>
          )}

          {result && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="bg-[var(--nova-surface-raised)]/50 rounded-xl p-3 border border-[var(--nova-border-subtle)]">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <TextIcon className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
                  <p className="text-[var(--nova-text-primary)] text-sm leading-relaxed flex-1">{result.text}</p>
                </div>
                <div className="flex items-center gap-2 nova-caption text-[var(--nova-text-muted)]">
                  {result.language && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--nova-overlay-weak)]">
                      <Languages className="w-3 h-3" />
                      {result.language.toUpperCase()}
                    </span>
                  )}
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--nova-overlay-weak)]">
                    <span>{Math.round(result.duration / 1000)}s</span>
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition text-sm"
                >
                  <Copy className="w-4 h-4" />
                  <span>{t('voiceTranscription.copy')}</span>
                </button>
                <button
                  onClick={handleDownload}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition text-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('voiceTranscription.download')}</span>
                </button>
                {onTranscriptionComplete && (
                  <button
                    onClick={() => {
                      onTranscriptionComplete(result!);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] hover:brightness-110 text-white text-sm"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t('voiceTranscription.useText')}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);

VoiceTranscription.displayName = 'VoiceTranscription';

export default VoiceTranscription;