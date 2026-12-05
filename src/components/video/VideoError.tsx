import React from 'react';
import { IconX as X, IconRefresh as Refresh } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';

interface VideoErrorProps {
  error: Error | null;
  onRetry: () => void;
  t: (key: string) => string;
}

export const VideoError: React.FC<VideoErrorProps> = ({ error, onRetry, t }) => {
  if (!error) return null;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 z-20 p-4 text-white text-center">
      <X className="w-10 h-10 sm:w-11 sm:h-11 text-red-400" />
      <p className="text-sm">{t('settings.videoPlayer.failedToLoad')}</p>
      <p className="text-xs text-white/60 max-w-xs">{error.message}</p>
      <button
        onClick={() => {
          // This will be handled by the parent
        }}
        className="px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-sm"
      >
        {t('settings.videoPlayer.retry')}
      </button>
    </div>
  );
};

export default VideoError;