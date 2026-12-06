import { useState, useCallback, useEffect, useRef } from 'react';

interface UseScreenSharingProps {
  localStream: MediaStream | null;
  localVideoRef: React.RefObject<HTMLVideoElement | null>;
}

export function useScreenSharing({ localStream, localVideoRef }: UseScreenSharingProps) {
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const screenTrackEndedRef = useRef<() => void>(null);

  const handleToggleScreenShare = useCallback(async function() {
    if (isScreenSharing) {
      // Stop screen sharing
      if (screenStream) {
        screenStream.getTracks().forEach((track) => track.stop());
        setScreenStream(null);
      }
      setIsScreenSharing(false);
      // Restore local camera
      if (localVideoRef.current && localStream) {
        localVideoRef.current.srcObject = localStream;
      }
    } else {
      // Start screen sharing
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' } as MediaTrackConstraints,
          audio: true,
        });
        setScreenStream(stream);
        setIsScreenSharing(true);
        // Replace local video with screen share
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        // Handle when user stops sharing via browser UI
        stream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          setScreenStream(null);
          if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
          }
        };
      } catch (err) {
        console.warn('Screen share cancelled or failed:', err);
      }
    }
  }, [isScreenSharing, screenStream, localStream, localVideoRef]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (screenStream) {
        screenStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [screenStream]);

  return {
    isScreenSharing,
    screenStream,
    handleToggleScreenShare,
  };
}

export default useScreenSharing;