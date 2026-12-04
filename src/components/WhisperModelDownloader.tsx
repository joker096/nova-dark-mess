import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { IconDownload as Download, IconCheck as Check, IconX as X, IconTrash as Trash, IconRefresh as Refresh, IconInfoCircle as InfoCircle, IconAlertTriangle as AlertTriangle } from '@tabler/icons-react';
import { Typography } from '../lib/ui';
import { WHISPER_MODELS, type WhisperModel } from '../lib/voice/voiceTranscription';
import {
  downloadModel,
  deleteModel,
  getAllModelsStatus,
  formatBytes,
  ModelDownloadProgress,
  type ModelDownloadProgress as ModelDownloadProgressType,
} from '../lib/voice/modelDownloader';

export const WhisperModelDownloader: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();
  const [modelsStatus, setModelsStatus] = useState<Map<string, { isDownloaded: boolean; size: number }>>(new Map());
  const [downloadingModel, setDownloadingModel] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<ModelDownloadProgressType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    const status = await getAllModelsStatus();
    setModelsStatus(status);
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const handleDownload = async (model: WhisperModel) => {
    setError(null);
    setDownloadingModel(model.name);
    setDownloadProgress(null);

    try {
      await downloadModel(model.name, (progress) => {
        setDownloadProgress(progress);
      });
      await refreshStatus();
      setDownloadingModel(null);
      setDownloadProgress(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('modelDownloader.downloadFailed'));
      setDownloadingModel(null);
      setDownloadProgress(null);
    }
  };

  const handleDelete = async (modelName: string) => {
    try {
      await deleteModel(modelName);
      await refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('modelDownloader.deleteFailed'));
    }
  };

  const handleRetry = (model: WhisperModel) => {
    handleDownload(model);
  };

  return (
    <div className="bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-color)] rounded-2xl shadow-2xl overflow-hidden max-w-md w-full mx-4 animate-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-color)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center">
            <Download className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <div>
            <h3 className="font-semibold text-[var(--nova-text-primary)]">{t('modelDownloader.title')}</h3>
            <p className="text-xs text-[var(--nova-text-muted)]">{t('modelDownloader.subtitle')}</p>
          </div>
        </div>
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

      {error && (
        <div className="mx-4 mt-3 p-3 rounded-lg bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-red-400">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium">{error}</p>
            <button
              onClick={() => setError(null)}
              className="mt-1 text-xs text-red-300 hover:text-red-200 underline"
            >
              {t('common.dismiss')}
            </button>
          </div>
        </div>
      )}

      <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
        {WHISPER_MODELS.map((model) => {
          const status = modelsStatus.get(model.name) || { isDownloaded: false, size: 0 };
          const isDownloading = downloadingModel === model.name;
          const progress = downloadProgress?.modelName === model.name ? downloadProgress : null;

          return (
            <div
              key={model.name}
              className={`p-3 rounded-xl border transition ${isDownloading ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/5' : 'border-[var(--nova-border-subtle)]'} ${status.isDownloaded ? 'bg-emerald-500/5' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Typography.Label className="font-medium truncate">{model.name} ({model.size})</Typography.Label>
                    {status.isDownloaded && (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <Typography.Caption className="text-[var(--nova-text-muted)] mt-1 flex flex-wrap gap-2">
                    <span>{t('modelDownloader.languages', { count: model.languages.length })}</span>
                    {status.isDownloaded && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        <Check className="w-3 h-3" />
                        {t('modelDownloader.downloaded')}
                      </span>
                    )}
                    {status.size > 0 && !status.isDownloaded && (
                      <span className="text-amber-400">{t('modelDownloader.partial', { size: formatBytes(status.size) })}</span>
                    )}
                  </Typography.Caption>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isDownloading && progress && (
                    <div className="w-32 mr-2">
                      <div className="h-2 bg-[var(--nova-overlay-weak)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--nova-accent-color)] transition-all duration-300"
                          style={{ width: `${progress.percentage}%` }}
                        />
                      </div>
                      <Typography.Caption className="text-[var(--nova-text-muted)] text-right mt-1">
                        {progress.percentage}%
                      </Typography.Caption>
                    </div>
                  )}

                  {status.isDownloaded ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(model.name)}
                      className="p-2 rounded-lg hover:bg-red-950/30 border border-red-500/30 text-red-400 hover:bg-red-950/50 text-sm transition"
                      aria-label={t('modelDownloader.delete', { model: model.name })}
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDownload(model)}
                      disabled={isDownloading}
                      className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-medium transition ${
                        isDownloading
                          ? 'bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] cursor-not-allowed'
                          : 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] hover:brightness-110'
                      }`}
                    >
                      {isDownloading ? t('modelDownloader.downloading') : t('modelDownloader.download')}
                    </button>
                  )}
                </div>
              </div>

              {progress && progress.status === 'error' && (
                <div className="mt-2 p-2 rounded-lg bg-red-950/30 border border-red-500/30 flex items-center gap-2 text-red-400 text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{progress.error}</span>
                  <button
                    type="button"
                    onClick={() => handleRetry({ ...model, name: progress.modelName })}
                    className="px-2 py-1 rounded bg-red-950/50 hover:bg-red-950/70 text-xs"
                  >
                    {t('common.retry')}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-[var(--nova-border-color)]">
        <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20">
          <InfoCircle className="w-5 h-5 shrink-0 mt-0.5 text-[var(--nova-accent-color)]" />
          <div className="flex-1">
            <Typography.Label className="text-[var(--nova-accent-color)]">{t('modelDownloader.infoTitle')}</Typography.Label>
            <Typography.Caption className="text-[var(--nova-text-muted)] mt-1">
              {t('modelDownloader.infoDesc')}
            </Typography.Caption>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhisperModelDownloader;