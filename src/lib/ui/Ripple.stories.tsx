import type { Meta, StoryObj } from '@storybook/react';
import { Ripple } from './Ripple';
import { IconHeart as Heart, IconBell as Bell, IconSearch as Search, IconSettings as Settings, IconX as X } from '@tabler/icons-react';

const meta: Meta<typeof Ripple> = {
  title: 'UI/Primitives/Ripple',
  component: Ripple,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Ripple effect wrapper component. Wraps any element to add Material Design ripple on click/tap.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    centered: {
      control: 'boolean',
      description: 'Ripple starts from center instead of click position',
    },
    color: {
      control: 'text',
      description: 'Ripple color (CSS color value)',
    },
    duration: {
      control: 'number',
      description: 'Animation duration in ms',
    },
    opacity: {
      control: { type: 'range', min: 0, max: 1, step: 0.05 },
      description: 'Initial ripple opacity',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: (
      <button className="p-4 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
        <Search className="w-5 h-5" />
      </button>
    ),
  },
};

export const Centered: Story = {
  args: {
    centered: true,
    children: (
      <button className="p-4 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]">
        <Heart className="w-5 h-5" />
      </button>
    ),
  },
};

export const CustomColor: Story = {
  args: {
    color: '#00e676',
    children: (
      <button className="p-4 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
        <Settings className="w-5 h-5" />
      </button>
    ),
  },
};

export const OnDarkSurface: Story = {
  args: {
    children: (
      <div className="p-4 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border)]">
        <button className="p-3 rounded-lg bg-[var(--nova-overlay-weak)]">
          <Bell className="w-5 h-5" />
        </button>
      </div>
    ),
  },
};

export const OnPrimaryButton: Story = {
  args: {
    color: 'currentColor',
    centered: true,
    children: (
      <button className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium">
        Primary Action
      </button>
    ),
  },
};

export const AsIconButton: Story = {
  args: {
    centered: true,
    color: 'currentColor',
    children: (
      <button className="p-3 rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)]">
        <X className="w-5 h-5" />
      </button>
    ),
  },
};

export const Playground: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-4 p-4">
      <Ripple {...args}>
        <button className="p-4 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border)]">
          <Search className="w-5 h-5" />
        </button>
      </Ripple>
      <Ripple centered color="#ff4e18">
        <button className="p-4 rounded-xl bg-[var(--nova-accent-color)] text-white">
          <Heart className="w-5 h-5" />
        </button>
      </Ripple>
      <Ripple centered color="currentColor">
        <button className="p-3 rounded-full bg-[var(--nova-overlay-weak)]">
          <X className="w-5 h-5" />
        </button>
      </Ripple>
    </div>
  ),
  args: {
    duration: 400,
    opacity: 0.12,
  },
};