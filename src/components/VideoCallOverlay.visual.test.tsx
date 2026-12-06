/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { VideoCallOverlay } from './VideoCallOverlay';
import { LanguageProvider } from '../context/LanguageContext';

function renderWithLanguage(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

const onEndCall = vi.fn();

function findAncestor(el: Element | null, tokens: string[]): HTMLElement | null {
  let node: Element | null = el;
  while (node && node !== document.documentElement) {
    const classList = node.classList;
    if (classList && tokens.every((t) => classList.contains(t))) {
      return node as HTMLElement;
    }
    node = node.parentElement;
  }
  return null;
}

function dotWithColor(row: Element, color: string): HTMLElement | null {
  return (
    Array.from(row.querySelectorAll('span')).find((s) => s.classList.contains(color)) ?? null
  );
}

describe('VideoCallOverlay visual snapshot', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    onEndCall.mockClear();
    vi.useFakeTimers();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('renders nothing when isOpen false', () => {
    const { container } = renderWithLanguage(<VideoCallOverlay isOpen={false} onEndCall={onEndCall} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders minimized PiP tile with accent border and shadow', () => {
    renderWithLanguage(
      <VideoCallOverlay
        isOpen
        isMinimized
        onEndCall={onEndCall}
        onMaximize={vi.fn()}
        contactName="Katie Rogers"
        contactAvatar="https://example.com/a.jpg"
      />,
    );
    const img = screen.getByAltText('Katie Rogers');
    const pip = findAncestor(img, ['w-36', 'h-52']);
    expect(pip).toBeTruthy();
    expect(pip!.className).toContain('bg-[#12131c]');
    expect(pip!.className).toContain('border-[var(--nova-accent-color)]');
    expect(pip!.className).toContain('shadow-2xl');
    expect(pip!.className).toContain('rounded-2xl');
    expect(screen.getByText('HD 1080p')).toBeInTheDocument();
    expect(screen.getByTitle('End call')).toBeInTheDocument();
    expect(screen.getByTitle('Expand to full screen')).toBeInTheDocument();
  });

  it('renders full-screen overlay with dark bg and animate-in', () => {
    renderWithLanguage(
      <VideoCallOverlay
        isOpen
        onEndCall={onEndCall}
        contactName="Katie Rogers"
        contactAvatar="https://example.com/a.jpg"
      />,
    );
    const img = screen.getByAltText('Katie Rogers');
    const overlay = findAncestor(img, ['bg-[var(--nova-canvas)]']);
    expect(overlay).toBeTruthy();
    expect(overlay!.className).toContain('animate-in');
    expect(overlay!.className).toContain('fade-in');
    expect(screen.getByText('Katie Rogers')).toBeInTheDocument();
  });

  it('renders connecting state with amber ping dot', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    const text = screen.getByText('Connecting...');
    expect(text).toBeTruthy();
    const row = text.parentElement!;
    const dot = dotWithColor(row, 'bg-[var(--nova-accent-color,#ff4e18)]')!;
    expect(dot.className).toContain('animate-ping');
  });

  it('transitions to connected state with green pulse after timer', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" connectionStatus="connected" />);
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(screen.getByText('Connected • HD Audio & Video')).toBeTruthy();
    const time = screen.getByText(/^\d{2}:\d{2}$/);
    const row = time.parentElement!;
    const dot = dotWithColor(row, 'bg-[var(--nova-text-primary)]/90')!;
    expect(dot.className).toContain('animate-pulse');
  });

  it('renders top bar controls: minimize, encryption badge, quality badge', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} onMinimize={vi.fn()} contactName="Katie Rogers" connectionStatus="connected" />);
    expect(screen.getByTitle('Minimize to Picture-in-Picture')).toBeTruthy();
    expect(screen.getByText(/end-to-end encrypted/i)).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(screen.getByText('1080p 60fps')).toBeTruthy();
  });

  it('renders self view PIP with camera on and viewfinder brackets', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    const selfView = screen.getByTestId('self-view');
    expect(selfView.getAttribute('aria-label')).toBe('Your camera preview');
    expect(selfView.className).toContain('rounded-2xl');
    expect(selfView.className).toContain('border-2');
    expect(screen.getByText('Front')).toBeTruthy();
    expect(screen.getByTitle('Flip camera')).toBeTruthy();
  });

  it('renders camera off state with VideoOff icon', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    const camBtn = screen.getByTitle('Turn camera off');
    fireEvent.click(camBtn);
    expect(screen.getByText('Camera Off')).toBeTruthy();
  });

  it('renders filter notification pill when filter active', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    const filterBtn = screen.getByTitle('Video Filter (Current: none)');
    fireEvent.click(filterBtn);
    const pill = screen.getByText('Filter: STUDIO').closest('div')!;
    expect(pill.className).toContain('border-[var(--nova-accent-color)]/40');
    expect(pill.className).toContain('text-[var(--nova-accent-color)]');
  });

  it('renders bottom dock with camera, mic, flip, speaker, filter, end call', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    const endBtn = screen.getByTitle('End Video Call');
    const dock = findAncestor(endBtn, ['bg-[var(--nova-canvas)]/90', 'rounded-full']);
    expect(dock).toBeTruthy();
    expect(dock!.className).toContain('shadow-2xl');
    expect(screen.getByTitle('Turn camera off')).toBeTruthy();
    expect(screen.getByTitle('Mute microphone')).toBeTruthy();
    expect(screen.getByTitle('Switch front / rear camera')).toBeTruthy();
    expect(screen.getByTitle('Mute speaker')).toBeTruthy();
    expect(endBtn.className).toContain('from-red-600');
    expect(endBtn.className).toContain('to-rose-500');
  });

  it('toggles mic to off state with red bg', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    fireEvent.click(screen.getByTitle('Mute microphone'));
    const micBtn = screen.getByTitle('Unmute microphone');
    expect(micBtn.className).toContain('bg-red-500/25');
    expect(micBtn.className).toContain('text-red-400');
  });

  it('requires participant consent before starting call recording', () => {
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported = () => true;
      state: RecordingState = 'inactive';
      mimeType = 'video/webm';
      ondataavailable: ((event: BlobEvent) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.onstop?.(); }
    });
    vi.stubGlobal('MediaStream', class {
      getTracks() { return []; }
    });
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" connectionStatus="connected" />);
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    fireEvent.click(screen.getByTitle('Record'));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(/Everyone on the call must consent/i)).toBeInTheDocument();
    const startButton = within(dialog).getByRole('button', { name: 'Record' });
    expect(startButton).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    expect(startButton).not.toBeDisabled();
  });

  it('disables flip camera when camera off', () => {
    renderWithLanguage(<VideoCallOverlay isOpen onEndCall={onEndCall} contactName="Katie Rogers" />);
    const camBtn = screen.getByTitle('Turn camera off');
    fireEvent.click(camBtn);
    const flipBtn = screen.getByTitle('Switch front / rear camera');
    expect(flipBtn).toBeDisabled();
    expect(flipBtn.className).toContain('cursor-not-allowed');
  });
});



