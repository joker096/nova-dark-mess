/**
 * Client-side video compression before sending.
 *
 * Re-encodes a video file by playing it into an offscreen <video> element,
 * capturing frames via canvas.captureStream(), and recording them with
 * MediaRecorder into WebM at a bounded bitrate.
 *
 * All temporary media resources are released in a finally block, including
 * when decoding, recording, seeking, or canvas capture fails.
 */

export interface VideoCompressOptions {
  maxDimension?: number;
  bitrate?: number;
  fps?: number;
  mimeType?: string;
}

const DEFAULT_BITRATE = 1_500_000;
const DEFAULT_FPS = 30;
const DEFAULT_MAX_DIMENSION = 720;

function releaseVideo(video: HTMLVideoElement, objectUrl: string): void {
  try {
    video.pause();
    video.onloadedmetadata = null;
    video.onerror = null;
    video.onseeked = null;
    video.onended = null;
    video.removeAttribute('src');
    video.load();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadVideo(file: File): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanupHandlers = () => {
      video.onloadedmetadata = null;
      video.onerror = null;
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      cleanupHandlers();
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load video file'));
    };

    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      cleanupHandlers();
      resolve(video);
    };
    video.onerror = fail;

    try {
      video.src = objectUrl;
    } catch {
      fail();
      return;
    }
  });
}

function computeOutputSize(
  sourceWidth: number,
  sourceHeight: number,
  maxDimension: number,
): { width: number; height: number } {
  if (
    !Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) ||
    sourceWidth <= 0 || sourceHeight <= 0 ||
    !Number.isFinite(maxDimension) || maxDimension <= 0
  ) {
    throw new Error('Invalid video dimensions or compression limit');
  }
  const scale = Math.min(maxDimension / sourceWidth, maxDimension / sourceHeight, 1);
  return {
    width: Math.max(1, Math.floor(sourceWidth * scale)),
    height: Math.max(1, Math.floor(sourceHeight * scale)),
  };
}

export async function compressVideo(
  file: File,
  options: VideoCompressOptions = {},
): Promise<File> {
  if (!file.type.startsWith('video/')) return file;
  if (typeof MediaRecorder === 'undefined') return file;
  if (typeof document === 'undefined') return file;

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const bitrate = options.bitrate ?? DEFAULT_BITRATE;
  const fps = options.fps ?? DEFAULT_FPS;
  const mimeType = options.mimeType ?? 'video/webm';

  const video = await loadVideo(file);
  const objectUrl = video.src;
  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;

  try {
    const { width, height } = computeOutputSize(
      video.videoWidth,
      video.videoHeight,
      maxDimension,
    );

    if (width === video.videoWidth && height === video.videoHeight) return file;
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      throw new Error('Invalid video duration');
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof canvas.captureStream !== 'function') return file;

    stream = canvas.captureStream(fps);
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
    } catch {
      try {
        recorder = new MediaRecorder(stream, { videoBitsPerSecond: bitrate });
      } catch {
        return file;
      }
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    let cancelFrame: ((error: Error) => void) | null = null;
    const finished = new Promise<Blob>((resolve, reject) => {
      recorder!.onstop = () => resolve(new Blob(chunks, { type: recorder!.mimeType || mimeType }));
      recorder!.onerror = () => {
        cancelFrame?.(new Error('Video compression failed'));
        reject(new Error('Video compression failed'));
      };
    });
    // Attach a rejection handler immediately: a recorder error can reject this
    // promise while frame capture is still unwinding.
    void finished.catch(() => undefined);

    recorder.start();

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        cancelFrame = null;
        video.onerror = null;
        video.onseeked = null;
        video.onended = null;
        if (error) reject(error);
        else resolve();
      };

      cancelFrame = (error) => finish(error);
      video.onerror = () => finish(new Error('Video playback failed'));
      video.onseeked = () => {
        if (settled) return;
        try {
          ctx.drawImage(video, 0, 0, width, height);
          if (video.currentTime < video.duration - 0.05) {
            video.currentTime = Math.min(video.duration, video.currentTime + 1 / fps);
          } else {
            if (recorder!.state !== 'inactive') recorder!.stop();
            finish();
          }
        } catch {
          finish(new Error('Video frame capture failed'));
        }
      };
      video.onended = () => {
        try {
          if (recorder!.state !== 'inactive') recorder!.stop();
          finish();
        } catch {
          finish(new Error('Video recorder could not stop cleanly'));
        }
      };

      try {
        // Assign a non-zero timestamp: seeking to the already-current 0s can
        // be a no-op in WebViews and never emit `seeked`, leaving compression
        // pending forever. Start at the first frame interval instead.
        video.currentTime = Math.min(1 / fps, video.duration);
      } catch {
        finish(new Error('Video seek failed'));
      }
    });

    const blob = await finished;
    if (blob.size === 0 || blob.size >= file.size) return file;
    return new File([blob], file.name, { type: blob.type || mimeType });
  } finally {
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // The recorder may already have stopped because of an asynchronous error.
      }
    }
    stream?.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Continue releasing the remaining tracks.
      }
    });
    releaseVideo(video, objectUrl);
  }
}
