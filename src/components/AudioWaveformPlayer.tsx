import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {IconCirclePlay as Play, IconPlayerPause as Pause} from '@tabler/icons-react';
import { VoiceNoteData, TranscriptionSegment } from '../types/messenger';
import { useLanguage } from '../context/LanguageContext';
import { Typography } from '../lib/ui';

interface AudioWaveformPlayerProps {
  voiceNote: VoiceNoteData;
  isMe?: boolean;
  compact?: boolean;
  autoPlayOnMount?: boolean;
  onPlaybackEnd?: () => void;
  accentColor?: string;
  showSpeedButton?: boolean;
  /** Transcription segments for karaoke highlight */
  transcriptionSegments?: TranscriptionSegment[];
  /** Full transcription text */
  transcription?: string;
}

export const AudioWaveformPlayer: React.FC<AudioWaveformPlayerProps> = ({
  voiceNote,
  isMe = false,
  compact = false,
  autoPlayOnMount = false,
  onPlaybackEnd,
  accentColor = '#ff4e18',
  showSpeedButton = true,
  transcriptionSegments,
}) => {
  const { t } = useLanguage();
  const [isPlaying, setIsPlaying] = useState(autoPlayOnMount);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5 | 2>(1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  const duration = voiceNote.durationSeconds || 10;
  const waveform = useMemo(() => voiceNote.waveform && voiceNote.waveform.length > 0
    ? voiceNote.waveform
    : [20, 35, 50, 70, 90, 60, 40, 65, 80, 95, 60, 45, 30, 50, 75, 85, 60, 40, 25, 35],
  [voiceNote.waveform]);

  // Setup real audio if audioUrl is provided
  useEffect(() => {
    if (voiceNote.audioUrl) {
      const audio = new Audio(voiceNote.audioUrl);
      audio.playbackRate = playbackSpeed;
      audioElementRef.current = audio;
      audio.onended = () => {
        setIsPlaying(false);
        setCurrentTime(0);
        onPlaybackEnd?.();
      };
      return () => {
        audio.pause();
        audioElementRef.current = null;
      };
    }
  }, [voiceNote.audioUrl, playbackSpeed, onPlaybackEnd]);

  // Soft synth sound generator when playing without audioUrl
  const startAudioTone = useCallback((progress: number) => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }

      // Stop previous oscillator if any
      if (oscRef.current) {
        try {
          oscRef.current.stop();
          oscRef.current.disconnect();
        } catch {
          void 0;
        }
      }

      const barIndex = Math.min(
        waveform.length - 1,
        Math.floor(progress * waveform.length)
      );
      const barHeight = waveform[barIndex] || 50;

      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();

      osc.type = 'sine';
      // Harmonic pleasant frequencies (human vocal formant range 240Hz - 480Hz)
      osc.frequency.setValueAtTime(240 + barHeight * 2.2, audioCtxRef.current.currentTime);

      gain.gain.setValueAtTime(0.001, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.04, audioCtxRef.current.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);

      osc.start();
      oscRef.current = osc;
      gainRef.current = gain;
    } catch {
      // AudioContext may be restricted by browser policy before user interaction
    }
  }, [waveform]);

  const stopAudioTone = () => {
    try {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.exponentialRampToValueAtTime(
          0.0001,
          audioCtxRef.current.currentTime + 0.08
        );
      }
      if (oscRef.current) {
        setTimeout(() => {
          try {
            oscRef.current?.stop();
            oscRef.current?.disconnect();
            oscRef.current = null;
          } catch {
            void 0;
          }
        }, 100);
      }
    } catch {
      void 0;
    }
  };

  // Playback timer loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isPlaying) {
      if (audioElementRef.current) {
        audioElementRef.current.currentTime = currentTime;
        audioElementRef.current.playbackRate = playbackSpeed;
        audioElementRef.current.play().catch(() => {});
      } else {
        startAudioTone(currentTime / duration);
      }

      interval = setInterval(() => {
        setCurrentTime((prev) => {
          if (audioElementRef.current && !audioElementRef.current.paused) {
            return audioElementRef.current.currentTime;
          }

          const step = 0.1 * playbackSpeed;
          const next = prev + step;

          if (next >= duration) {
            setIsPlaying(false);
            stopAudioTone();
            if (onPlaybackEnd) onPlaybackEnd();
            return 0;
          }

          // Update tone frequency gently as progress moves across bars
          if (oscRef.current && audioCtxRef.current) {
            const barIndex = Math.min(
              waveform.length - 1,
              Math.floor((next / duration) * waveform.length)
            );
            const barHeight = waveform[barIndex] || 50;
            oscRef.current.frequency.setTargetAtTime(
              240 + barHeight * 2.2,
              audioCtxRef.current.currentTime,
              0.08
            );
          }

          return next;
        });
      }, 100);
    } else {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      stopAudioTone();
    }

    return () => {
      clearInterval(interval);
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      stopAudioTone();
    };
  }, [isPlaying, playbackSpeed, duration, waveform, currentTime, onPlaybackEnd, startAudioTone]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentTime >= duration - 0.2) {
        setCurrentTime(0);
      }
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    const newProgress = index / waveform.length;
    const newTime = newProgress * duration;
    setCurrentTime(newTime);
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = newTime;
    }
  };

  const cycleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (playbackSpeed === 1) setPlaybackSpeed(1.5);
    else if (playbackSpeed === 1.5) setPlaybackSpeed(2);
    else setPlaybackSpeed(1);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressFraction = duration > 0 ? currentTime / duration : 0;
  const activeBarIndex = Math.floor(progressFraction * waveform.length);

  // Find current transcription segment for karaoke highlight
  const currentSegment = useMemo(() => {
    if (!transcriptionSegments || transcriptionSegments.length === 0) return null;
    return transcriptionSegments.find((seg) => currentTime >= seg.start && currentTime <= seg.end) || null;
  }, [transcriptionSegments, currentTime]);

  // Find current word index for highlighting
  const currentWordIndex = useMemo(() => {
    if (!currentSegment || !transcriptionSegments) return -1;
    return transcriptionSegments.findIndex((seg) => seg === currentSegment);
  }, [currentSegment, transcriptionSegments]);

    return (
    <div
      className={`flex min-w-0 max-w-full items-center gap-2 select-none ${
        compact ? 'py-0.5' : 'py-1'
      }`}
    >
      {/* Circular Play/Pause Button */}
      <button
        onClick={togglePlay}
        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition active:scale-90 cursor-pointer shadow-sm ${
          isMe
            ? 'bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-white shadow-[var(--nova-accent-color)]/20'
            : 'bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)] shadow-sm'
        }`}
        aria-label={isPlaying ? t('a11y.pauseVoice') : t('a11y.playVoice')}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current ml-0.5" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-1" />
        )}
      </button>

      {/* Waveform Bars & Time Info */}
      <div className="flex min-w-0 max-w-xs flex-1 flex-col justify-center">
        {/* Interactive Waveform Bar Visualizer */}
        <div
          className="flex items-end gap-[1.5px] h-5 cursor-pointer group"
          title={t('a11y.clickToSeek')}
        >
          {waveform.map((height, i) => {
            const isPlayed = i <= activeBarIndex;
            // Normalize height between 20% and 100%
            const normalizedHeight = Math.max(20, Math.min(100, height));

            return (
              <div
                key={i}
                role="button"
                tabIndex={0}
                onClick={(e) => handleSeek(e, i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSeek(e as unknown as React.MouseEvent, i);
                  }
                }}
                className="flex-1 flex items-end justify-center h-full group-hover:opacity-90"
              >
                <div
                  className={`w-full rounded-full transition-colors duration-100 ${
                    isPlayed
                      ? 'shadow-[0_0_6px_rgba(255,78,24,0.35)]'
                      : isMe
                        ? 'bg-[var(--nova-wave-idle-on-accent,rgba(255,255,255,0.18))]'
                        : 'bg-[var(--nova-wave-idle,#2b2d38)]'
                  }`}
                  style={{
                    height: `${normalizedHeight}%`,
                    ...(isPlayed ? { backgroundColor: accentColor } : null),
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Time Progress and Total Duration */}
        <div className="mt-1 flex items-center justify-between gap-2 px-0.5 font-mono text-[var(--nova-text-muted)] nova-caption">
          <span className="whitespace-nowrap text-[var(--nova-text-secondary)]">
            {isPlaying || currentTime > 0
              ? formatTime(currentTime)
              : voiceNote.duration || formatTime(duration)}
          </span>
          <span className="whitespace-nowrap text-[var(--nova-text-muted)]/70">
            {voiceNote.duration || formatTime(duration)}
          </span>
        </div>

        {/* Karaoke Transcription Display */}
        {(transcriptionSegments && transcriptionSegments.length > 0) && (
          <div className="mt-2 pt-2 border-t border-[var(--nova-border-subtle)] animate-in fade-in duration-200">
            <div className="text-sm text-[var(--nova-text-primary)] leading-relaxed break-words">
              {transcriptionSegments.map((seg, idx) => (
                <span
                  key={idx}
                  className={`inline transition-colors duration-150 px-0.5 rounded ${
                    idx === currentWordIndex
                      ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] font-semibold shadow-[0_0_8px_rgba(255,78,24,0.4)]'
                      : idx < currentWordIndex
                        ? 'text-[var(--nova-text-secondary)]/70'
                        : 'text-[var(--nova-text-muted)]/50'
                  }`}
                >
                  {seg.text}{idx < transcriptionSegments.length - 1 ? ' ' : ''}
                </span>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Speed Multiplier Pill (1x, 1.5x, 2x) */}
      {showSpeedButton && (
        <button
          type="button"
          onClick={cycleSpeed}
          className="min-w-5 min-h-5 px-1 py-0.5 rounded-full bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0 border border-[var(--nova-border-subtle)] nova-caption"
          title={t('a11y.playbackSpeed')}
          aria-label={t('a11y.playbackSpeed')}
        >
          {playbackSpeed}x
        </button>
      )}
    </div>
  );
};











