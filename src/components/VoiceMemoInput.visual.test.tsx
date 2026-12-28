/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { VoiceMemoInput } from './VoiceMemoInput';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => VOICE_LABELS[key] ?? key }),
}));

// Real default-locale strings the component relies on via its fallback text.
const VOICE_LABELS: Record<string, string> = {
  'voiceMemo.cancel': 'Cancel recording',
  'voiceMemo.stopAndPreview': 'Stop and preview voice waveform',
  'voiceMemo.send': 'Send voice note',
  'voiceMemo.sendNow': 'Send voice note (hold to schedule)',
  'voiceMemo.recording': 'Recording...',
};
vi.mock('./AudioWaveformPlayer', () => ({
  AudioWaveformPlayer: () => null,
}));

class TestMediaRecorder {
  state: RecordingState = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  private listeners = new Map<string, Set<EventListener>>();

  start() {
    this.state = 'recording';
    this.emitChunk();
  }

  stop() {
    this.emitChunk();
    this.state = 'inactive';
    this.emit('stop');
  }

  addEventListener(type: string, listener: EventListener) {
    const listeners = this.listeners.get(type) ?? new Set<EventListener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: EventListener) {
    this.listeners.get(type)?.delete(listener);
  }

  private emitChunk() {
    this.ondataavailable?.({ data: new Blob(['voice audio']) } as BlobEvent);
  }

  private emit(type: string) {
    const event = new Event(type);
    this.listeners.get(type)?.forEach((listener) => listener(event));
  }
}

describe('VoiceMemoInput visual snapshot', () => {
  const originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
  const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalMediaDevices) Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices);
    else Reflect.deleteProperty(navigator, 'mediaDevices');
    if (originalCreateObjectUrl) Object.defineProperty(URL, 'createObjectURL', originalCreateObjectUrl);
    else Reflect.deleteProperty(URL, 'createObjectURL');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders idle mic button with dark bg and accent mic', () => {
    render(<VoiceMemoInput onSendVoiceMemo={vi.fn()} />);
    const btn = screen.getByLabelText('voiceMemo.tapToRecord');
    expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'idle');
    expect(btn.className).toContain('w-11 h-11');
    expect(btn.className).toContain('rounded-full');
    expect(btn.className).toContain('focus-visible:ring-2');
    expect(btn.className).toContain('bg-[var(--nova-surface-raised)]/95');
    expect(btn.className).toContain('border-[var(--fixed-white-10)]');
    expect(btn.className).toContain('hover:bg-[var(--nova-accent-color)]');
    expect(btn.className).toContain('touch-none');
    const mic = btn.querySelector('svg')!;
    const micClass = mic.getAttribute('class') ?? '';
    expect(micClass).toContain('text-[var(--nova-accent-color)]');
  });

  it('renders disabled mic button when disabled prop set', () => {
    render(<VoiceMemoInput onSendVoiceMemo={vi.fn()} disabled />);
    const btn = screen.getByLabelText('voiceMemo.tapToRecord');
    expect(btn).toBeDisabled();
  });

  it('does not send a simulated voice note when microphone access is denied', async () => {
    const onSendVoiceMemo = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new Error('permission denied')) },
    });
    vi.stubGlobal('MediaRecorder', TestMediaRecorder);

    render(<VoiceMemoInput onSendVoiceMemo={onSendVoiceMemo} />);
    const mic = screen.getByLabelText('voiceMemo.tapToRecord');
    fireEvent.pointerDown(mic, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerUp(window, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 });

    expect(await screen.findByRole('alert')).toHaveTextContent('voiceMemo.microphoneUnavailable');
    expect(screen.queryByTitle('Stop and preview voice waveform')).toBeNull();
    expect(onSendVoiceMemo).not.toHaveBeenCalled();
  });

  it('keeps the slide-up lock gesture when microphone permission is still pending', async () => {
    let resolvePendingStream: ((stream: MediaStream) => void) | undefined;
    const track = { stop: vi.fn() };
    const stream = { getTracks: () => [track] } as unknown as MediaStream;
    const getUserMedia = vi.fn()
      .mockImplementationOnce(() => new Promise<MediaStream>((resolve) => {
        resolvePendingStream = resolve;
      }))
      .mockResolvedValue(stream);

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    vi.stubGlobal('MediaRecorder', TestMediaRecorder);
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:voice-lock-test'),
    });

    render(<VoiceMemoInput onSendVoiceMemo={vi.fn()} />);
    const mic = screen.getByLabelText('voiceMemo.tapToRecord');
    fireEvent.pointerDown(mic, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 100 });

    // The normal hold threshold expires, but the browser has not resolved
    // getUserMedia yet. The upward movement must still be treated as a lock.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    fireEvent.pointerMove(window, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 30 });
    fireEvent.pointerUp(window, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 30 });

    await act(async () => {
      resolvePendingStream?.(stream);
    });
    await waitFor(() => {
      expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'recording');
    });

    fireEvent.click(screen.getByTitle('Stop and preview voice waveform'));
    await waitFor(() => {
      expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'preview');
    });

    // Finishing a locked recording must unlock the primary mic control again.
    fireEvent.click(screen.getByTestId('voice-memo-discard'));
    const micAgain = screen.getByLabelText('voiceMemo.tapToRecord');
    fireEvent.pointerDown(micAgain, { pointerId: 2, pointerType: 'touch', clientX: 10, clientY: 100 });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'recording');
    });
  });

  it('keeps voice memo actions at 44px and exposes keyboard focus in every state', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
    });
    vi.stubGlobal('MediaRecorder', TestMediaRecorder);
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:voice-focus-test'),
    });

    render(<VoiceMemoInput onSendVoiceMemo={vi.fn()} />);
    const record = screen.getByTestId('voice-memo-record');
    expect(record).toHaveClass('min-w-11', 'min-h-11', 'focus-visible:ring-2');
    record.focus();
    expect(record).toHaveFocus();

    fireEvent.pointerDown(record, { pointerId: 11, pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerUp(window, { pointerId: 11, pointerType: 'touch', clientX: 10, clientY: 10 });
    await waitFor(() => expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'recording'));

    const cancel = screen.getByTestId('voice-memo-cancel');
    expect(cancel).toHaveClass('min-w-11', 'min-h-11', 'focus-visible:ring-2');
    cancel.focus();
    expect(cancel).toHaveFocus();

    const stop = screen.getByTestId('voice-memo-stop-preview');
    expect(stop).toHaveClass('min-w-11', 'min-h-11', 'focus-visible:ring-2');
    stop.focus();
    expect(stop).toHaveFocus();
    fireEvent.click(stop);
    await waitFor(() => expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'preview'));

    const discard = screen.getByTestId('voice-memo-discard');
    const rerecord = screen.getByTestId('voice-memo-rerecord');
    for (const button of [discard, rerecord]) {
      expect(button).toHaveClass('min-w-11', 'min-h-11', 'focus-visible:ring-2');
      button.focus();
      expect(button).toHaveFocus();
    }
  });

  it('records, previews, and sends captured audio from the primary voice button', async () => {
    vi.useRealTimers();
    const onSendVoiceMemo = vi.fn();
    const track = { stop: vi.fn() };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [track] }) },
    });
    vi.stubGlobal('MediaRecorder', TestMediaRecorder);
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:voice-test'),
    });

    render(<VoiceMemoInput onSendVoiceMemo={onSendVoiceMemo} />);
    const mic = screen.getByLabelText('voiceMemo.tapToRecord');
    fireEvent.pointerDown(mic, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerUp(window, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 });

    await waitFor(() => expect(screen.getByTitle('Stop and preview voice waveform')).toBeTruthy());
    expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'recording');
    // Stopping the recorder is async and findBy* can resolve the detached node
    // from the previous render, so wait until the composer really renders the
    // staged (preview) tree before grabbing the send button.
    fireEvent.click(screen.getByTitle('Stop and preview voice waveform'));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'preview');
    let sendButton: HTMLElement | null = null;
    await waitFor(() => {
      const candidate = screen.getByTitle('Send voice note (hold to schedule)');
      if (candidate.isConnected) sendButton = candidate;
      expect(candidate.isConnected).toBe(true);
    });
    expect(sendButton!.className).toContain('hover:brightness-110');
    expect(sendButton!.className).not.toContain('ff5d2b');
    await act(async () => {
      fireEvent.click(sendButton!);
    });

    await waitFor(() =>
      expect(onSendVoiceMemo).toHaveBeenCalledWith(
        expect.objectContaining({
          audioUrl: 'blob:voice-test',
          durationSeconds: 1,
          waveform: expect.any(Array),
        }),
      ),
    );
    expect(track.stop).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByTestId('voice-memo-surface')).toHaveAttribute('data-state', 'idle');
    });
  });
});




