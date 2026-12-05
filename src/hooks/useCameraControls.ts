import { useCallback, useState, type RefObject } from 'react';

export type CameraFacing = 'user' | 'environment';

interface TorchCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

/**
 * Front/rear camera switch and torch toggle for a live capture stream.
 *
 * Both act on the video track in place with `applyConstraints`, so a running
 * MediaRecorder keeps its stream instead of restarting. Browsers that refuse
 * the constraint keep the previous picture and the new facing is used the next
 * time capture starts.
 */
export function useCameraControls(streamRef: RefObject<MediaStream | null>) {
  const [facing, setFacing] = useState<CameraFacing>('user');
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const syncCapabilities = useCallback(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    const capabilities = track?.getCapabilities?.() as TorchCapabilities | undefined;
    setTorchAvailable(Boolean(capabilities?.torch));
    setTorchOn(false);
  }, [streamRef]);

  const switchCamera = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    const next: CameraFacing = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    setTorchOn(false);
    setTorchAvailable(false);
    if (!track) return;
    try {
      await track.applyConstraints({ facingMode: next });
      const capabilities = track.getCapabilities?.() as TorchCapabilities | undefined;
      setTorchAvailable(Boolean(capabilities?.torch));
    } catch {
      // The next recording starts with the new facing instead.
    }
  }, [facing, streamRef]);

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      // @ts-expect-error - torch is a non-standard constraint but widely supported
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchAvailable(false);
      setTorchOn(false);
    }
  }, [torchOn, streamRef]);

  const resetCamera = useCallback(() => {
    setTorchOn(false);
    setTorchAvailable(false);
  }, []);

  return {
    facing,
    torchAvailable,
    torchOn,
    syncCapabilities,
    switchCamera,
    toggleTorch,
    resetCamera,
  };
}

export default useCameraControls;
