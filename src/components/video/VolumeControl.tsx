import React from 'react';
import { IconVolume2 as Volume2, IconVolumeOff as VolumeOff } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';

interface VolumeControlProps {
  state: {
    isMuted: boolean;
    volume: number;
  };
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  handleVolumeMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
  isDraggingVolumeRef: React.MutableRefObject<boolean>;
  t: (key: string) => string;
}

export const VolumeControl: React.FC<VolumeControlProps> = ({
  state,
  toggleMute,
  setVolume,
  handleVolumeMouseDown,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  isDraggingVolumeRef,
  t,
}) => {
  const { t } = useLanguage();

  return (
    <div className="relative">
      <button
        onClick={toggleMute}
        aria-label={state.isMuted || state.volume === 0 ? t('settings.videoPlayer.unmute') : t('settings.videoPlayer.mute')}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
      >
        {state.isMuted || state.volume === 0 ? <VolumeOff className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </button>
      <div
        onMouseDown={handleVolumeMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-4 h-24 bg-black/80 rounded-lg flex items-center justify-center px-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 pointer-events-none group"
        role="slider"
        aria-label={t('settings.videoPlayer.volume')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(state.volume * 100)}
      >
        <div className="w-full h-full bg-white/20 rounded-lg relative" style={{ height: '100%' }}>
          <div
            className="absolute bottom-0 left-0 right-0 bg-[var(--nova-accent-color,#ff4e18)] rounded-lg"
            style={{ height: `${state.volume * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default VolumeControl;