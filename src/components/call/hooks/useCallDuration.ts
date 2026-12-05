import { useState, useEffect } from 'react';

interface UseCallDurationProps {
  isOpen: boolean;
  callStatus: 'connecting' | 'connected' | 'failed' | 'ended';
}

export function useCallDuration({ isOpen, callStatus }: UseCallDurationProps) {
  const [callDuration, setCallDuration] = useState<number>(0);

  // Reset duration when a new call opens.
  useEffect(() => {
    if (isOpen) {
      setCallDuration(0);
    }
  }, [isOpen]);

  // Duration timer - only runs when actually connected
  useEffect(() => {
    if (isOpen && callStatus === 'connected') {
      const timerRef = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(timerRef);
    }
  }, [isOpen, callStatus]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return { callDuration, formatTime };
}