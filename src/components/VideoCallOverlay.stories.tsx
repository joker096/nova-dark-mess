import type { Meta, StoryObj } from '@storybook/react';
import { VideoCallOverlay } from './VideoCallOverlay';
import React, { useState, useRef } from 'react';
import { IconVideo as Video, IconPhone as Phone, IconMaximize as Maximize, IconMinimize as Minimize, IconHeart as Heart, IconSparkles as Sparkles, IconSignal5g as Signal, IconBlur as Blur, IconScreenShare as ScreenShare } from '@tabler/icons-react';

const meta: Meta<typeof VideoCallOverlay> = {
  title: 'Components/VideoCallOverlay',
  component: VideoCallOverlay,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Full-screen video call overlay with swipe-up controls, PiP mode, signal bars quality indicator, reactions panel, and double-tap heart reaction.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isOpen: { control: 'boolean' },
    mode: { control: 'select', options: ['voice', 'video'] },
    connectionStatus: { control: 'select', options: ['connecting', 'connected', 'failed'] },
    isMinimized: { control: 'boolean' },
    onEndCall: { action: 'call ended' },
    onMinimize: { action: 'minimized' },
    onMaximize: { action: 'maximized' },
    onToggleMic: { action: 'mic toggled' },
    onToggleCamera: { action: 'camera toggled' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const VideoCall: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [isMinimized, setIsMinimized] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'failed'>('connected');
    const [qualityStats] = useState({
      sendBitrateBps: 1500000,
      receiveBitrateBps: 2000000,
      sendPacketLoss: 0.01,
      receivePacketLoss: 0.02,
      rttMs: 45,
      sampledAt: Date.now(),
    });

    return (
      <div className="p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => setIsOpen(true)}
          >
            <Video className="w-5 h-5" />
            Open Video Call
          </button>
          <select
            value={connectionStatus}
            onChange={(e) => setConnectionStatus(e.target.value as any)}
            className="px-4 py-2 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)]"
          >
            <option value="connecting">Connecting...</option>
            <option value="connected">Connected</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <div className="relative max-w-md mx-auto h-[500px] rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]/50 backdrop-blur">
              <span className="text-[var(--nova-text-primary)] font-medium">Video Call Demo</span>
              <span className="text-xs text-[var(--nova-text-muted)]">Simulated call</span>
            </div>
            <div className="flex-1 flex items-center justify-center text-[var(--nova-text-muted)]">
              <div className="text-center space-y-2">
                <Video className="w-16 h-16 mx-auto text-[var(--nova-accent-color)]" />
                <p>Video call overlay would render here</p>
                <p className="text-xs">Swipe up for controls • Double-tap for ❤️</p>
              </div>
            </div>
          </div>
        </div>

        {isOpen && (
          <VideoCallOverlay
            isOpen={isOpen}
            onEndCall={(duration) => { console.log('Call ended:', duration); setIsOpen(false); }}
            onMinimize={() => setIsMinimized(true)}
            isMinimized={isMinimized}
            onMaximize={() => setIsMinimized(false)}
            contactName="Alice Johnson"
            contactAvatar="https://picsum.photos/seed/alice/200/200"
            mode="video"
            connectionStatus={connectionStatus}
            qualityStats={qualityStats}
            hidesIp={true}
          />
        )}
      </div>
    );
  },
};

export const VoiceCall: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [connectionStatus] = useState<'connected'>('connected');

    return (
      <div className="p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => setIsOpen(true)}
          >
            <Phone className="w-5 h-5" />
            Open Voice Call
          </button>
        </div>

        <div className="relative max-w-md mx-auto h-[500px] rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]/50 backdrop-blur">
              <span className="text-[var(--nova-text-primary)] font-medium">Voice Call Demo</span>
            </div>
            <div className="flex-1 flex items-center justify-center text-[var(--nova-text-muted)]">
              <div className="text-center space-y-2">
                <Phone className="w-16 h-16 mx-auto text-[var(--nova-accent-color)]" />
                <p>Voice call overlay</p>
                <p className="text-xs">HD Audio • Swipe up for controls</p>
              </div>
            </div>
          </div>
        </div>

        {isOpen && (
          <VideoCallOverlay
            isOpen={isOpen}
            onEndCall={(duration) => { console.log('Call ended:', duration); setIsOpen(false); }}
            contactName="Bob Smith"
            contactAvatar="https://picsum.photos/seed/bob/200/200"
            mode="voice"
            connectionStatus={connectionStatus}
            hidesIp={true}
          />
        )}
      </div>
    );
  },
};

export const MinimizedPiP: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [isMinimized, setIsMinimized] = useState(true);
    const [connectionStatus] = useState<'connected'>('connected');

    return (
      <div className="p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => { setIsOpen(true); setIsMinimized(true); }}
          >
            <Minimize className="w-5 h-5" />
            Open Minimized PiP
          </button>
        </div>

        <div className="relative max-w-md mx-auto h-[500px] rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]/50 backdrop-blur">
              <span className="text-[var(--nova-text-primary)] font-medium">Minimized PiP Demo</span>
            </div>
            <div className="flex-1 flex items-center justify-center text-[var(--nova-text-muted)]">
              <div className="text-center space-y-2">
                <Minimize className="w-16 h-16 mx-auto text-[var(--nova-accent-color)]" />
                <p>Minimized Picture-in-Picture tile</p>
                <p className="text-xs">Tap to expand</p>
              </div>
            </div>
          </div>
        </div>

        {isOpen && (
          <VideoCallOverlay
            isOpen={isOpen}
            onEndCall={(duration) => { console.log('Call ended:', duration); setIsOpen(false); }}
            onMinimize={() => setIsMinimized(true)}
            isMinimized={isMinimized}
            onMaximize={() => setIsMinimized(false)}
            contactName="Carol White"
            contactAvatar="https://picsum.photos/seed/carol/200/200"
            mode="video"
            connectionStatus={connectionStatus}
            hidesIp={true}
          />
        )}
      </div>
    );
  },
};

export const WithReactions: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [connectionStatus] = useState<'connected'>('connected');

    return (
      <div className="p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => setIsOpen(true)}
          >
            <Heart className="w-5 h-5" />
            Open with Reactions
          </button>
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] font-medium flex items-center gap-2"
            onClick={() => console.log('Sparkles clicked')}
          >
            <Sparkles className="w-5 h-5" />
            Filters
          </button>
        </div>

        <div className="relative max-w-md mx-auto h-[500px] rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]/50 backdrop-blur">
              <span className="text-[var(--nova-text-primary)] font-medium">Reactions Demo</span>
            </div>
            <div className="flex-1 flex items-center justify-center text-[var(--nova-text-muted)]">
              <div className="text-center space-y-2">
                <Heart className="w-16 h-16 mx-auto text-[var(--nova-accent-color)]" />
                <p>Double-tap for ❤️ reaction</p>
                <p className="text-xs">Tap ❤️ button for reaction panel</p>
              </div>
            </div>
          </div>
        </div>

        {isOpen && (
          <VideoCallOverlay
            isOpen={isOpen}
            onEndCall={(duration) => { console.log('Call ended:', duration); setIsOpen(false); }}
            contactName="David Brown"
            contactAvatar="https://picsum.photos/seed/david/200/200"
            mode="video"
            connectionStatus={connectionStatus}
            hidesIp={true}
          />
        )}
      </div>
    );
  },
};

export const QualityIndicator: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [connectionStatus] = useState<'connected'>('connected');
    const [qualityStats] = useState({
      sendBitrateBps: 2500000,
      receiveBitrateBps: 3000000,
      sendPacketLoss: 0.005,
      receivePacketLoss: 0.01,
      rttMs: 35,
      sampledAt: Date.now(),
    });

    return (
      <div className="p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => setIsOpen(true)}
          >
            <Signal className="w-5 h-5" />
            Open with Quality Stats
          </button>
        </div>

        <div className="relative max-w-md mx-auto h-[500px] rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]/50 backdrop-blur">
              <span className="text-[var(--nova-text-primary)] font-medium">Quality Indicator Demo</span>
            </div>
            <div className="flex-1 flex items-center justify-center text-[var(--nova-text-muted)]">
              <div className="text-center space-y-2">
                <Signal className="w-16 h-16 mx-auto text-emerald-400" />
                <p>Signal bars quality indicator</p>
                <p className="text-xs">RTT: 35ms • 2.5 Mbps ↑ / 3.0 Mbps ↓</p>
              </div>
            </div>
          </div>
        </div>

        {isOpen && (
          <VideoCallOverlay
            isOpen={isOpen}
            onEndCall={(duration) => { console.log('Call ended:', duration); setIsOpen(false); }}
            contactName="Eve Wilson"
            contactAvatar="https://picsum.photos/seed/eve/200/200"
            mode="video"
            connectionStatus={connectionStatus}
            qualityStats={qualityStats}
            hidesIp={true}
          />
        )}
      </div>
    );
  },
};