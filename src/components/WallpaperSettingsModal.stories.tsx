import type { Meta, StoryObj } from '@storybook/react';
import { WallpaperSettingsModal } from './WallpaperSettingsModal';
import React, { useState } from 'react';
import { IconPalette as Palette, IconPhoto as Image, IconRotate as Rotate } from '@tabler/icons-react';
import { WALLPAPER_OPTIONS, type WallpaperId } from '../data/wallpapers';

const meta: Meta<typeof WallpaperSettingsModal> = {
  title: 'Components/WallpaperSettingsModal',
  component: WallpaperSettingsModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Wallpaper settings modal with live preview, category tabs, intensity slider, and cycle/shuffle functionality.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isOpen: { control: 'boolean' },
    currentWallpaper: {
      control: 'select',
      options: WALLPAPER_OPTIONS.map(w => w.id),
    },
    intensity: { control: { type: 'range', min: 0, max: 100 } },
    onSelect: { action: 'wallpaper selected' },
    onIntensityChange: { action: 'intensity changed' },
    onCycle: { action: 'cycle' },
    onClose: { action: 'closed' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    isOpen: true,
    currentWallpaper: 'neon-nebula',
    intensity: 70,
    onSelect: (id) => console.log('Selected:', id),
    onIntensityChange: (val) => console.log('Intensity:', val),
    onCycle: () => console.log('Cycle'),
    onClose: () => console.log('Close'),
  },
};

export const GradientWallpaper: Story = {
  args: {
    isOpen: true,
    currentWallpaper: 'emerald-aurora',
    intensity: 60,
    onSelect: (id) => console.log('Selected:', id),
    onIntensityChange: (val) => console.log('Intensity:', val),
    onCycle: () => console.log('Cycle'),
    onClose: () => console.log('Close'),
  },
};

export const GeometricWallpaper: Story = {
  args: {
    isOpen: true,
    currentWallpaper: 'honeycomb',
    intensity: 50,
    onSelect: (id) => console.log('Selected:', id),
    onIntensityChange: (val) => console.log('Intensity:', val),
    onCycle: () => console.log('Cycle'),
    onClose: () => console.log('Close'),
  },
};

export const LowIntensity: Story = {
  args: {
    isOpen: true,
    currentWallpaper: 'amethyst-void',
    intensity: 20,
    onSelect: (id) => console.log('Selected:', id),
    onIntensityChange: (val) => console.log('Intensity:', val),
    onCycle: () => console.log('Cycle'),
    onClose: () => console.log('Close'),
  },
};

export const HighIntensity: Story = {
  args: {
    isOpen: true,
    currentWallpaper: 'circuit',
    intensity: 90,
    onSelect: (id) => console.log('Selected:', id),
    onIntensityChange: (val) => console.log('Intensity:', val),
    onCycle: () => console.log('Cycle'),
    onClose: () => console.log('Close'),
  },
};

export const Interactive: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(false);
    const [currentWallpaper, setCurrentWallpaper] = useState<WallpaperId>('neon-nebula');
    const [intensity, setIntensity] = useState(70);

    return (
      <div className="p-8 space-y-6">
        <div className="flex items-center gap-4">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => setIsOpen(true)}
          >
            <Image className="w-5 h-5" />
            Open Wallpaper Settings
          </button>
          <div className="flex items-center gap-3 text-sm text-[var(--nova-text-secondary)]">
            <span>Current: <strong className="text-[var(--nova-text-primary)] capitalize">{currentWallpaper.replace(/-/g, ' ')}</strong></span>
            <span>Intensity: <strong className="text-[var(--nova-text-primary)]">{intensity}%</strong></span>
          </div>
        </div>

        <div className="relative max-w-md mx-auto p-4 rounded-2xl border border-[var(--nova-border)] bg-[var(--nova-surface)]">
          <div className="absolute inset-0 -z-10 rounded-2xl overflow-hidden opacity-60">
            <div className="w-full h-64 bg-gradient-to-br from-[#ff4e18] via-[#651fff] to-[#00b8d4]" />
          </div>
          <div className="relative z-10 space-y-2">
            <p className="text-[var(--nova-text-primary)] font-medium">Live preview of: {currentWallpaper}</p>
            <p className="text-[var(--nova-text-secondary)] text-sm">Intensity: {intensity}%</p>
          </div>
        </div>

        {isOpen && (
          <WallpaperSettingsModal
            isOpen={isOpen}
            currentWallpaper={currentWallpaper}
            intensity={intensity}
            onSelect={(id) => { setCurrentWallpaper(id); setIsOpen(false); }}
            onIntensityChange={setIntensity}
            onCycle={() => { const ids = WALLPAPER_OPTIONS.map(w => w.id); const idx = ids.indexOf(currentWallpaper); setCurrentWallpaper(ids[(idx + 1) % ids.length]); }}
            onClose={() => setIsOpen(false)}
          />
        )}
      </div>
    );
  },
};