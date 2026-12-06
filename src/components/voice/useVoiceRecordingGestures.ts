import { useRef, useCallback, useEffect } from 'react';

interface UseVoiceRecordingGesturesProps {
  isRecordingRef: React.RefObject<boolean>;
  isStartingRef: React.RefObject<boolean>;
  isLockedRef: React.RefObject<boolean>;
  isPushToTalkRef: React.RefObject<boolean>;
  isHeldRef: React.RefObject<boolean>;
  isCancelingRef: React.RefObject<boolean>;
  holdTimeoutRef: React.RefObject<NodeJS.Timeout | null>;
  pointerStartPosRef: React.RefObject<{ x: number; y: number } | null>;
  setIsSlidingUp: (value: boolean) => void;
  setIsCanceling: (value: boolean) => void;
  setIsLocked: (value: boolean) => void;
  setIsPushToTalk: (value: boolean) => void;
  setSlideOffset: (value: number) => void;
  cancelRecording: () => void;
  sendRecordingDirectly: () => void;
  startRecording: (pushToTalk: boolean) => void;
  t: (key: string) => string;
}

const CANCEL_DRAG_THRESHOLD = 80;
const LOCK_DRAG_THRESHOLD = 50;

export const useVoiceRecordingGestures = ({
  isRecordingRef,
  isStartingRef,
  isLockedRef,
  isPushToTalkRef,
  isHeldRef,
  isCancelingRef,
  holdTimeoutRef,
  pointerStartPosRef,
  setIsSlidingUp,
  setIsCanceling,
  setIsLocked,
  setIsPushToTalk,
  setSlideOffset,
  cancelRecording,
  sendRecordingDirectly,
  startRecording,
  t,
}: UseVoiceRecordingGesturesProps) => {
  const detachGestureListeners = useCallback(() => {
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerCancel);
  }, []);

  const onWindowPointerMove = useCallback((e: PointerEvent) => {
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
      const shouldCancel = offset >= 80;
      const wasCanceling = isCancelingRef.current;
      setIsCanceling(shouldCancel);
      isCancelingRef.current = shouldCancel;
      if (shouldCancel && !wasCanceling && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(50);
      }
    }

    const shouldShowLockHint = deltaY >= 12 && !isCancelingRef.current;
    setIsSlidingUp(shouldShowLockHint);

    if (deltaY >= 50 && !isCancelingRef.current) {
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
  }, [
    isRecordingRef,
    isPushToTalkRef,
    isLockedRef,
    isCancelingRef,
    holdTimeoutRef,
    pointerStartPosRef,
    setIsSlidingUp,
    setIsCanceling,
    setIsLocked,
    setIsPushToTalk,
    setSlideOffset,
    detachGestureListeners,
  ]);

  const onWindowPointerUp = useCallback(() => {
    holdTimeoutRef.current && clearTimeout(holdTimeoutRef.current);
    holdTimeoutRef.current = null;
    detachGestureListeners();
    setIsSlidingUp(false);

    const wasHeld = isHeldRef.current;
    isHeldRef.current = false;
    pointerStartPosRef.current = null;

    if (isLockedRef.current) return;

    if (isStartingRef.current && isPushToTalkRef.current) {
      setIsPushToTalk(false);
      isPushToTalkRef.current = false;
      return;
    }

    if (isRecordingRef.current && isPushToTalkRef.current) {
      if (isCancelingRef.current) {
        cancelRecording();
      } else {
        void sendRecordingDirectly();
      }
      return;
    }

    if (!wasHeld && !isRecordingRef.current && !isStartingRef.current) {
      void startRecording(false);
    }
  }, [
    holdTimeoutRef,
    detachGestureListeners,
    setIsSlidingUp,
    isHeldRef,
    isLockedRef,
    isStartingRef,
    isPushToTalkRef,
    isRecordingRef,
    isCancelingRef,
    cancelRecording,
    sendRecordingDirectly,
    startRecording,
  ]);

  const onWindowPointerCancel = useCallback(() => {
    holdTimeoutRef.current && clearTimeout(holdTimeoutRef.current);
    holdTimeoutRef.current = null;
    detachGestureListeners();
    setIsSlidingUp(false);
    pointerStartPosRef.current = null;
    isHeldRef.current = false;

    if (isLockedRef.current) return;

    if (isStartingRef.current && isPushToTalkRef.current) {
      setIsPushToTalk(false);
      isPushToTalkRef.current = false;
      return;
    }
    if (isRecordingRef.current && isPushToTalkRef.current) {
      cancelRecording();
    }
  }, [
    holdTimeoutRef,
    detachGestureListeners,
    setIsSlidingUp,
    isLockedRef,
    isStartingRef,
    isPushToTalkRef,
    isRecordingRef,
    isHeldRef,
    cancelRecording,
  ]);

  const beginPointerGesture = useCallback((e: React.PointerEvent) => {
    // This should be implemented in the parent component
  }, []);

  useEffect(() => () => detachGestureListeners(), []);

  return {
    detachGestureListeners,
    onWindowPointerMove,
    onWindowPointerUp,
    onWindowPointerCancel,
    beginPointerGesture,
  };
};