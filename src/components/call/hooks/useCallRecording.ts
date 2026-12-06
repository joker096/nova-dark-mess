import { useState, useRef, useCallback, useEffect } from 'react';
import { buildCallRecordingStream, CallRecorder, downloadCallRecording } from '../../../lib/callRecording';
import type { TFunction } from 'i18next';

interface UseCallRecordingProps {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  callStatus: 'connecting' | 'connected' | 'failed' | 'ended';
  t: TFunction<'translation', undefined>;
}

export function useCallRecording({
  localStream,
  remoteStream,
  callStatus,
  t,
}: UseCallRecordingProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [showRecordingConsent, setShowRecordingConsent] = useState(false);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const [recordingStartedAt, setRecordingStartedAt] = useState<Date | null>(null);

  const recorderRef = useRef<CallRecorder | null>(null);
  const recordingStartedAtRef = useRef<Date | null>(null);

  const stopRecording = useCallback(async (download = true) => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;

    try {
      const blob = await recorder.stop();
      recorderRef.current = null;
      setIsRecording(false);
      if (download && recordingStartedAtRef.current) {
        downloadCallRecording(blob, recordingStartedAtRef.current);
      }
    } catch {
      setRecordingError(t('videoCall.recordingFailed'));
    } finally {
      recordingStartedAtRef.current = null;
    }
  }, [t]);

  useEffect(() => {
    if (!localStream && !remoteStream) {
      void stopRecording(false);
      setShowRecordingConsent(false);
      setRecordingConsent(false);
    }
  }, [localStream, remoteStream]);

  useEffect(() => {
    return () => {
      void stopRecording(false);
    };
  }, []);

  const requestRecording = useCallback(() => {
    setRecordingError('');
    if (!CallRecorder.isSupported()) {
      setRecordingError(t('videoCall.recordingUnsupported'));
      return;
    }
    setRecordingConsent(false);
    setShowRecordingConsent(true);
  }, [t]);

  const startRecording = useCallback(() => {
    if (!recordingConsent) return;

    const stream = buildCallRecordingStream(localStream, remoteStream);
    if (stream.getTracks().length === 0) {
      setRecordingError(t('videoCall.recordingNoMedia'));
      setShowRecordingConsent(false);
      return;
    }

    try {
      const recorder = new CallRecorder();
      recorder.start(stream);
      recorderRef.current = recorder;
      recordingStartedAtRef.current = new Date();
      setIsRecording(true);
      setShowRecordingConsent(false);
      setRecordingError('');
    } catch {
      setRecordingError(t('videoCall.recordingFailed'));
      setShowRecordingConsent(false);
    }
  }, [recordingConsent, localStream, remoteStream, t]);

  return {
    isRecording,
    showRecordingConsent,
    setShowRecordingConsent,
    recordingConsent,
    setRecordingConsent,
    recordingError,
    setRecordingError,
    requestRecording,
    startRecording,
    stopRecording,
  };
}