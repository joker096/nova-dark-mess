import React from 'react';
import {
  IconCirclePlay as Play,
  IconCirclePause as Pause,
  IconVolume2 as Volume2,
  IconVolumeOff as VolumeOff,
  IconMaximize as Maximize,
  IconMinimize as Minimize,
  IconSettings as Settings,
  IconPictureInPicture as PictureInPicture,
  IconPlayerSkipBack as SkipBack,
  IconPlayerSkipForward as SkipForward,
  IconLoader as Loader,
} from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { VideoProgressBar } from './VideoProgressBar';
import type { VideoPlayerState } from './VideoPlayerProps';
import { SEEK_STEP } from './VideoPlayerProps';

interface VideoControlsProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  containerRef: React.RefObject<HTMLDivElement>;
  state: any;
  videoRef: React.RefObject<HTMLVideoElement>;
  containerRef: React.RefObject<HTMLDivElement>;
  controlsTimeoutRef: React.MutableRefObject<ReturnType<typeof setTimeout> | undefined>;
  rafRef: React.MutableRefObject<number | undefined>;
  isDraggingProgressRef: React.MutableRefObject<boolean>;
  isDraggingVolumeRef: React.MutableRefObject<boolean>;
  wasPlayingBeforeDragRef: React.MutableRefObject<boolean>;
  pipRef: React.MutableRefObject<Promise<PictureInPictureWindow> | null>;
  onTimeUpdate: () => void;
  onEnded: () => void;
  onError: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onPlay: () => void;
  onPause: () => void;
  handleTimeUpdate: () => void;
  handleProgress: () => void;
  handleLoadedMetadata: () => void;
  handleWaiting: () => void;
  handleCanPlay: () => void;
  handleEnded: () => void;
  handlePlay: () => void;
  handlePause: () => void;
  handleVolumeChange: () => void;
  handleRateChange: () => void;
  handleFullscreenChange: () => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  handleError: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  togglePlay: () => void;
  handleTimeUpdate: () => void;
  handleProgress: () => void;
  handleLoadedMetadata: () => void;
  handleWaiting: () => void;
  handleCanPlay: () => void;
  handleEnded: () => void;
  handlePlay: () => void;
  handlePause: () => void;
  handleVolumeChange: () => void;
  handleRateChange: () => void;
  handleFullscreenChange: () => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  handleError: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  togglePlay: () => void;
  handleTimeUpdate: () => void;
  handleProgress: () => void;
  handleLoadedMetadata: () => void;
  handleWaiting: () => void;
  handleCanPlay: () => void;
  handleEnded: () => void;
  handlePlay: () => void;
  handlePause: () => void;
  handleVolumeChange: () => void;
  handleRateChange: () => void;
  handleFullscreenChange: () => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  toggleFullscreen: () => void;
  togglePiP: () => void;
  setPlaybackRate: (rate: number) => void;
  _seekTo: (time: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  handleProgressMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleVolumeMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleDoubleClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  showControls: () => void;
  hideControls: () => void;
  toggleFullscreen: () => void;
  togglePiP: () => void;
  setPlaybackRate: (rate: number) => void;
  _seekTo: (time: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  handleProgressMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleVolumeMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleDoubleClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  showControls: () => void;
  hideControls: () => void;
  toggleFullscreen: () => void;
  togglePiP: () => void;
  setPlaybackRate: (rate: number) => void;
  _seekTo: (time: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

export const VideoControls: React.FC<VideoControlsProps> = ({
  videoRef,
  containerRef,
  state,
  videoRef,
  containerRef,
  controlsTimeoutRef,
  rafRef,
  isDraggingProgressRef,
  isDraggingVolumeRef,
  wasPlayingBeforeDragRef,
  pipRef,
  onTimeUpdate,
  onEnded,
  onError,
  onPlay,
  onPause,
  handleTimeUpdate,
  handleProgress,
  handleLoadedMetadata,
  handleWaiting,
  handleCanPlay,
  handleEnded,
  handlePlay,
  handlePause,
  handleVolumeChange,
  handleRateChange,
  handleFullscreenChange,
  handleKeyDown,
  handleError,
  togglePlay,
  handleTimeUpdate,
  handleProgress,
  handleLoadedMetadata,
  handleWaiting,
  handleCanPlay,
  handleEnded,
  handlePlay,
  handlePause,
  handleVolumeChange,
  handleRateChange,
  handleFullscreenChange,
  handleKeyDown,
  handleError,
  togglePlay,
  handleTimeUpdate,
  handleProgress,
  handleLoadedMetadata,
  handleWaiting,
  handleCanPlay,
  handleEnded,
  handlePlay,
  handlePause,
  handleVolumeChange,
  handleRateChange,
  handleFullscreenChange,
  handleKeyDown,
  handleError,
  togglePlay,
  handleTimeUpdate,
  handleProgress,
  handleLoadedMetadata,
  handleWaiting,
  handleCanPlay,
  handleEnded,
  handlePlay,
  handlePause,
  handleVolumeChange,
  handleRateChange,
  handleFullscreenChange,
  handleKeyDown,
  handleError,
  toggleFullscreen,
  togglePiP,
  setPlaybackRate,
  _seekTo,
  seekBy,
  setVolume,
  toggleMute,
  handleProgressMouseDown,
  handleVolumeMouseDown,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleDoubleClick,
  showControls,
  hideControls,
  toggleFullscreen,
  togglePiP,
  setPlaybackRate,
  _seekTo,
  seekBy,
  setVolume,
  toggleMute,
  handleProgressMouseDown,
  handleVolumeMouseDown,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleDoubleClick,
  showControls,
  hideControls,
  toggleFullscreen,
  togglePiP,
  setPlaybackRate,
  _seekTo,
  seekBy,
  setVolume,
  toggleMute,
  handleProgressMouseDown,
  handleVolumeMouseDown,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleDoubleClick,
  showControls,
  hideControls,
  toggleFullscreen,
  togglePiP,
  setPlaybackRate,
  _seekTo,
  seekBy,
  setVolume,
  toggleMute,
  handleProgressMouseDown,
  handleVolumeMouseDown,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleDoubleClick,
  showControls,
  hideControls,
  toggleFullscreen,
  togglePiP,
  setPlaybackRate,
  _seekTo,
  seekBy,
  setVolume,
  toggleMute,
}) => {
  const { t } = useLanguage();

  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDuration = (seconds: number): string => {
    if (!isFinite(seconds) || seconds < 0) return '--:--';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hours > 0) return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className={`absolute bottom-0 left-0 right-0 z-20 transition-opacity duration-200 ${
        state.showControls || state.isLoading ? 'opacity-100' : 'opacity-0 pointer-events-none'
      } ${prefersReducedMotion ? 'transition-none' : ''}`}
      style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 100%)' }}
    >
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 h-11">
          <div className="flex items-center gap-1">
            <button
              onClick={togglePlay}
              aria-label={state.isPlaying ? t('settings.videoPlayer.pause') : t('settings.videoPlayer.play')}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
            >
              {state.isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button
              onClick={() => seekBy(-SEEK_STEP)}
              aria-label={t('settings.videoPlayer.rewind10s')}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              onClick={() => seekBy(SEEK_STEP)}
              aria-label={t('settings.videoPlayer.forward10s')}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          <VideoProgressBar
            videoRef={videoRef}
            state={state}
            isDraggingProgress={isDraggingProgressRef}
            wasPlayingBeforeDrag={wasPlayingBeforeDragRef}
            onProgressMouseDown={handleProgressMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            formatTime={formatTime}
            formatDuration={formatDuration}
          />

          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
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
                  onTouchStart={(e) => {
                    isDraggingVolumeRef.current = true;
                    const touch = e.touches[0];
                    if (touch) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const percent = Math.max(0, Math.min(1, 1 - (touch.clientY - rect.top) / rect.height));
                      setVolume(percent);
                    }
                  }}
                  onTouchMove={(e) => {
                    if (!isDraggingVolumeRef.current) return;
                    const touch = e.touches[0];
                    if (touch) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const percent = Math.max(0, Math.min(1, 1 - (touch.clientY - rect.top) / rect.height));
                      setVolume(percent);
                    }
                  }}
                  onTouchEnd={() => {
                    isDraggingVolumeRef.current = false;
                  }}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-4 h-24 bg-black/80 rounded-lg flex items-center justify-center px-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 pointer-events-none group"
                  role="slider"
                  aria-label={t('settings.videoPlayer.volume')}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(state.volume * 100)}
                >
                  <div className="w-full h-full bg-white/20 rounded-lg relative" style={{ height: '100%' }}>
                    <div className="absolute bottom-0 left-0 right-0 bg-[var(--nova-accent-color,#ff4e18)] rounded-lg" style={{ height: `${state.volume * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className="relative group" data-settings-menu>
                <button
                  onClick={handleSettingsClick}
                  aria-label={t('settings.videoPlayer.settings')}
                  aria-expanded={state.showSettings}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
                >
                  <Settings className="w-5 h-5" />
                </button>
                {state.showSettings && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-black/90 rounded-xl p-2 shadow-xl border border-white/10 min-w-[160px] animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-2 py-1 text-xs text-white/60 uppercase tracking-wide">{t('settings.videoPlayer.speed')}</div>
                    {PLAYBACK_RATES.map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setPlaybackRate(rate)}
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
                      <PictureInPicture className="w-4 h-4" />
                      {t('settings.videoPlayer.pictureInPicture')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={toggleFullscreen}
                aria-label={state.isFullscreen ? t('settings.videoPlayer.exitFullscreen') : t('settings.videoPlayer.enterFullscreen')}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors active:scale-95"
              >
                {state.isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoControls;