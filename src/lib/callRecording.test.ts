import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCallRecordingStream, CallRecorder } from './callRecording';

describe('CallRecorder', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('combines local and remote tracks without duplicates', () => {
    const localAudio = { id: 'local-audio' } as MediaStreamTrack;
    const remoteAudio = { id: 'remote-audio' } as MediaStreamTrack;
    const localVideo = { id: 'local-video' } as MediaStreamTrack;
    const localStream = {
      getTracks: () => [localAudio, localVideo],
    } as unknown as MediaStream;
    const remoteStream = {
      getTracks: () => [remoteAudio, localVideo],
    } as unknown as MediaStream;

    vi.stubGlobal('MediaStream', class {
      private tracks: MediaStreamTrack[];
      constructor(tracks: MediaStreamTrack[]) {
        this.tracks = tracks;
      }
      getTracks() {
        return this.tracks;
      }
    });

    const combined = buildCallRecordingStream(localStream, remoteStream);
    expect(combined.getTracks()).toEqual([localAudio, localVideo, remoteAudio]);
  });

  it('requires MediaRecorder support', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    expect(CallRecorder.isSupported()).toBe(false);
  });

  it('starts and stops a recording', async () => {
    class MockMediaRecorder {
      static isTypeSupported = () => true;
      state: RecordingState = 'inactive';
      mimeType = 'video/webm';
      ondataavailable: ((event: BlobEvent) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor(_stream: MediaStream, _options?: MediaRecorderOptions) {
        this.state = 'inactive';
      }

      start() {
        this.state = 'recording';
      }

      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['recording']) } as BlobEvent);
        this.onstop?.();
      }
    }

    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    vi.stubGlobal('MediaStream', class {
      constructor(_tracks: MediaStreamTrack[] = []) {}
    });
    const stream = new MediaStream([]);
    const recorder = new CallRecorder();
    recorder.start(stream);
    expect(recorder.state).toBe('recording');

    const blob = await recorder.stop();
    expect(blob.size).toBeGreaterThan(0);
  });
});
