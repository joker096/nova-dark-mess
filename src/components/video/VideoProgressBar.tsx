import React, { useRef, useCallback, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface VideoProgressBarProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  state: {
    currentTime: number;
    duration: number;
    buffered: TimeRanges | null;
    isPlaying: boolean;
  };
  isDraggingProgress: React.MutableRefObject<boolean>;
  wasPlayingBeforeDrag: React.MutableRefObject<boolean>;
  onProgressMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
  formatTime: (seconds: number) => string;
  formatDuration: (seconds: number) => string;
}

export const VideoProgressBar: React.FC<VideoProgressBarProps> = ({
  videoRef,
  state,
  isDraggingProgress,
  wasPlayingBeforeDrag,
  onProgressMouseDown,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  formatTime,
  formatDuration,
}) => {
  const { t } = useLanguage();

  const bufferedPercent = state.buffered && state.buffered.length > 0 && state.duration
    ? Math.min(1, state.buffered.end(state.buffered.length - 1) / state.duration)
    : 0;

  const progressPercent = state.duration ? (state.currentTime / state.duration) * 100 : 0;

  const handleProgressMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // This is handled by the parent
  };

  return (
    <div
      onMouseDown={onProgressMouseDown}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className="flex-1 h-11 relative cursor-pointer flex items-center"
      role="slider"
      aria-label="Video Progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(state.duration ? (state.currentTime / state.duration) * 100 : 0)}
      tabIndex={0}
    >
      <div
        className="absolute bottom-1/2 left-0 h-1 bg-white/30 rounded-full transition-all"
        style={{ width: `${bufferedPercent * 100}%` }}
      />
      <div
        className="absolute bottom-1/2 left-0 h-1 bg-[var(--nova-accent-color,#ff4e18)] rounded-full transition-all"
        style={{ width: `${progressPercent}%` }}
      />
      <div
        className="absolute bottom-1/2 transform -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-lg opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity"
        style={{ left: `calc(${progressPercent}% - 6px)` }}
      />
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-1 text-white/80 text-sm font-mono min-w-[90px] text-right">
          <span>{formatTime(state.currentTime)}</span>
          <span className="text-white/50">/</span>
          <span>{formatDuration(state.duration)}</span>
        </div>
      </div>
    </div>
  );
};

export default VideoProgressBar;