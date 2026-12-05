import { useState, useEffect, useRef, useCallback } from 'react';

interface UseAudioLevelProps {
  isOpen: boolean;
  callStatus: 'connecting' | 'connected' | 'failed' | 'ended';
  remoteStream: MediaStream | null;
}

export function useAudioLevel({ isOpen, callStatus, remoteStream }: UseAudioLevelProps) {
  const [remoteAudioLevel, setRemoteAudioLevel] = useState<number>(3);
  const animationFrameIdRef = useRef<number>();

  useEffect(() => {
    if (!isOpen || callStatus !== 'connected' || !remoteStream) return;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(remoteStream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const checkAudioLevel = useCallback(() => {
      if (!isOpen || callStatus !== 'connected') {
        audioContext.close();
        return;
      }
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length;
      // Map 0-255 to 1-5 scale
      setRemoteAudioLevel(Math.max(1, Math.min(5, Math.round((average / 255) * 5))));
      animationFrameIdRef.current = requestAnimationFrame(checkAudioLevel);
    }, [isOpen, callStatus, analyser, dataArray]);

    checkAudioLevel();

    return () => {
      cancelAnimationFrame(animationFrameIdRef.current);
      audioContext.close();
    };
  }, [isOpen, callStatus, remoteStream]);

  return { remoteAudioLevel };
}