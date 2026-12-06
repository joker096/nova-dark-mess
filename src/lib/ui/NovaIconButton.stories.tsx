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
      options: [32, 36, 44],
      description: 'Button size using TOUCH_TARGET tokens',
    },
    variant: {
      control: 'select',
      options: ['ghost', 'subtle', 'primary', 'danger', 'solid'],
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
    icon: <Search className="w-5 h-5" />,
    label: 'Search',
  },
};

export const Primary: Story = {
  args: {
    variant: 'primary',
    icon: <Heart className="w-5 h-5" />,
    label: 'Like',
  },
};

export const Ghost: Story = {
  args: {
    variant: 'ghost',
    icon: <Bell className="w-5 h-5" />,
    label: 'Notifications',
  },
};

export const Danger: Story = {
  args: {
    variant: 'danger',
    icon: <X className="w-5 h-5" />,
    label: 'Close',
  },
};

export const Small: Story = {
  args: {
    size: 32,
    icon: <Check className="w-4 h-4" />,
    label: 'Confirm',
  },
};

export const Large: Story = {
  args: {
    size: 44,
    icon: <Download className="w-6 h-6" />,
    label: 'Download',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    icon: <Settings className="w-5 h-5" />,
    label: 'Settings (disabled)',
  },
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4 flex-wrap">
      <NovaIconButton size={32} label="Extra small" icon={<X className="w-3.5 h-3.5" />} />
      <NovaIconButton size={32} label="Small" icon={<X className="w-4 h-4" />} />
      <NovaIconButton size={36} label="Base" icon={<X className="w-5 h-5" />} />
      <NovaIconButton size={44} label="Large" icon={<X className="w-6 h-6" />} />
      <NovaIconButton size={44} label="Extra large" icon={<X className="w-7 h-7" />} />
    </div>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex items-center gap-4 flex-wrap">
      <NovaIconButton variant="ghost" label="Default" icon={<Search className="w-5 h-5" />} />
      <NovaIconButton variant="primary" label="Primary" icon={<Heart className="w-5 h-5" />} />
      <NovaIconButton variant="ghost" label="Ghost" icon={<Bell className="w-5 h-5" />} />
      <NovaIconButton variant="danger" label="Danger" icon={<X className="w-5 h-5" />} />
    </div>
  ),
};