import type { Meta, StoryObj } from '@storybook/react';
import { MiniAppIframe } from './MiniAppIframe';
import React, { useState } from 'react';
import { IconLayoutGrid as LayoutGrid, IconRefresh as Refresh, IconExternalLink as ExternalLink } from '@tabler/icons-react';

const meta: Meta<typeof MiniAppIframe> = {
  title: 'Components/MiniAppIframe',
  component: MiniAppIframe,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Sandboxed iframe for Telegram Mini Apps with skeleton loader, error handling, safe-area insets, and visualViewport API support.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    botId: { control: 'text' },
    webAppUrl: { control: 'text' },
    userId: { control: 'text' },
    secret: { control: 'text' },
    onClose: { action: 'closed' },
    onInlineQuery: { action: 'inline query' },
    onMainButtonClick: { action: 'main button clicked' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

// Mock valid HTTPS URLs for demo
const DEMO_APPS = [
  { id: 'calculator', name: 'Calculator', url: 'https://calculator.example.com' },
  { id: 'todo', name: 'Todo List', url: 'https://todo.example.com' },
  { id: 'weather', name: 'Weather', url: 'https://weather.example.com' },
];

export const Default: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [currentApp, setCurrentApp] = useState(DEMO_APPS[0]);

    return (
      <div className="p-8 space-y-6">
        <div className="flex items-center gap-4">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => setIsOpen(true)}
          >
            <LayoutGrid className="w-5 h-5" />
            Open Mini App
          </button>
          <select
            value={currentApp.id}
            onChange={(e) => setCurrentApp(DEMO_APPS.find(a => a.id === e.target.value)!)}
            className="px-4 py-2 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] font-medium"
          >
            {DEMO_APPS.map(app => (
              <option key={app.id} value={app.id}>{app.name}</option>
            ))}
          </select>
        </div>

        <div className="relative max-w-md mx-auto h-[500px] rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a1a2e] to-[#0f0f1a]" />
          <div className="relative z-10 h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border)] bg-[var(--nova-surface-raised)]/50 backdrop-blur">
              <span className="text-[var(--nova-text-primary)] font-medium">{currentApp.name}</span>
              <span className="text-xs text-[var(--nova-text-muted)]">Sandboxed iframe demo</span>
            </div>
            <div className="flex-1 flex items-center justify-center text-[var(--nova-text-muted)]">
              <div className="text-center space-y-2">
                <ExternalLink className="w-12 h-12 mx-auto text-[var(--nova-accent-color)]" />
                <p>Mini App iframe would load here</p>
                <p className="text-xs">{currentApp.url}</p>
              </div>
            </div>
          </div>
        </div>

        {isOpen && (
          <MiniAppIframe
            botId="demo_bot"
            webAppUrl={currentApp.url}
            userId="user_123"
            secret="demo_secret_key_for_testing"
            onClose={() => setIsOpen(false)}
            onInlineQuery={(q) => console.log('Inline query:', q)}
            onMainButtonClick={() => console.log('Main button clicked')}
          />
        )}
      </div>
    );
  },
};

export const LoadingState: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <div className="p-8 space-y-6">
        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium"
          onClick={() => setIsOpen(true)}
        >
          Open Mini App (Loading...)
        </button>

        {isOpen && (
          <MiniAppIframe
            botId="demo_bot"
            webAppUrl="https://slow-loading-app.example.com"
            userId="user_123"
            secret="demo_secret_key_for_testing"
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  },
};

export const ErrorState: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <div className="p-8 space-y-6">
        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium"
          onClick={() => setIsOpen(true)}
        >
          Open Mini App (Error)
        </button>

        {isOpen && (
          <MiniAppIframe
            botId="demo_bot"
            webAppUrl="http://invalid-url.example.com" // HTTP not HTTPS - will show error
            userId="user_123"
            secret="demo_secret_key_for_testing"
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  },
};

export const MobileViewport: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <div className="p-4 max-w-sm mx-auto" style={{ border: '8px solid #1a1a2e', borderRadius: '32px', background: '#0b0c10' }}>
        <button
          className="w-full px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium mb-4"
          onClick={() => setIsOpen(true)}
        >
          Open Mini App (Mobile)
        </button>

        {isOpen && (
          <MiniAppIframe
            botId="demo_bot"
            webAppUrl="https://mobile-app.example.com"
            userId="user_123"
            secret="demo_secret_key_for_testing"
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};