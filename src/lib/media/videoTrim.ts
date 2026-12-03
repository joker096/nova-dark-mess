/**
 * Cuts a recorded video blob down to `[startSec, endSec]` without a server.
 *
 * The browser's own `HTMLMediaElement.captureStream()` supplies the audio and
 * video tracks of the element as it plays the selected range, and a
 * `MediaRecorder` writes them into a new WebM blob. Nothing is re-encoded by
 * hand, so the result keeps the original picture and sound.
 *
 * Returns `null` when the browser cannot capture an element stream or the
 * capture fails. Callers keep the untrimmed recording in that case rather than
 * blocking the send.
 */
export async function trimVideoBlob(
  blob: Blob,
  startSec: number,
  endSec: number,
  mimeType = 'video/webm;codecs=vp8,opus',
): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined' || typeof document === 'undefined') return null;
  const requested = endSec - startSec;
  if (!Number.isFinite(requested) || requested < 0.25) return null;

  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.style.position = 'fixed';
  video.style.left = '-9999px';
  video.style.top = '0';
  video.style.width = '1px';
  video.style.height = '1px';
  video.style.pointerEvents = 'none';
  document.body.appendChild(video);

  let stream: MediaStream | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Failed to load recording'));
    });

    const duration = Number.isFinite(video.duration) ? video.duration : endSec;
    const trimStart = Math.max(0, Math.min(startSec, Math.max(0, duration - 0.25)));
    const trimEnd = Math.max(trimStart + 0.25, Math.min(endSec, duration));

    video.currentTime = trimStart;
    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error('Failed to seek recording'));
    });

    const capture = (
      video as HTMLVideoElement & { captureStream?: () => MediaStream }
    ).captureStream;
    if (typeof capture !== 'function') return null;
    stream = capture.call(video);
    if (!stream || stream.getTracks().length === 0) return null;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType });
    } catch {
      recorder = new MediaRecorder(stream);
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(100);
    try {
      await video.play();
    } catch {
      recorder.stop();
      await stopped;
      return null;
    }

    await new Promise((resolve) => setTimeout(resolve, Math.round((trimEnd - trimStart) * 1000)));
    video.pause();
    recorder.stop();
    await stopped;

    const result = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
    return result.size > 0 ? result : null;
  } catch {
    return null;
  } finally {
    video.pause();
    stream?.getTracks().forEach((track) => track.stop());
    video.remove();
    URL.revokeObjectURL(url);
  }
}
