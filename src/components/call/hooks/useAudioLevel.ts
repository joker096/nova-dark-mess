import { useState, useEffect, useRef, useCallback } from 'react';

interface UseAudioLevelProps {
  isOpen: boolean;
  callStatus: 'connecting' | 'connected' | 'failed' | 'ended';
  remoteStream: MediaStream | null;
}

export function useAudioLevel({ isOpen, callStatus, remoteStream }: UseAudioLevelProps) {
  const [remoteAudioLevel, setRemoteAudioLevel] = useState<number>(3);
  const animationFrameIdRef = useRef<number | undefined>(undefined);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    if (!isOpen || callStatus !== 'connected' || !remoteStream) return;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = audioContext;
    const source = audioContext.createMediaStreamSource(remoteStream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyserRef.current = analyser;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    dataArrayRef.current = dataArray;

    const checkAudioLevel = useCallback(() => {
      if (!isOpen || callStatus !== 'connected') {
        audioContext.close();
        return;
      }
      const analyser = analyserRef.current;
      const dataArray = dataArrayRef.current;
      if (!analyser || !dataArray) return;
      analyser.getByteFrequencyData(dataArray as Uint8Array<ArrayBuffer>);
      const average = dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length;
      // Map 0-255 to 1-5 scale
      setRemoteAudioLevel(Math.max(1, Math.min(5, Math.round((average / 255) * 5))));
      animationFrameIdRef.current = requestAnimationFrame(checkAudioLevel);
    }, [isOpen, callStatus]);

    checkAudioLevel();

    return () => {
      if (animationFrameIdRef.current !== undefined) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      audioContext.close();
    };
  }, [isOpen, callStatus, remoteStream]);

  return { remoteAudioLevel };
}