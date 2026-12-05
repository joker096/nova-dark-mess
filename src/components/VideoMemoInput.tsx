import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef} from 'react';
import { createPortal } from 'react-dom';
import { IconVideo as Video, IconTrashX as Trash2, IconSend as Send, IconSquare as Square, IconRefresh as Refresh, IconLock as Lock, IconCameraRotate as SwitchCamera, IconBulb as Flashlight } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { VideoNoteData } from '../types/messenger';
import { useRecordingPortal } from '../hooks/useRecordingPortal';
import { useCameraControls } from '../hooks/useCameraControls';

export interface VideoMemoInputHandle {
  startRecording: () => void;
  stopAndPreview: () => void;
  sendRecordingDirectly: () => void;
  cancelRecording: () => void;
}

export interface VideoMemoInputProps {
  onSendVideoMemo: (note: VideoNoteData) => void;
  onScheduleVideoMemo?: (note: VideoNoteData) => void;
  onActiveChange?: (isActive: boolean) => void;
  disabled?: boolean;
}

export const VideoMemoInput = forwardRef<VideoMemoInputHandle, VideoMemoInputProps>(
  ({ onSendVideoMemo, onScheduleVideoMemo, onActiveChange, disabled = false }, ref) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isStarting, setIsStarting] = useState(false);
    const [_isPushToTalk, setIsPushToTalk] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [_isSlidingUp, setIsSlidingUp] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const [, setSlideOffset] = useState(0);
    const [isCanceling, setIsCanceling] = useState(false);
    const [recordingError, setRecordingError] = useState(false);
    const [stagedVideoNote, setStagedVideoNote] = useState<VideoNoteData | null>(null);
    const { t } = useLanguage();

    // Live visual waveform bars (28 bars)
    const [liveBars, setLiveBars] = useState<number[]>([
      20, 25, 45, 60, 35, 20, 40, 70, 85, 55, 30, 45, 65, 80, 50, 25, 35, 60, 75,
      90, 45, 30, 40, 65, 50, 30, 25, 35,
    ]);

    // Media Stream & Recorder refs
    const micStreamRef = useRef<MediaStream | null>(null);
    const portalContainer = useRecordingPortal('video-note-recording-portal');
    const {
      facing: cameraFacing,
      torchAvailable,
      torchOn,
      syncCapabilities,
      switchCamera,
      toggleTorch,
      resetCamera,
    } = useCameraControls(micStreamRef);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const videoUrlRef = useRef<string | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const accumulatedSamplesRef = useRef<number[]>([]);

    const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const simWaveformIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const animFrameRef = useRef<number | null>(null);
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

    // px to slide left to cancel
    const CANCEL_DRAG_THRESHOLD = 80;
    // px to slide up to lock hands-free recording
    const LOCK_DRAG_THRESHOLD = 50;

    useEffect(() => {
      const _active = isRecording || stagedVideoNote !== null;
      onActiveChange?.(_active);
      return () => {};
    }, [isRecording, stagedVideoNote, onActiveChange]);

    // Format mm:ss
    const formatTime = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Stop all active microphone & camera streams
    const cleanupMedia = useCallback(() => {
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
      resetCamera();
    }, [resetCamera]);

    useEffect(() => {
      return () => {
        recordingRequestRef.current += 1;
        cleanupMedia();
      };
    }, [cleanupMedia]);

    // Start Video Recording
    const startRecording = useCallback(async () => {
      cleanupMedia();
      setStagedVideoNote(null);
      setRecordingError(false);
      setIsStarting(true);
      isStartingRef.current = true;
      setRecordingSeconds(0);
      setSlideOffset(0);
      setIsCanceling(false);
      setIsRecording(false);
      isRecordingRef.current = false;
      accumulatedSamplesRef.current = [];
      audioChunksRef.current = [];
      videoUrlRef.current = null;
      const requestId = ++recordingRequestRef.current;

      try {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          throw new Error(t('settings.videoMemo.recordingNotSupported'));
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: cameraFacing, width: 480, height: 480 },
          audio: true,
        });
        if (requestId !== recordingRequestRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        micStreamRef.current = stream;
        syncCapabilities();
        const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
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
        let analyser: AnalyserNode | null = null;
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!AudioCtx) throw new Error(t('settings.videoMemo.webAudioNotSupported'));
          const audioCtx = new AudioCtx();
          const source = audioCtx.createMediaStreamSource(stream);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateRealWaveform = () => {
            if (!analyser) return;
            analyser.getByteFrequencyData(dataArray);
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
          // silence waveform for video if audio context unavailable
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
          cleanupMedia();
          setIsRecording(false);
          isRecordingRef.current = false;
          setRecordingSeconds(0);
          setRecordingError(true);
        }
      } finally {
        if (requestId === recordingRequestRef.current) {
          setIsStarting(false);
          isStartingRef.current = false;
        }
      }
    }, [cameraFacing, cleanupMedia, syncCapabilities]);

    // Finalize waveform data from recorded samples
    const finalizeVideoData = useCallback(
      (durationSecs: number): VideoNoteData => {
        const formattedDuration = formatTime(durationSecs);
        const targetBars = 26;
        let finalWaveform: number[] = [];

        if (audioChunksRef.current.length > 0) {
          const mime = mediaRecorderRef.current?.mimeType || 'video/webm';
          const blob = new Blob(audioChunksRef.current, { type: mime });
          if (blob.size === 0) throw new Error(t('settings.videoMemo.recordingEmpty'));
          try {
            if (blob.size > 0) videoUrlRef.current = URL.createObjectURL(blob);
          } catch {
            videoUrlRef.current = null;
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
          duration: formattedDuration,
          durationSeconds: durationSecs,
          url: videoUrlRef.current || undefined,
          isRound: true,
        };
      },
      []
    );

    // Stop recording and stage video note for preview
    const stopMediaRecorder = useCallback(async () => {
      const recorder = mediaRecorderRef.current;
      if (!recorder) throw new Error(t('settings.videoMemo.noActiveRecorder'));
      if (recorder.state !== 'inactive') {
        await new Promise<void>((resolve, reject) => {
          const onStop = () => {
            recorder.removeEventListener('error', onError);
            resolve();
          };
          const onError = () => {
            recorder.removeEventListener('stop', onError);
            reject(new Error('Video recording failed'));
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
        throw new Error(t('settings.videoMemo.recordingEmpty'));
      }
      cleanupMedia();
    }, [cleanupMedia]);

    const stopAndPreview = useCallback(async () => {
      try {
        await stopMediaRecorder();
        const videoNote = finalizeVideoData(Math.max(1, recordingSecondsRef.current));
        setIsRecording(false);
        isRecordingRef.current = false;
        setStagedVideoNote(videoNote);

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(30);
        }
      } catch {
        cleanupMedia();
        setIsRecording(false);
        isRecordingRef.current = false;
        setRecordingError(true);
      }
    }, [cleanupMedia, finalizeVideoData, stopMediaRecorder]);

    // Direct send video note
    const sendRecordingDirectly = useCallback(async () => {
      try {
        await stopMediaRecorder();
        const videoNote = finalizeVideoData(Math.max(1, recordingSecondsRef.current));
        setIsRecording(false);
        isRecordingRef.current = false;
        onSendVideoMemo(videoNote);

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(50);
        }
      } catch {
        cleanupMedia();
        setIsRecording(false);
        isRecordingRef.current = false;
        setRecordingError(true);
      }
    }, [cleanupMedia, finalizeVideoData, onSendVideoMemo, stopMediaRecorder]);

    // Cancel recording
    const cancelRecording = useCallback(() => {
      recordingRequestRef.current += 1;
      cleanupMedia();
      setIsStarting(false);
      isStartingRef.current = false;
      setIsRecording(false);
      isRecordingRef.current = false;
      isLockedRef.current = false;
      setIsLocked(false);
      setIsSlidingUp(false);
      setRecordingSeconds(0);
      setStagedVideoNote(null);
      setSlideOffset(0);
      setIsCanceling(false);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
      }
    }, [cleanupMedia]);

    // Expose handle for parent components
    useImperativeHandle(
      ref,
      () => ({
        startRecording: () => startRecording(),
        stopAndPreview: () => stopAndPreview(),
        sendRecordingDirectly: () => sendRecordingDirectly(),
        cancelRecording: () => cancelRecording(),
      }),
      [startRecording, stopAndPreview, sendRecordingDirectly, cancelRecording]
    );

    // Gesture listeners
    useEffect(() => () => detachGestureListeners(), []);

    function onWindowPointerMove(e: PointerEvent) {
      if (!pointerStartPosRef.current) return;
      const deltaX = e.clientX - pointerStartPosRef.current.x;
      const deltaY = pointerStartPosRef.current.y - e.clientY;

      if (!isRecordingRef.current) {
        if (Math.abs(deltaX) > 14 || Math.abs(deltaY) > 14) {
          if (holdTimeoutRef.current) {
            clearTimeout(holdTimeoutRef.current);
            holdTimeoutRef.current = null;
          }
          pointerStartPosRef.current = null;
          detachGestureListeners();
        }
        return;
      }

      if (!isPushToTalkRef.current || isLockedRef.current) return;

      if (deltaX < 0) {
        const offset = Math.abs(deltaX);
        setSlideOffset(offset);
        const shouldCancel = offset >= CANCEL_DRAG_THRESHOLD;
        setIsCanceling(shouldCancel);
        isCancelingRef.current = shouldCancel;
      }

      const shouldShowLockHint = deltaY >= 12 && !isCancelingRef.current;
      setIsSlidingUp(shouldShowLockHint);

      if (deltaY >= LOCK_DRAG_THRESHOLD && !isCancelingRef.current) {
        isLockedRef.current = true;
        setIsLocked(true);
        setIsPushToTalk(false);
        isPushToTalkRef.current = false;
        setIsSlidingUp(false);
        setSlideOffset(0);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([15, 30, 15]);
        }
      }
    }

    function onWindowPointerUp() {
      holdTimeoutRef.current && clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
      detachGestureListeners();
      setIsSlidingUp(false);

      const wasHeld = isHeldRef.current;
      isHeldRef.current = false;
      pointerStartPosRef.current = null;

      if (isLockedRef.current) return;

      if (isStartingRef.current) {
        setIsPushToTalk(false);
        isPushToTalkRef.current = false;
        return;
      }
      if (isRecordingRef.current) {
        if (isCancelingRef.current) {
          cancelRecording();
        } else {
          void sendRecordingDirectly();
        }
        return;
      }

      // Quick tap: start hands-free recording mode.
      if (!wasHeld && !isRecordingRef.current && !isStartingRef.current) {
        void startRecording();
      }
    }

    function onWindowPointerCancel() {
      holdTimeoutRef.current && clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
      detachGestureListeners();
      setIsSlidingUp(false);
      pointerStartPosRef.current = null;
      isHeldRef.current = false;

      if (isLockedRef.current) return;
      if (isStartingRef.current) {
        setIsPushToTalk(false);
        isPushToTalkRef.current = false;
        return;
      }
      if (isRecordingRef.current) {
        cancelRecording();
      }
    }

    const detachGestureListeners = () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
    };

    const beginPointerGesture = (e: React.PointerEvent) => {
      if (disabled || isRecordingRef.current || isStartingRef.current || isLockedRef.current) return;

      pointerStartPosRef.current = { x: e.clientX, y: e.clientY };
      isHeldRef.current = false;
      setIsSlidingUp(false);

      const begin = () => {
        isHeldRef.current = true;
        void startRecording();
      };
      begin();
    };

    // 1. STAGED REVIEW MODE: Video preview
    if (stagedVideoNote) {
      return (
        <div className="flex items-center gap-1.5 animate-in fade-in duration-200 w-full select-none">
          {/* Delete button */}
          <button
            type="button"
            onClick={() => setStagedVideoNote(null)}
            className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400 flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
            title={t('settings.videoMemo.discardRecording')}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Staged Video Preview */}
          {stagedVideoNote.url && (
            <video
              src={stagedVideoNote.url}
              autoPlay
              muted
              playsInline
              loop
              className="w-16 h-16 rounded-full object-cover border border-[var(--nova-accent-color)]/45 shadow-lg shadow-black/50 shrink-0"
              aria-label={t('settings.videoMemo.videoPreview')}
            />
          )}

          <div className="flex-1 min-w-0">
            <span className="nova-caption font-mono font-semibold text-[var(--nova-text-secondary)] block">
              {stagedVideoNote.duration} • Round video
            </span>
          </div>

          {/* Re-record button */}
          <button
            type="button"
            onClick={() => startRecording()}
            className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-color)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
            title={t('settings.videoMemo.rerecordVideoNote')}
          >
            <Refresh className="w-3.5 h-3.5" />
          </button>

          {/* Send Button: tap sends now, long-press schedules */}
          <button
            type="button"
            aria-label={t('videoMemo.send')}
            onClick={() => {
              onSendVideoMemo(stagedVideoNote);
              setStagedVideoNote(null);
            }}
            onPointerDown={() => {
              holdTimeoutRef.current = setTimeout(() => {
                if (onScheduleVideoMemo) {
                  onScheduleVideoMemo(stagedVideoNote);
                  setStagedVideoNote(null);
                }
              }, 550);
            }}
            onPointerUp={() => {
              if (holdTimeoutRef.current) {
                clearTimeout(holdTimeoutRef.current);
                holdTimeoutRef.current = null;
              }
            }}
            onPointerLeave={() => {
              if (holdTimeoutRef.current) {
                clearTimeout(holdTimeoutRef.current);
                holdTimeoutRef.current = null;
              }
            }}
            onContextMenu={(e) => {
              if (onScheduleVideoMemo) {
                e.preventDefault();
                onScheduleVideoMemo(stagedVideoNote);
                setStagedVideoNote(null);
              }
            }}
            className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] touch-manipulation"
            title={t('settings.videoMemo.sendVideoNote')}
          >
            <Send className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      );
    }

    if (isRecording) {
      const recordingContent = (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end gap-1.5 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pointer-events-none select-none animate-in fade-in duration-200">
          {isLocked && (
            <div className="flex justify-end gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => void switchCamera()}
                aria-label={t('settings.videoMemo.switchCamera', 'Switch camera')}
                title={t('settings.videoMemo.switchCamera', 'Switch camera')}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface-high)]/95 text-[var(--nova-text-secondary)] shadow-md transition active:scale-90 hover:text-[var(--nova-text-primary)]"
              >
                <SwitchCamera className="h-3.5 w-3.5" />
              </button>
              {torchAvailable && (
                <button
                  type="button"
                  onClick={() => void toggleTorch()}
                  aria-label={t('settings.videoMemo.torch', 'Torch')}
                  aria-pressed={torchOn}
                  title={t('settings.videoMemo.torch', 'Torch')}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-md transition active:scale-90 ${
                    torchOn
                      ? 'border-amber-300 bg-amber-400 text-black'
                      : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)]/95 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                  }`}
                >
                  <Flashlight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
          <div className="flex w-full items-center gap-1.5 pointer-events-auto">
          {/* Cancel / Trash Button */}
          <button
            type="button"
            onClick={cancelRecording}
            className={`w-10 h-10 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0 ${
              isCanceling
                ? 'bg-red-500 text-[var(--nova-on-accent)] border-red-500 scale-110'
                : 'bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400'
            }`}
            title={t('videoMemo.cancel', 'Cancel')}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Live Video Frequency Console - compact like Telegram */}
          <div
            className={`flex-1 bg-[#181920]/95 border rounded-full px-3 py-1.5 flex items-center justify-between shadow-lg shadow-black/50 transition-colors min-w-0 ${
              isCanceling
                ? 'border-red-500/70 bg-red-950/30'
                : isLocked
                  ? 'border-emerald-400/50'
                  : 'border-[var(--nova-accent-color)]/50 focus-within:border-[var(--nova-accent-color)]'
            }`}
          >
            {/* Pulsing Beacon & Duration Counter */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative flex items-center justify-center">
                <span className={`w-2 h-2 rounded-full relative nova-rec-pulse ${isLocked ? 'bg-emerald-400' : 'bg-[var(--nova-accent-color)]'}`} />
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--nova-text-primary)] tracking-wider">
                {formatTime(recordingSeconds)}
              </span>
            </div>

            {/* Real-time Responsive Video Waveform (20 frequency bars - more compact) */}
            <div className="flex items-center gap-[1.5px] h-5 px-1.5 flex-1 justify-center max-w-[140px] overflow-hidden">
              {liveBars.slice(0, 20).map((height, idx) => (
                <span
                  key={idx}
                  style={{ height: `${height}%` }}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    isCanceling
                      ? 'bg-red-400'
                      : isLocked
                        ? 'bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.5)]'
                        : 'bg-[var(--nova-accent-color)] shadow-[0_0_4px_rgba(255,78,24,0.5)]'
                  }`}
                />
              ))}
            </div>

            {/* Slide guidance / locked label */}
            {isPushToTalkRef.current && !isLocked ? (
              <div
                className={`nova-caption font-medium flex items-center gap-1 transition-opacity shrink-0 ${
                  isCanceling ? 'text-red-400 font-bold' : 'text-[var(--nova-text-primary)]/60'
                }`}
              >
                <span>{isCanceling ? t('videoMemo.releaseToCancel', 'Release to cancel') : t('videoMemo.slideToCancelShort', '‹ cancel · lock ↑')}</span>
              </div>
            ) : (
              <span className={`nova-caption font-medium shrink-0 flex items-center gap-1 ${isLocked ? 'text-emerald-300' : 'text-[var(--nova-text-primary)]/50'}`}>
                {isLocked && <Lock className="w-2.5 h-2.5" />}
                {isLocked ? t('videoMemo.locked', 'Locked') : t('videoMemo.recording')}
              </span>
            )}
          </div>

          {/* Hands-Free Controls: Pause/Preview and Direct Send */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={stopAndPreview}
              className="w-10 h-10 rounded-full bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-md shrink-0"
              title={t('videoMemo.stopAndPreview', 'Stop and preview')}
            >
              <Square className="w-3 h-3 fill-[var(--nova-text-primary)] text-[var(--nova-text-primary)]" />
            </button>

            <button
              type="button"
              aria-label={t('videoMemo.send')}
              onClick={sendRecordingDirectly}
              className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)]"
              title={t('videoMemo.sendNow', 'Send now')}
            >
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
          </div>
        </div>
      );
      return portalContainer
        ? createPortal(recordingContent, portalContainer)
        : recordingContent;
    }

    // 3. DEFAULT IDLE VIDEO BUTTON
    return (
      <div className="relative shrink-0">
        <button
          type="button"
          aria-label={t('videoMemo.tapToRecord')}
          aria-busy={isStarting}
          onPointerDown={beginPointerGesture}
          disabled={disabled || isStarting}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-sm touch-manipulation disabled:opacity-60 disabled:cursor-wait shrink-0"
          title={t('videoMemo.oneHandHint', 'Hold to record video · slide up to lock · slide left to cancel')}
        >
          <Video className="w-4 h-4 text-[var(--nova-text-secondary)] group-hover:text-[var(--nova-accent-color)] transition-colors" />
        </button>
        {recordingError && (
          <span
            role="alert"
            className="absolute bottom-full right-0 z-50 mb-2 w-64 rounded-lg border border-red-400/25 bg-red-950/95 px-3 py-2 text-xs leading-relaxed text-red-100 shadow-xl"
          >
            {t('videoMemo.cameraUnavailable')}
          </span>
        )}
      </div>
    );
  }
);

VideoMemoInput.displayName = 'VideoMemoInput';
