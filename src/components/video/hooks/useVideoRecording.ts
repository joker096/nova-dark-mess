import { useState, useRef, useEffect, useCallback } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { trimVideoBlob } from '../../../lib/media/videoTrim';

interface UseVideoRecordingProps {
  onSendVideoMessage: (videoMessage: any) => void;
  onScheduleVideoMessage?: (videoMessage: any) => void;
  onActiveChange?: (isActive: boolean) => void;
  disabled?: boolean;
  t: (key: string) => string;
}

export function useVideoRecording({
  onSendVideoMessage,
  onScheduleVideoMessage,
  onActiveChange,
  disabled = false,
  t,
}: UseVideoRecordingProps) {
  const { t: tLang } = useLanguage();

  const [isRecording, setIsRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingError, setRecordingError] = useState(false);
  const [stagedVideo, setStagedVideo] = useState<any>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [isTrimming, setIsTrimming] = useState(false);

  // Recording refs
  const portalContainer = useRef<any>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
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
  const isCancelingRef = useRef(false);
  const recordingSecondsRef = useRef(0);

  const CANCEL_DRAG_THRESHOLD = 80;
  const LOCK_DRAG_THRESHOLD = 50;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const cleanupMedia = useCallback(() => {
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

    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = null;
    }
    videoChunksRef.current = [];
    stagedBlobRef.current = null;
  }, []);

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
  }, []);

  useEffect(() => {
    return () => {
      recordingRequestRef.current += 1;
      cleanupMedia();
    };
  }, [cleanupMedia]);

  const stopMediaRecorder = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) throw new Error('No active recorder');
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
      throw new Error('Recording empty');
    }
    stopCapture();
  }, [stopCapture]);

  const finalizeVideoData = useCallback(
    (durationSecs: number) => {
      const formattedDuration = formatTime(durationSecs);
      let width = 0;
      let height = 0;
      let thumbnail: string | undefined;

      if (videoChunksRef.current.length > 0) {
        const mime = mediaRecorderRef.current?.mimeType || 'video/webm';
        const blob = new Blob(videoChunksRef.current, { type: mime });
        if (blob.size === 0) throw new Error('Recording empty');
        try {
          if (blob.size > 0) {
            videoUrlRef.current = URL.createObjectURL(blob);
          }
        } catch {
          videoUrlRef.current = null;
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
        duration: formatTime(durationSecs),
        durationSeconds: durationSecs,
        url: videoUrlRef.current || '',
        thumbnail,
        width,
        height,
      };
    }, []
  );

  const stopAndPreview = useCallback(async () => {
    try {
      await stopMediaRecorder();
      const videoMessage = finalizeVideoData(Math.max(1, recordingSeconds));
      setIsRecording(false);
      return videoMessage;
    } catch {
      return null;
    }
  }, [cleanupMedia, finalizeVideoData, stopMediaRecorder]);

  const sendRecordingDirectly = useCallback(async () => {
    try {
      await stopMediaRecorder();
      const videoMessage = finalizeVideoData(Math.max(1, recordingSeconds));
      return videoMessage;
    } catch {
      return null;
    }
  }, [cleanupMedia, finalizeVideoData, stopMediaRecorder]);

  const cancelRecording = useCallback(() => {
    cleanupMedia();
    setIsStarting(false);
    setIsRecording(false);
    setRecordingSeconds(0);
    setStagedVideo(null);
  }, [cleanupMedia]);

  const startRecording = useCallback(async () => {
    if (disabled || isStartingRef.current || isRecordingRef.current) return;
    
    isStartingRef.current = true;
    setIsStarting(true);
    setRecordingError(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });

      videoStreamRef.current = stream;
      micStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : 'video/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      videoChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          videoChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        // Handled by stopMediaRecorder
      };

      recorder.start(100);
      isRecordingRef.current = true;
      setIsRecording(true);
      setIsStarting(false);
      isStartingRef.current = false;

      if (onActiveChange) onActiveChange(true);

      const startTime = Date.now();
      timerIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        setRecordingSeconds(elapsed);
        recordingSecondsRef.current = elapsed;
      }, 200);

    } catch (error) {
      console.error('Failed to start video recording:', error);
      setRecordingError(true);
      setIsStarting(false);
      isStartingRef.current = false;
      cleanupMedia();
    }
  }, [disabled, cleanupMedia, onActiveChange]);

  return {
    // State
    isRecording,
    setIsRecording,
    isStarting,
    setIsStarting,
    isLocked,
    setIsLocked,
    isCanceling,
    setIsCanceling,
    recordingSeconds,
    setRecordingSeconds,
    recordingError,
    setRecordingError,
    stagedVideo,
    setStagedVideo,
    trimStart,
    setTrimStart,
    trimEnd,
    setTrimEnd,
    isTrimming,
    setIsTrimming,

    // Refs
    videoStreamRef,
    micStreamRef,
    mediaRecorderRef,
    videoUrlRef,
    videoChunksRef,
    stagedBlobRef,
    videoElementRef,
    trimTrackRef,
    trimPreviewRef,
    timerIntervalRef,
    recordingRequestRef,
    isRecordingRef,
    isStartingRef,
    isLockedRef,
    isCancelingRef,
    recordingSecondsRef,

    // Constants
    CANCEL_DRAG_THRESHOLD,
    LOCK_DRAG_THRESHOLD,

    // Functions
    formatTime,
    cleanupMedia,
    stopCapture,
    stopMediaRecorder,
    finalizeVideoData,
    stopAndPreview,
    sendRecordingDirectly,
    cancelRecording,
    startRecording,
  };
};