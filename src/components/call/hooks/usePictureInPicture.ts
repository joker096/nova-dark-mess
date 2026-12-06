import { useState, useRef, useCallback, useEffect } from 'react';

interface UsePictureInPictureProps {
  remoteStream: MediaStream | null;
  isVoiceCall: boolean;
}

export function usePictureInPicture({ remoteStream, isVoiceCall }: UsePictureInPictureProps) {
  const [isPipMode, setIsPipMode] = useState(false);
  const pipWindow = useRef<Window | null>(null);

  const togglePip = useCallback(async () => {
    if (typeof documentPictureInPicture === 'undefined' || isVoiceCall) return;

    try {
      if (isPipMode) {
        // Exit PiP
        pipWindow.current?.close();
        setIsPipMode(false);
        pipWindow.current = null;
      } else {
        // Enter PiP
        const pip = await documentPictureInPicture.requestWindow({
          width: 320,
          height: 568,
          disallowReturnToOpener: true,
        });

        pipWindow.current = pip;

        // Clone the remote video to PiP window
        if (remoteStream) {
          const pipVideo = pip.document.createElement('video');
          pipVideo.srcObject = remoteStream;
          pipVideo.autoPlay = true;
          pipVideo.playsInline = true;
          pipVideo.style.width = '100%';
          pipVideo.style.height = '100%';
          pipVideo.style.objectFit = 'cover';
          pip.document.body.style.margin = '0';
          pip.document.body.style.background = '#000';
          pip.document.body.appendChild(pipVideo);

          // Add basic styles
          const style = pip.document.createElement('style');
          style.textContent = `
            body { margin: 0; background: #000; overflow: hidden; }
            video { width: 100%; height: 100%; object-fit: cover; }
          `;
          pip.document.head.appendChild(style);
        }

        pip.addEventListener('pagehide', () => {
          setIsPipMode(false);
          pipWindow.current = null;
        });

        setIsPipMode(true);
      }
    } catch (err) {
      console.warn('PiP failed:', err);
    }
  }, [isPipMode, isVoiceCall, remoteStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pipWindow.current) {
        pipWindow.current.close();
        pipWindow.current = null;
      }
    };
  }, []);

  return {
    isPipMode,
    togglePip,
  };
}