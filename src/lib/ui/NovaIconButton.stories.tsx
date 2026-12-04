import type { Meta, StoryObj } from '@storybook/react';
import { NovaIconButton } from './NovaIconButton';
import { IconHeart as Heart, IconBell as Bell, IconSearch as Search, IconSettings as Settings, IconX as X, IconCheck as Check, IconDownload as Download } from '@tabler/icons-react';

const meta: Meta<typeof NovaIconButton> = {
  title: 'UI/Primitives/NovaIconButton',
  component: NovaIconButton,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'The primary icon button component with ripple, haptics, pressed state, and focus ring.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['xs', 'sm', 'base', 'lg', 'xl'],
      description: 'Button size using TOUCH_TARGET tokens',
    },
    variant: {
      control: 'select',
      options: ['default', 'primary', 'ghost', 'danger'],
      description: 'Visual variant',
    },
    disabled: {
      control: 'boolean',
    },
    haptic: {
      control: 'boolean',
      description: 'Enable haptic feedback on press',
    },
    onClick: { action: 'clicked' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: <Search className="w-5 h-5" />,
    'aria-label': 'Search',
  },
};

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: <Heart className="w-5 h-5" />,
    'aria-label': 'Like',
  },
};

export const Ghost: Story = {
  args: {
    variant: 'ghost',
    children: <Bell className="w-5 h-5" />,
    'aria-label': 'Notifications',
  },
};

export const Danger: Story = {
  args: {
    variant: 'danger',
    children: <X className="w-5 h-5" />,
    'aria-label': 'Close',
  },
};

export const Small: Story = {
  args: {
    size: 'sm',
    children: <Check className="w-4 h-4" />,
    'aria-label': 'Confirm',
  },
};

export const Large: Story = {
  args: {
    size: 'lg',
    children: <Download className="w-6 h-6" />,
    'aria-label': 'Download',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    children: <Settings className="w-5 h-5" />,
    'aria-label': 'Settings (disabled)',
  },
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4 flex-wrap">
      <NovaIconButton size="xs" aria-label="Extra small"><X className="w-3.5 h-3.5" /></NovaIconButton>
      <NovaIconButton size="sm" aria-label="Small"><X className="w-4 h-4" /></NovaIconButton>
      <NovaIconButton size="base" aria-label="Base"><X className="w-5 h-5" /></NovaIconButton>
      <NovaIconButton size="lg" aria-label="Large"><X className="w-6 h-6" /></NovaIconButton>
      <NovaIconButton size="xl" aria-label="Extra large"><X className="w-7 h-7" /></NovaIconButton>
    </div>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex items-center gap-4 flex-wrap">
      <NovaIconButton variant="default" aria-label="Default"><Search className="w-5 h-5" /></NovaIconButton>
      <NovaIconButton variant="primary" aria-label="Primary"><Heart className="w-5 h-5" /></NovaIconButton>
      <NovaIconButton variant="ghost" aria-label="Ghost"><Bell className="w-5 h-5" /></NovaIconButton>
      <NovaIconButton variant="danger" aria-label="Danger"><X className="w-5 h-5" /></NovaIconButton>
    </div>
  ),
};