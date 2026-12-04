import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from 'react';
import { createPortal } from 'react-dom';
import { IconVideo as Video, IconTrashX as Trash2, IconSend as Send, IconSquare as Square, IconRefresh as Refresh, IconRotate as Rotate, IconCameraRotate as SwitchCamera, IconBulb as Flashlight } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { VideoMessageData } from '../types/messenger';
import { useRecordingPortal } from '../hooks/useRecordingPortal';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { useCameraControls } from '../hooks/useCameraControls';
import { trimVideoBlob } from '../lib/media/videoTrim';

export interface VideoMessageInputHandle {
  startRecording: () => void;
  stopAndPreview: () => void;
  sendRecordingDirectly: () => void;
  cancelRecording: () => void;
}

export interface VideoMessageInputProps {
  onSendVideoMessage: (videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => void;
  onScheduleVideoMessage?: (videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => void;
  onActiveChange?: (isActive: boolean) => void;
  disabled?: boolean;
}

export const VideoMessageInput = forwardRef<VideoMessageInputHandle, VideoMessageInputProps>(
  ({ onSendVideoMessage, onScheduleVideoMessage, onActiveChange, disabled = false }, ref) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isStarting, setIsStarting] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [isCanceling, setIsCanceling] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const [recordingError, setRecordingError] = useState(false);
    const [stagedVideo, setStagedVideo] = useState<{
      url: string;
      thumbnail?: string;
      duration: string;
      durationSeconds: number;
      width?: number;
      height?: number;
    } | null>(null);
    const [trimStart, setTrimStart] = useState(0);
    const [trimEnd, setTrimEnd] = useState(0);
    const [isTrimming, setIsTrimming] = useState(false);
    const { t } = useLanguage();

    // Recording overlay lives in a portal so the composer keeps its size.
    const portalContainer = useRecordingPortal('video-message-recording-portal');
    const videoStreamRef = useRef<MediaStream | null>(null);
    const {
      facing: cameraFacing,
      torchAvailable,
      torchOn,
      syncCapabilities,
      switchCamera,
      toggleTorch,
      resetCamera,
    } = useCameraControls(videoStreamRef);

    const micStreamRef = useRef<MediaStream | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const videoUrlRef = useRef<string | null>(null);
    const videoChunksRef = useRef<Blob[]>([]);
    const stagedBlobRef = useRef<Blob | null>(null);
    const videoElementRef = useRef<HTMLVideoElement | null>(null);
    const trimTrackRef = useRef<HTMLDivElement | null>(null);
    const trimPreviewRef = useRef<HTMLVideoElement | null>(null);

    const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const recordingRequestRef = useRef(0);
    const isRecordingRef = useRef(false);
    const isStartingRef = useRef(false);
    const isLockedRef = useRef(false);

    const CANCEL_DRAG_THRESHOLD = 80;
    const LOCK_DRAG_THRESHOLD = 50;

    const formatTime = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Stops capture but keeps the recorded blob: finalizeVideoData() needs the
    // chunks and cleanupMedia() revokes the URL the sent message plays from.
    const stopCapture = useCallback(() => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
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
      videoStreamRef.current = null;
      resetCamera();
    }, [resetCamera]);

    const cleanupMedia = useCallback(() => {
      stopCapture();
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = null;
      }
      videoChunksRef.current = [];
    }, [stopCapture]);

    useEffect(() => {
      return () => {
        recordingRequestRef.current += 1;
        cleanupMedia();
      };
    }, [cleanupMedia]);

    useEffect(() => {
      onActiveChange?.(isRecording || stagedVideo !== null);
    }, [isRecording, stagedVideo, onActiveChange]);

    const startRecording = useCallback(async () => {
      cleanupMedia();
      setStagedVideo(null);
      stagedBlobRef.current = null;
      setTrimStart(0);
      setTrimEnd(0);
      setRecordingError(false);
      setIsStarting(true);
      isStartingRef.current = true;
      setRecordingSeconds(0);
      setIsCanceling(false);
      setIsRecording(false);
      isRecordingRef.current = false;
      const requestId = ++recordingRequestRef.current;

      try {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          throw new Error(t('settings.videoMemo.recordingNotSupported'));
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: cameraFacing, width: 1280, height: 720 },
          audio: true,
        });
        if (requestId !== recordingRequestRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        micStreamRef.current = stream;
        videoStreamRef.current = stream;
        syncCapabilities();
        const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) videoChunksRef.current.push(event.data);
        };
        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.start(100);

        setIsRecording(true);
        isRecordingRef.current = true;
        timerIntervalRef.current = setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(40);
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

    const finalizeVideoData = useCallback(
      (durationSecs: number) => {
        const formattedDuration = formatTime(durationSecs);
        let width = 0;
        let height = 0;
        let thumbnail: string | undefined;

        if (videoChunksRef.current.length > 0) {
          const mime = mediaRecorderRef.current?.mimeType || 'video/webm';
          const blob = new Blob(videoChunksRef.current, { type: mime });
          if (blob.size === 0) throw new Error(t('settings.videoMemo.recordingEmpty'));
          try {
            if (blob.size > 0) {
              videoUrlRef.current = URL.createObjectURL(blob);
              stagedBlobRef.current = blob;
            }
          } catch {
            videoUrlRef.current = null;
            stagedBlobRef.current = null;
          }

          if (videoElementRef.current) {
            width = videoElementRef.current.videoWidth;
            height = videoElementRef.current.videoHeight;
          }

          try {
            const canvas = document.createElement('canvas');
            const video = videoElementRef.current;
            if (video) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                thumbnail = canvas.toDataURL('image/jpeg', 0.8);
              }
            }
          } catch {
            thumbnail = undefined;
          }
        }

        return {
          duration: formattedDuration,
          durationSeconds: durationSecs,
          url: videoUrlRef.current || '',
          thumbnail,
          width,
          height,
        };
      },
      []
    );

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
      if (!videoChunksRef.current.some((chunk) => chunk.size > 0)) {
        throw new Error(t('settings.videoMemo.recordingEmpty'));
      }
      stopCapture();
    }, [stopCapture]);

    const stopAndPreview = useCallback(async () => {
      try {
        await stopMediaRecorder();
        const videoMessage = finalizeVideoData(Math.max(1, recordingSeconds));
        setIsRecording(false);
        isRecordingRef.current = false;
        setStagedVideo(videoMessage);
        setTrimStart(0);
        setTrimEnd(videoMessage.durationSeconds);

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(30);
        }
      } catch {
        cleanupMedia();
        setIsRecording(false);
        isRecordingRef.current = false;
        setRecordingError(true);
      }
    }, [cleanupMedia, finalizeVideoData, stopMediaRecorder, recordingSeconds]);

    const sendRecordingDirectly = useCallback(async () => {
      try {
        await stopMediaRecorder();
        const videoMessage = finalizeVideoData(Math.max(1, recordingSeconds));
        setIsRecording(false);
        isRecordingRef.current = false;
        onSendVideoMessage(videoMessage);
        // The message owns the blob URL now; unmount cleanup must not revoke it.
        videoUrlRef.current = null;

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(50);
        }
      } catch {
        cleanupMedia();
        setIsRecording(false);
        isRecordingRef.current = false;
        setRecordingError(true);
      }
    }, [cleanupMedia, finalizeVideoData, onSendVideoMessage, stopMediaRecorder]);

    const cancelRecording = useCallback(() => {
      recordingRequestRef.current += 1;
      cleanupMedia();
      setIsStarting(false);
      isStartingRef.current = false;
      setIsRecording(false);
      isRecordingRef.current = false;
      isLockedRef.current = false;
      setIsLocked(false);
      setRecordingSeconds(0);
      setStagedVideo(null);
      setTrimStart(0);
      setTrimEnd(0);
      stagedBlobRef.current = null;
      setIsCanceling(false);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 50, 30]);
      }
    }, [cleanupMedia]);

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

    const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null);
    const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isHeldRef = useRef(false);
    // const isPushToTalkRef = useRef(false);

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

      if (isLockedRef.current) return;

      if (deltaX < 0) {
        const offset = Math.abs(deltaX);
        const shouldCancel = offset >= CANCEL_DRAG_THRESHOLD;
        setIsCanceling(shouldCancel);
      }

      const shouldShowLockHint = deltaY >= 12 && !isCanceling;
      if (deltaY >= LOCK_DRAG_THRESHOLD && !isCanceling) {
        isLockedRef.current = true;
        setIsLocked(true);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([15, 30, 15]);
        }
      }
    }

    function onWindowPointerUp() {
      holdTimeoutRef.current && clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
      detachGestureListeners();

      const wasHeld = isHeldRef.current;
      isHeldRef.current = false;
      pointerStartPosRef.current = null;

      if (isLockedRef.current) return;

      if (isStartingRef.current) {
        return;
      }
      if (isRecordingRef.current) {
        if (isCanceling) {
          cancelRecording();
        } else {
          void sendRecordingDirectly();
        }
        return;
      }

      if (!wasHeld && !isRecordingRef.current && !isStartingRef.current) {
        void startRecording();
      }
    }

    function onWindowPointerCancel() {
      holdTimeoutRef.current && clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
      detachGestureListeners();
      pointerStartPosRef.current = null;
      isHeldRef.current = false;

      if (isLockedRef.current) return;
      if (isStartingRef.current) {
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

      const begin = () => {
        isHeldRef.current = true;
        void startRecording();
      };
      begin();
    };

    const trimDuration = stagedVideo ? Math.max(1, stagedVideo.durationSeconds) : 1;
    const isTrimmed =
      Boolean(stagedVideo) && (trimStart > 0.05 || trimEnd < trimDuration - 0.05);

    const beginTrimDrag = (handle: 'start' | 'end') => (event: React.PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const track = trimTrackRef.current;
      if (!track) return;
      const move = (clientX: number) => {
        const rect = track.getBoundingClientRect();
        if (rect.width <= 0) return;
        const value = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * trimDuration;
        if (handle === 'start') setTrimStart(Math.min(value, trimEnd - 0.5));
        else setTrimEnd(Math.max(value, trimStart + 0.5));
      };
      move(event.clientX);
      const onMove = (moveEvent: PointerEvent) => move(moveEvent.clientX);
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };

    const prepareStagedVideo = useCallback(async () => {
      if (!stagedVideo) return null;
      if (!isTrimmed || !stagedBlobRef.current) return stagedVideo;
      setIsTrimming(true);
      const trimmed = await trimVideoBlob(stagedBlobRef.current, trimStart, trimEnd);
      setIsTrimming(false);
      if (!trimmed) return stagedVideo;
      const durationSeconds = Math.max(1, Math.round(trimEnd - trimStart));
      const next = {
        ...stagedVideo,
        url: URL.createObjectURL(trimmed),
        duration: formatTime(durationSeconds),
        durationSeconds,
      };
      setStagedVideo(next);
      return next;
    }, [stagedVideo, isTrimmed, trimStart, trimEnd]);

    const sendStagedVideo = async () => {
      const video = await prepareStagedVideo();
      if (!video) return;
      onSendVideoMessage(video);
      // The message now owns the blob URL; keep unmount cleanup from revoking it.
      videoUrlRef.current = null;
      setStagedVideo(null);
      setTrimStart(0);
      setTrimEnd(0);
    };

    const scheduleStagedVideo = async () => {
      if (!onScheduleVideoMessage) return;
      const video = await prepareStagedVideo();
      if (!video) return;
      onScheduleVideoMessage(video);
      setStagedVideo(null);
      setTrimStart(0);
      setTrimEnd(0);
    };

    if (stagedVideo) {
      return (
        <div className="flex w-full flex-col gap-2 animate-in fade-in duration-200 select-none">
          <div className="flex items-center gap-2 w-full">
          <button
            type="button"
            onClick={() => setStagedVideo(null)}
            className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400 flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0`}
            title={t('settings.videoMemo.discardRecording')}
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#1a1b24] border border-[var(--nova-accent-color)]/45 shadow-lg shadow-black/50 shrink-0">
            {stagedVideo.url && (
              <video
                ref={videoElementRef}
                src={stagedVideo.url}
                autoPlay
                muted
                playsInline
                loop
                className="w-full h-full object-cover"
                aria-label={t('settings.videoMemo.videoPreview')}
              />
            )}
            {stagedVideo.thumbnail && !stagedVideo.url && (
              <img
                src={stagedVideo.thumbnail}
                alt={t('chat.videoMessage')}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 flex items-center justify-center text-[var(--nova-text-primary)] shrink-0">
                <Video className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <span className="nova-caption font-mono font-semibold text-[var(--nova-text-secondary)] block">
              {stagedVideo.duration} • {stagedVideo.width ? `${stagedVideo.width}×${stagedVideo.height}` : 'Video'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => startRecording()}
            className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-color)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0`}
            title={t('settings.videoMemo.rerecordVideoNote')}
          >
            <Refresh className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={t('videoMemo.send')}
            onClick={() => {
              void sendStagedVideo();
            }}
            disabled={isTrimming}
            onPointerDown={() => {
              holdTimeoutRef.current = setTimeout(() => {
                void scheduleStagedVideo();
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
              if (onScheduleVideoMessage) {
                e.preventDefault();
                void scheduleStagedVideo();
              }
            }}
            className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] touch-manipulation`}
            title={t('settings.videoMemo.sendVideoNote')}
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
          </div>

          <div className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/70 p-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="nova-caption font-medium text-[var(--nova-text-secondary)]">
                {isTrimming
                  ? t('settings.videoMemo.trimming', 'Trimming…')
                  : t('settings.videoMemo.trimVideo', 'Trim video')}
              </span>
              <span className="nova-caption font-mono text-[var(--nova-text-primary)]">
                {formatTime(Math.round(trimStart))} – {formatTime(Math.round(trimEnd))}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <video
                ref={trimPreviewRef}
                src={stagedVideo.url}
                muted
                playsInline
                loop
                className="h-16 w-24 shrink-0 rounded-lg bg-black object-contain"
                aria-hidden="true"
                onLoadedMetadata={(event) => {
                  event.currentTarget.currentTime = trimStart;
                }}
                onTimeUpdate={(event) => {
                  if (event.currentTarget.currentTime >= trimEnd) {
                    event.currentTarget.currentTime = trimStart;
                  }
                }}
              />
              <div ref={trimTrackRef} className="relative h-10 flex-1 touch-none select-none">
                <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--nova-overlay-medium)]" />
                <div
                  className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--nova-accent-color)]"
                  style={{
                    left: `${Math.min(100, Math.max(0, (trimStart / trimDuration) * 100))}%`,
                    right: `${100 - Math.min(100, Math.max(0, (trimEnd / trimDuration) * 100))}%`,
                  }}
                />
                <button
                  type="button"
                  aria-label={t('settings.videoMemo.trimStart', 'Trim start')}
                  onPointerDown={beginTrimDrag('start')}
                  className="absolute top-1/2 h-8 w-1.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full bg-[var(--nova-text-primary)] shadow-md transition hover:scale-y-110"
                  style={{ left: `${Math.min(100, Math.max(0, (trimStart / trimDuration) * 100))}%` }}
                />
                <button
                  type="button"
                  aria-label={t('settings.videoMemo.trimEnd', 'Trim end')}
                  onPointerDown={beginTrimDrag('end')}
                  className="absolute top-1/2 h-8 w-1.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full bg-[var(--nova-text-primary)] shadow-md transition hover:scale-y-110"
                  style={{ left: `${Math.min(100, Math.max(0, (trimEnd / trimDuration) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (isRecording) {
      const recordingContent = (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pointer-events-none select-none animate-in fade-in duration-200">
          {isLocked && (
            <div className="flex justify-end gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => void switchCamera()}
                aria-label={t('settings.videoMemo.switchCamera', 'Switch camera')}
                title={t('settings.videoMemo.switchCamera', 'Switch camera')}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface-high)]/95 text-[var(--nova-text-secondary)] shadow-md transition active:scale-90 hover:text-[var(--nova-text-primary)]"
              >
                <SwitchCamera className="h-4 w-4" />
              </button>
              {torchAvailable && (
                <button
                  type="button"
                  onClick={() => void toggleTorch()}
                  aria-label={t('settings.videoMemo.torch', 'Torch')}
                  aria-pressed={torchOn}
                  title={t('settings.videoMemo.torch', 'Torch')}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md transition active:scale-90 ${
                    torchOn
                      ? 'border-amber-300 bg-amber-400 text-black'
                      : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)]/95 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                  }`}
                >
                  <Flashlight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
          <div className="flex w-full items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={cancelRecording}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0 ${
              isCanceling
                ? 'bg-red-500 text-[var(--nova-on-accent)] border-red-500 scale-110'
                : 'bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400'
            }`}
            title={t('videoMemo.cancel', 'Cancel')}
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div
            className={`flex-1 bg-[#181920]/95 border rounded-full px-4 py-2 flex items-center justify-between shadow-lg shadow-black/50 transition-colors min-w-0 ${
              isCanceling
                ? 'border-red-500/70 bg-red-950/30'
                : isLocked
                ? 'border-emerald-400/50'
                : 'border-[var(--nova-accent-color)]/50 focus-within:border-[var(--nova-accent-color)]'
            }`}
          >
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative flex items-center justify-center">
                <span className={`w-2.5 h-2.5 rounded-full relative nova-rec-pulse ${isLocked ? 'bg-emerald-400' : 'bg-[var(--nova-accent-color)]'}`} />
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--nova-text-primary)] tracking-wider">
                {formatTime(recordingSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className={`nova-caption font-medium flex items-center gap-1 ${isLocked ? 'text-emerald-300' : 'text-[var(--nova-text-primary)]/50'}`}>
                {isLocked && <Rotate className="w-3 h-3" />}
                {isLocked ? t('videoMemo.locked', 'Locked') : t('videoMemo.recording')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={stopAndPreview}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-md shrink-0"
              title={t('videoMemo.stopAndPreview', 'Stop and preview')}
            >
              <Square className="w-3.5 h-3.5 fill-[var(--nova-text-primary)] text-[var(--nova-text-primary)]" />
            </button>

            <button
              type="button"
              aria-label={t('videoMemo.send')}
              onClick={sendRecordingDirectly}
              className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)]`}
              title={t('videoMemo.sendNow', 'Send now')}
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </div>
          </div>
        </div>
      );
      return portalContainer
        ? createPortal(recordingContent, portalContainer)
        : recordingContent;
    }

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

VideoMessageInput.displayName = 'VideoMessageInput';

export default VideoMessageInput;