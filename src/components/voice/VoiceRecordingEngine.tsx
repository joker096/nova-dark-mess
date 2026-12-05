import { useCallback, useRef, useEffect, useState } from 'react';
import { transcribeVoiceMessage } from '../../../lib/voice/voiceTranscription';
import type { VoiceNoteData } from '../../../types/messenger';
import { formatTime } from './useVoiceRecording';

interface VoiceRecordingEngineProps {
  onSendVoiceMemo: (note: VoiceNoteData) => void;
  onScheduleVoiceMemo?: (note: VoiceNoteData) => void;
  onActiveChange?: (isActive: boolean) => void;
  disabled?: boolean;
  t: (key: string) => string;
}

interface VoiceRecordingEngineHandle {
  startRecording: (pushToTalk?: boolean) => void;
  stopAndPreview: () => void;
  sendRecordingDirectly: () => void;
  cancelRecording: () => void;
}

export const useVoiceRecordingEngine = ({
  onSendVoiceMemo,
  onScheduleVoiceMemo,
  onActiveChange,
  disabled = false,
  t,
}: VoiceRecordingEngineProps) => {
  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isPushToTalk, setIsPushToTalk] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isSlidingUp, setIsSlidingUp] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [, setSlideOffset] = useState(0);
  const [isCanceling, setIsCanceling] = useState(false);
  const [recordingError, setRecordingError] = useState(false);
  const [stagedVoiceNote, setStagedVoiceNote] = useState<VoiceNoteData | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [transcriptionProgress, setTranscriptionProgress] = useState(0);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);

  // Live visual waveform bars
  const [liveBars, setLiveBars] = useState<number[]>([
    20, 25, 45, 60, 35, 20, 40, 70, 85, 55, 30, 45, 65, 80, 50, 25, 35, 60, 75,
    90, 45, 30, 40, 65, 50, 30, 25, 35,
  ]);

  // Audio Context & Mic Stream refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordedAudioUrlRef = useRef<string | null>(null);

  // Timers and gesture tracking refs
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const simWaveformIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const accumulatedSamplesRef = useRef<number[]>([]);
  const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isHeldRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isStartingRef = useRef(false);
  const isPushToTalkRef = useRef(false);
  const isCancelingRef = useRef(false);
  const recordingSecondsRef = useRef(0);
  const recordingRequestRef = useRef(0);
  const isLockedRef = useRef(false);

  // Constants
  const CANCEL_DRAG_THRESHOLD = 80;
  const LOCK_DRAG_THRESHOLD = 50;

  useEffect(() => {
    const active = isRecording || stagedVoiceNote !== null;
    onActiveChange?.(active);
  }, [isRecording, stagedVoiceNote, onActiveChange]);

  const cleanupAudio = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (simWaveformIntervalRef.current) {
      clearInterval(simWaveformIntervalRef.current);
      simWaveformIntervalRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch { /* ignore */ }
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      try {
        audioCtxRef.current.close();
      } catch { /* ignore */ }
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      recordingRequestRef.current += 1;
      cleanupAudio();
    };
  }, [cleanupAudio]);

  const startRecording = useCallback(
    async (pushToTalkMode = false) => {
      cleanupAudio();
      setStagedVoiceNote(null);
      setRecordingError(false);
      setIsStarting(true);
      isStartingRef.current = true;
      setRecordingSeconds(0);
      setSlideOffset(0);
      setIsCanceling(false);
      setIsPushToTalk(pushToTalkMode);
      setIsRecording(false);
      isRecordingRef.current = false;
      isPushToTalkRef.current = pushToTalkMode;
      accumulatedSamplesRef.current = [];
      audioChunksRef.current = [];
      recordedAudioUrlRef.current = null;
      const requestId = ++recordingRequestRef.current;

      try {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          throw new Error(t('settings.voiceMemo.recordingNotSupported'));
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (requestId !== recordingRequestRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (pushToTalkMode && !isHeldRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          setIsPushToTalk(false);
          isPushToTalkRef.current = false;
          return;
        }

        micStreamRef.current = stream;
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) audioChunksRef.current.push(event.data);
        };
        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.start(100);

        setIsRecording(true);
        isRecordingRef.current = true;
        recordingSecondsRef.current = 0;
        timerIntervalRef.current = setInterval(() => {
          recordingSecondsRef.current += 1;
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(40);
        }

        let hasLiveAnalyser = false;
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!AudioCtx) throw new Error(t('settings.voiceMemo.webAudioNotSupported'));
          const audioCtx = new AudioCtx();
          audioCtxRef.current = audioCtx;

          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateRealWaveform = () => {
            if (!analyserRef.current) return;
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
            const avgVolume = Math.min(100, Math.max(15, Math.floor((sum / dataArray.length) * 1.5)));
            accumulatedSamplesRef.current.push(avgVolume);
            setLiveBars((prev) => {
              const nextHeight = Math.max(18, Math.min(100, avgVolume + Math.floor(Math.random() * 15)));
              return [...prev.slice(1), nextHeight];
            });
            animFrameRef.current = requestAnimationFrame(updateRealWaveform);
          };

          hasLiveAnalyser = true;
          animFrameRef.current = requestAnimationFrame(updateRealWaveform);
        } catch {
          analyserRef.current = null;
        }

        if (!hasLiveAnalyser) {
          simWaveformIntervalRef.current = setInterval(() => {
            const timeFactor = Date.now() / 180;
            const baseWave = Math.sin(timeFactor) * 35;
            const modulation = Math.sin(timeFactor * 2.3) * 20;
            const jitter = Math.floor(Math.random() * 30);
            const height = Math.min(100, Math.max(18, Math.floor(45 + baseWave + modulation + jitter)));
            setLiveBars((prev) => [...prev.slice(1), height]);
          }, 80);
        }
      } catch {
        if (requestId === recordingRequestRef.current) {
          cleanupAudio();
          setIsRecording(false);
          isRecordingRef.current = false;
          setIsPushToTalk(false);
          isPushToTalkRef.current = false;
          setRecordingSeconds(0);
          setRecordingError(true);
        }
      } finally {
        if (requestId === recordingRequestRef.current) {
          setIsStarting(false);
          isStartingRef.current = false;
        }
      }
    },
    [cleanupAudio, t]
  );

  const finalizeWaveformData = useCallback(
    (durationSecs: number): VoiceNoteData => {
      const formattedDuration = formatTime(durationSecs);
      const targetBars = 26;
      let finalWaveform: number[] = [];

      if (audioChunksRef.current.length > 0) {
        const mime = mediaRecorderRef.current?.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size === 0) throw new Error(t('settings.voiceMemo.recordingEmpty'));
        try {
          if (blob.size > 0) recordedAudioUrlRef.current = URL.createObjectURL(blob);
        } catch {
          recordedAudioUrlRef.current = null;
        }
      }

      const samples = accumulatedSamplesRef.current;
      if (samples.length > 0) {
        const step = samples.length / targetBars;
        for (let i = 0; i < targetBars; i++) {
          const idx = Math.min(samples.length - 1, Math.floor(i * step));
          finalWaveform.push(Math.max(18, Math.min(100, samples[idx])));
        }
      } else {
        finalWaveform = Array.from({ length: targetBars }, (_, i) => {
          const sinWave = Math.sin((i / targetBars) * Math.PI) * 55;
          return Math.min(100, Math.max(20, Math.floor(sinWave + Math.random() * 30 + 15)));
        });
      }
      return {
        duration: formatTime(durationSecs),
        durationSeconds: durationSecs,
        waveform: finalWaveform,
        audioUrl: recordedAudioUrlRef.current || undefined,
      };
    },
    [t]
  );

  const stopMediaRecorder = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) throw new Error(t('settings.voiceMemo.noActiveRecorder'));
    if (recorder.state !== 'inactive') {
      await new Promise<void>((resolve, reject) => {
        const onStop = () => {
          recorder.removeEventListener('error', onError);
          resolve();
        };
        const onError = () => {
          recorder.removeEventListener('stop', onStop);
          reject(new Error('Voice recording failed'));
        };
        recorder.addEventListener('stop', onStop, { once: true });
        recorder.addEventListener('error', onError, { once: true });
        try {
          recorder.stop();
        } catch (error) {
          recorder.removeEventListener('stop', onStop);
          recorder.removeEventListener('error', onError);
          reject(error);
        }
      });
    }
    if (!audioChunksRef.current.some((chunk) => chunk.size > 0)) {
      throw new Error(t('settings.voiceMemo.recordingEmpty'));
    }
    cleanupAudio();
  }, [cleanupAudio, t]);

  const stopAndPreview = useCallback(async () => {
    try {
      await stopMediaRecorder();
      let voiceNote = finalizeWaveformData(Math.max(1, recordingSecondsRef.current));
      setIsRecording(false);
      setIsPushToTalk(false);
      isRecordingRef.current = false;
      isPushToTalkRef.current = false;

      setTranscribing(true);
      try {
        const transcription = await transcribeVoiceMessage(voiceNote.audioUrl ? await (await fetch(voiceNote.audioUrl!)).blob() : new Blob(), {
          language: 'auto',
          model: 'tiny',
        });
        voiceNote = {
          ...voiceNote,
          transcription: transcription.text,
          transcriptionSegments: transcription.segments,
          transcriptionLanguage: transcription.language,
        };
      } catch (transcriptionError) {
        console.warn('Transcription failed:', transcriptionError);
      }
      setStagedVoiceNote(voiceNote);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(30);
      }
    } catch {
      cleanupAudio();
      setIsRecording(false);
      setIsPushToTalk(false);
      isRecordingRef.current = false;
      isPushToTalkRef.current = false;
      setRecordingError(true);
    }
  }, [cleanupAudio, finalizeWaveformData, stopMediaRecorder]);

  const sendRecordingDirectly = useCallback(async () => {
    try {
      await stopMediaRecorder();
      const voiceNote = finalizeWaveformData(Math.max(1, recordingSecondsRef.current));
      setIsRecording(false);
      setIsPushToTalk(false);
      isRecordingRef.current = false;
      isPushToTalkRef.current = false;
      onSendVoiceMemo(voiceNote);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(50);
      }
    } catch {
      cleanupAudio();
      setIsRecording(false);
      setIsPushToTalk(false);
      isRecordingRef.current = false;
      isPushToTalkRef.current = false;
      setRecordingError(true);
    }
  }, [cleanupAudio, finalizeWaveformData, onSendVoiceMemo, stopMediaRecorder]);

  const cancelRecording = useCallback(() => {
    recordingRequestRef.current += 1;
    cleanupAudio();
    setIsStarting(false);
    isStartingRef.current = false;
    setIsRecording(false);
    setIsPushToTalk(false);
    isRecordingRef.current = false;
    isPushToTalkRef.current = false;
    isLockedRef.current = false;
    setIsLocked(false);
    setIsSlidingUp(false);
    setRecordingSeconds(0);
    setStagedVoiceNote(null);
    setSlideOffset(0);
    setIsCanceling(false);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([30, 50, 30]);
    }
  }, [cleanupAudio]);

  // Expose handle
  const handle = {
    startRecording: (pushToTalk = false) => startRecording(pushToTalk),
    stopAndPreview: () => stopAndPreview(),
    sendRecordingDirectly: () => sendRecordingDirectly(),
    cancelRecording: () => cancelRecording(),
  };

  return {
    // State
    isRecording,
    isStarting,
    isPushToTalk,
    isLocked,
    isSlidingUp,
    recordingSeconds,
    recordingError,
    stagedVoiceNote,
    transcribing,
    transcriptionProgress,
    transcriptionError,
    liveBars,
    isCanceling,
    isLockedRef,
    isPushToTalkRef,
    isRecordingRef,
    isStartingRef,
    isHeldRef: isHeldRef,
    holdTimeoutRef,
    pointerStartPosRef,
    animFrameRef,
    timerIntervalRef,
    simWaveformIntervalRef,
    audioChunksRef,
    accumulatedSamplesRef,
    recordedAudioUrlRef,
    recordingRequestRef,
    recordingSecondsRef,
    // Functions
    startRecording,
    stopAndPreview,
    sendRecordingDirectly,
    cancelRecording,
    cleanupAudio,
    finalizeWaveformData,
    stopMediaRecorder,
    handle,
    // Setters
    setIsRecording,
    setIsStarting,
    setIsPushToTalk,
    setIsLocked,
    setIsSlidingUp,
    setRecordingSeconds,
    setSlideOffset,
    setIsCanceling,
    setRecordingError,
    setStagedVoiceNote,
    setTranscribing,
    setTranscriptionProgress,
    setTranscriptionError,
    setLiveBars,
    setIsLockedRef,
    setIsPushToTalkRef,
    setIsRecordingRef,
    setIsStartingRef,
    setIsHeldRef,
    setHoldTimeoutRef,
    setPointerStartPosRef,
    setAnimFrameRef,
    setTimerIntervalRef,
    setSimWaveformIntervalRef,
    setAudioChunksRef,
    setAccumulatedSamplesRef,
    setRecordedAudioUrlRef,
    setRecordingRequestRef,
    setRecordingSecondsRef,
  };
};

export const formatTime = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};