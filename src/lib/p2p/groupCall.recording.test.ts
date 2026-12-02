/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import { GroupCallManager } from './groupCall';
import type { P2PSignalingClient, SignalingMessage } from './signaling';

function createFakeStream(): MediaStream {
  const audioTrack = {
    kind: 'audio',
    enabled: true,
    stop: vi.fn(),
  };
  return {
    getAudioTracks: () => [audioTrack],
    getVideoTracks: () => [],
    getTracks: () => [audioTrack],
  } as unknown as MediaStream;
}

class FakeAudioContext {
  state: AudioContextState = 'running';
  createMediaStreamDestination() {
    return { stream: createFakeStream() } as unknown as MediaStreamAudioDestinationNode;
  }
  createMediaStreamSource() {
    return {
      connect: vi.fn(),
      disconnect: vi.fn(),
    } as unknown as MediaStreamAudioSourceNode;
  }
  resume = vi.fn(async () => undefined);
  close = vi.fn(async () => undefined);
}

class FakeMediaRecorder {
  static isTypeSupported = vi.fn(() => true);
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(_stream: MediaStream, options?: MediaRecorderOptions) {
    if (options?.mimeType) this.mimeType = options.mimeType;
  }

  start = vi.fn(() => {
    this.state = 'recording';
  });

  stop = vi.fn(() => {
    this.state = 'inactive';
    this.onstop?.();
  });
}

function createFakeSignaling() {
  const sent: SignalingMessage[] = [];
  const signaling = {
    connect: vi.fn(async () => undefined),
    close: vi.fn(),
    onMessage: vi.fn(),
    sendSignal: vi.fn(async (message: SignalingMessage) => {
      sent.push(message);
    }),
  };
  return { signaling, sent };
}

function createManager(host = true) {
  const { signaling, sent } = createFakeSignaling();
  const onError = vi.fn();
  const onRecordingChange = vi.fn();
  const manager = new GroupCallManager({
    localFingerprint: host ? 'host-fp' : 'member-fp',
    localName: host ? 'Host' : 'Member',
    hostFingerprint: 'host-fp',
    mode: 'voice',
    signaling: signaling as unknown as P2PSignalingClient,
    onError,
    onRecordingChange,
  });

  (manager as any).localStream = createFakeStream();
  (manager as any).getOrCreateParticipant('peer-fp', 'Peer');
  return { manager, sent, onError, onRecordingChange };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GroupCallManager recording', () => {
  it('refuses to start recording for a non-host participant', async () => {
    const { manager, onError, onRecordingChange } = createManager(false);

    const started = await manager.startRecording();

    expect(started).toBe(false);
    expect(manager.isRecordingActive()).toBe(false);
    expect(onRecordingChange).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('host') }),
    );
  });

  it('mixes local and remote audio and notifies peers when the host records', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    const { manager, sent, onRecordingChange } = createManager(true);
    (manager as any).participants.get('peer-fp').stream = createFakeStream();

    const started = await manager.startRecording();

    expect(started).toBe(true);
    expect(manager.isRecordingActive()).toBe(true);
    expect(manager.getRecordingState()).toMatchObject({
      isRecording: true,
      startedBy: 'host-fp',
    });
    expect((manager as any).recordingSources.size).toBe(2);
    expect(onRecordingChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ isRecording: true, startedBy: 'host-fp' }),
    );
    expect(sent).toEqual([
      expect.objectContaining({
        type: 'group-call-recording-started',
        targetFingerprint: 'peer-fp',
        payload: expect.objectContaining({ startedBy: 'host-fp' }),
      }),
    ]);
  });

  it('stops recording, returns the audio blob and signals peers', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    const { manager, sent, onRecordingChange } = createManager(true);

    await manager.startRecording();
    (manager as any).recordingChunks.push(new Blob(['nova-audio'], { type: 'audio/webm' }));
    const blob = await manager.stopRecording();

    expect(blob).toBeInstanceOf(Blob);
    expect(await blob?.text()).toBe('nova-audio');
    expect(manager.isRecordingActive()).toBe(false);
    expect((manager as any).mediaRecorder).toBeNull();
    expect((manager as any).recordingSources.size).toBe(0);
    expect(onRecordingChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ isRecording: false }),
    );
    expect(sent.at(-1)).toEqual(
      expect.objectContaining({
        type: 'group-call-recording-stopped',
        targetFingerprint: 'peer-fp',
      }),
    );
  });

  it('stops recording when the host ends the call', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    const { manager } = createManager(true);

    await manager.startRecording();
    manager.end();

    expect(manager.isRecordingActive()).toBe(false);
    expect((manager as any).mediaRecorder).toBeNull();
    expect(manager.getStatus()).toBe('ended');
  });
});
