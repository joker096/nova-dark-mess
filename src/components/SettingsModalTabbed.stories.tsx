import type { Meta, StoryObj } from '@storybook/react';
import { SettingsModalTabbed } from './SettingsModalTabbed';
import React, { useState } from 'react';
import { IconSettings as Settings, IconPalette as Palette } from '@tabler/icons-react';

const meta: Meta<typeof SettingsModalTabbed> = {
  title: 'Components/SettingsModalTabbed',
  component: SettingsModalTabbed,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Tabbed settings modal with 7 tabs (General, Notifications, Privacy, Data, Advanced, Admin, About), search, and Command Palette (⌘K).',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isOpen: { control: 'boolean' },
    onClose: { action: 'closed' },
    onOpenAnalytics: { action: 'open analytics' },
    onOpenSites: { action: 'open sites' },
    onOpenMeshMap: { action: 'open mesh map' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <div className="p-8">
        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
          onClick={() => setIsOpen(true)}
        >
          <Settings className="w-5 h-5" />
          Open Settings
        </button>

        {isOpen && (
          <SettingsModalTabbed
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            onOpenAnalytics={() => console.log('Open Analytics')}
            onOpenSites={() => console.log('Open Sites')}
            onOpenMeshMap={() => console.log('Open Mesh Map')}
          />
        )}
      </div>
    );
  },
};

export const ClosedByDefault: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(false);

    return (
      <div className="p-8">
        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
          onClick={() => setIsOpen(true)}
        >
          <Settings className="w-5 h-5" />
          Open Settings Modal
        </button>

        {isOpen && (
          <SettingsModalTabbed
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            onOpenAnalytics={() => console.log('Open Analytics')}
            onOpenSites={() => console.log('Open Sites')}
            onOpenMeshMap={() => console.log('Open Mesh Map')}
          />
        )}
      </div>
    );
  },
};

export const WithTheme: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <div className="p-8">
        <div className="flex items-center gap-4 mb-6">
          <Palette className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <span className="text-[var(--nova-text-secondary)]">Settings with theme preview</span>
        </div>

        {isOpen && (
          <SettingsModalTabbed
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            onOpenAnalytics={() => console.log('Open Analytics')}
            onOpenSites={() => console.log('Open Sites')}
            onOpenMeshMap={() => console.log('Open Mesh Map')}
          />
        )}
      </div>
    );
  },
};

export const CommandPaletteDemo: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <div className="p-8 space-y-4">
        <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] rounded-xl p-6">
          <h3 className="text-[var(--nova-text-primary)] font-semibold mb-2">Try the Command Palette</h3>
          <p className="text-[var(--nova-text-secondary)] text-sm mb-4">
            Press <kbd className="px-2 py-0.5 rounded bg-[var(--nova-overlay-weak)] border border-[var(--nova-border)] font-mono text-xs">⌘K</kbd> or <kbd className="px-2 py-0.5 rounded bg-[var(--nova-overlay-weak)] border border-[var(--nova-border)] font-mono text-xs">Ctrl+K</kbd> to open the command palette
          </p>
          <ul className="space-y-1 text-sm text-[var(--nova-text-secondary)]">
            <li>• Type "theme" to find appearance settings</li>
            <li>• Type "pin" to find security settings</li>
            <li>• Type "export" to find data export</li>
            <li>• Type "analytics" to open analytics</li>
            <li>• Navigate with arrows, press Enter to execute</li>
          </ul>
        </div>

        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium"
          onClick={() => setIsOpen(true)}
        >
          Open Settings to Try ⌘K
        </button>

        {isOpen && (
          <SettingsModalTabbed
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            onOpenAnalytics={() => console.log('Open Analytics')}
            onOpenSites={() => console.log('Open Sites')}
            onOpenMeshMap={() => console.log('Open Mesh Map')}
          />
        )}
      </div>
    );
  },
};