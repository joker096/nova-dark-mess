import React from 'react';
import { IconSettings as Settings, IconRefresh as Refresh, IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import type { VideoPlayerState } from './VideoPlayerProps';
import { PLAYBACK_RATES } from './VideoPlayerProps';

interface VideoSettingsProps {
  state: VideoPlayerState;
  setState: React.Dispatch<React.SetStateAction<VideoPlayerState>>;
  setPlaybackRate: (rate: number) => void;
  togglePiP: () => void;
  t: (key: string) => string;
}

export const VideoSettings: React.FC<VideoSettingsProps> = ({
  state,
  setState,
  setPlaybackRate,
  togglePiP,
  t,
}) => {
  if (!state.showSettings) return null;

  return (
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-black/90 rounded-xl p-2 shadow-xl border border-white/10 min-w-[160px] animate-in fade-in zoom-in-95 duration-150" data-settings-menu>
      <div className="px-2 py-1 text-xs text-white/60 uppercase tracking-wide">{t('settings.videoPlayer.speed')}</div>
      {PLAYBACK_RATES.map((rate) => (
        <button
          key={rate}
          onClick={() => { setPlaybackRate(rate); setState(s => ({ ...s, showSettings: false })); }}
          className={`w-full px-3 py-2 text-left text-sm rounded-lg transition-colors ${
            state.playbackRate === rate
              ? 'bg-[var(--nova-accent-color,#ff4e18)] text-white'
              : 'text-white/80 hover:bg-white/10'
          }`}
        >
          {rate}x
        </button>
      ))}
      <div className="border-t border-white/10 my-1" />
      <button
        onClick={togglePiP}
        disabled={!document.pictureInPictureEnabled}
        className="w-full px-3 py-2 text-left text-sm rounded-lg text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <span className="w-4 h-4">🖥️</span>
        {t('settings.videoPlayer.pictureInPicture')}
      </button>
    </div>
  );
};

export default VideoSettings;