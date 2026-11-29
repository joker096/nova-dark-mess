import type { Meta, StoryObj } from '@storybook/react';
import { NovaIconButton } from './NovaIconButton';
import { IconHome, IconSettings, IconUser, IconBell, IconSearch, IconX } from '@tabler/icons-react';

const meta: Meta<typeof NovaIconButton> = {
  title: 'UI/NovaIconButton',
  component: NovaIconButton,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['ghost', 'subtle', 'primary', 'danger'],
    },
    size: {
      control: 'select',
      options: [32, 36, 44],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const GhostDefault: Story = {
  args: {
    icon: <IconHome className="w-5 h-5" />,
    variant: 'ghost',
    'aria-label': 'Home',
  },
};

export const Primary: Story = {
  args: {
    icon: <IconSettings className="w-5 h-5" />,
    variant: 'primary',
    'aria-label': 'Settings',
  },
};

export const Danger: Story = {
  args: {
    icon: <IconX className="w-5 h-5" />,
    variant: 'danger',
    'aria-label': 'Close',
  },
};

export const Small: Story = {
  args: {
    icon: <IconUser className="w-4 h-4" />,
    size: 32,
    variant: 'ghost',
    'aria-label': 'Profile',
  },
};

export const Large: Story = {
  args: {
    icon: <IconBell className="w-6 h-6" />,
    size: 44,
    variant: 'primary',
    'aria-label': 'Notifications',
  },
};

export const Disabled: Story = {
  args: {
    icon: <IconSearch className="w-5 h-5" />,
    disabled: true,
    'aria-label': 'Search (disabled)',
  },
};