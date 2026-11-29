import React, { useMemo, useRef, useEffect, useState } from 'react';

interface VoiceWaveformProps {
  /** Audio URL to analyze for waveform */
  audioUrl?: string;
  /** Pre-computed waveform data (peaks 0-1) */
  waveformData?: number[];
  /** Current playback progress 0-1 */
  progress?: number;
  /** Whether audio is playing */
  isPlaying?: boolean;
  /** Duration in seconds */
  duration?: number;
  /** Current time in seconds */
  currentTime?: number;
  /** Number of bars to render */
  barCount?: number;
  /** Height of waveform */
  height?: number;
  /** Color for played portion */
  playedColor?: string;
  /** Color for unplayed portion */
  unplayedColor?: string;
  /** Bar width */
  barWidth?: number;
  /** Gap between bars */
  gap?: number;
  className?: string;
}

/**
 * VoiceWaveform - Visualizes audio as animated bars
 * If audioUrl is provided, it will attempt to decode and generate waveform data
 * If waveformData is provided, it will use that directly
 * Progress bar fills from left to right as audio plays
 */
export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({
  audioUrl,
  waveformData,
  progress = 0,
  isPlaying = false,
  duration: _duration = 0,
  currentTime: _currentTime = 0,
  barCount = 60,
  height = 32,
  playedColor = 'var(--nova-waveform-bar)',
  unplayedColor = 'var(--nova-waveform-bar-played)',
  barWidth = 3,
  gap = 2,
  className = '',
}) => {
  const _canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [generatedWaveform, setGeneratedWaveform] = useState<number[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Generate waveform from audio URL
  useEffect(() => {
    if (!audioUrl || waveformData || generatedWaveform || isGenerating) return;

    const generateWaveform = async () => {
      setIsGenerating(true);
      try {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const audioContext = audioContextRef.current;

        const response = await fetch(audioUrl);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

        // Get mono channel data
        const channelData = audioBuffer.getChannelData(0);
        const samplesPerBar = Math.ceil(channelData.length / barCount);
        const peaks: number[] = [];

        for (let i = 0; i < barCount; i++) {
          const start = i * samplesPerBar;
          const end = Math.min(start + samplesPerBar, channelData.length);
          let sum = 0;
          for (let j = start; j < end; j++) {
            const sample = channelData[j];
            if (sample !== undefined) sum += Math.abs(sample);
          }
          peaks.push(Math.min(sum / samplesPerBar * 10, 1)); // Normalize and clamp
        }

        setGeneratedWaveform(peaks);
      } catch (error) {
        console.warn('Failed to generate waveform:', error);
        // Fallback: generate pseudo-random waveform
        const fallback = Array.from({ length: barCount }, () => Math.random() * 0.6 + 0.2);
        setGeneratedWaveform(fallback);
      } finally {
        setIsGenerating(false);
      }
    };

    generateWaveform();
  }, [audioUrl, waveformData, barCount, generatedWaveform, isGenerating]);

  const data = useMemo(() => {
    if (waveformData) return waveformData;
    if (generatedWaveform) return generatedWaveform;
    // Fallback static waveform
    return Array.from({ length: barCount }, (_, i) =>
      Math.sin(i * 0.3) * 0.3 + 0.5
    );
  }, [waveformData, generatedWaveform, barCount]);

  const playedBars = Math.round(data.length * progress);

  return (
    <div
      className={`nova-waveform ${className}`}
      style={{ height: `${height}px` }}
      role="img"
      aria-label={isPlaying ? 'Playing voice message' : 'Voice message waveform'}
      data-testid="voice-waveform"
    >
      {data.map((peak, index) => {
        const barHeight = Math.max(peak * height, 4);
        const isPlayed = index < playedBars;
        return (
          <div
            key={index}
            className="nova-waveform-bar"
            style={{
              width: `${barWidth}px`,
              height: `${barHeight}px`,
              backgroundColor: isPlayed ? playedColor : unplayedColor,
              borderRadius: 'var(--nova-waveform-radius)',
              marginRight: index === data.length - 1 ? 0 : `${gap}px`,
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
};

export default VoiceWaveform;