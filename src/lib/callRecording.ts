export class CallRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];

  static isSupported(): boolean {
    return typeof MediaRecorder !== 'undefined';
  }

  start(stream: MediaStream): void {
    if (!CallRecorder.isSupported()) {
      throw new Error('Call recording is not supported in this browser');
    }
    if (this.recorder?.state === 'recording') {
      throw new Error('Call recording is already in progress');
    }

    this.chunks = [];
    const mimeType = CallRecorder.pickMimeType();
    this.recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    this.recorder.start();

    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };
  }

  stop(): Promise<Blob> {
    if (!this.recorder) {
      return Promise.resolve(new Blob());
    }

    const recorder = this.recorder;
    const mimeType = recorder.mimeType || 'video/webm';

    return new Promise((resolve, reject) => {
      recorder.onerror = () => reject(new Error('Call recording failed'));
      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: mimeType });
        this.recorder = null;
        this.chunks = [];
        resolve(blob);
      };

      if (recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        const blob = new Blob(this.chunks, { type: mimeType });
        this.recorder = null;
        this.chunks = [];
        resolve(blob);
      }
    });
  }

  get state(): RecordingState {
    return this.recorder?.state ?? 'inactive';
  }

  private static pickMimeType(): string | undefined {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
      return undefined;
    }
    return ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'audio/webm']
      .find((mimeType) => MediaRecorder.isTypeSupported(mimeType));
  }
}

export function buildCallRecordingStream(
  localStream: MediaStream | null,
  remoteStream: MediaStream | null,
): MediaStream {
  const tracks: MediaStreamTrack[] = [];
  const seen = new Set<string>();

  for (const stream of [localStream, remoteStream]) {
    for (const track of stream?.getTracks() ?? []) {
      if (!seen.has(track.id)) {
        seen.add(track.id);
        tracks.push(track);
      }
    }
  }

  return new MediaStream(tracks);
}

export function downloadCallRecording(blob: Blob, startedAt: Date): void {
  if (blob.size === 0) return;

  const extension = blob.type.includes('audio/') ? 'webm' : 'webm';
  const stamp = startedAt.toISOString().replace(/[:.]/g, '-');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `nova-call-${stamp}.${extension}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
