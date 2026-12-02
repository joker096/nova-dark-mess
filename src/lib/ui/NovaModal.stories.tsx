import type { Meta, StoryObj } from '@storybook/react';
import { NovaModal } from './NovaModal';

const meta: Meta<typeof NovaModal> = {
  title: 'UI/NovaModal',
  component: NovaModal,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    maxWidth: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'full'],
    },
    showCloseButton: {
      control: 'boolean',
    },
    closeOnOverlayClick: {
      control: 'boolean',
    },
    closeOnEscape: {
      control: 'boolean',
    },
  },
};

export default meta;
type Story = StoryObj<typeof NovaModal>;

export const Default: Story = {
  args: {
    isOpen: true,
    title: 'Nova Settings',
    children: (
      <div className="text-sm text-[var(--nova-text-secondary)]">
        Configure your Nova Dark Messenger preferences below.
      </div>
    ),
  },
};

export const WithoutCloseButton: Story = {
  args: {
    ...Default.args,
    showCloseButton: false,
  },
};

export const FullWidth: Story = {
  args: {
    ...Default.args,
    title: 'Full Width Modal',
    maxWidth: 'full',
    children: (
      <div className="text-sm text-[var(--nova-text-secondary)]">
        This modal spans nearly the full viewport width.
      </div>
    ),
  },
};

export const Small: Story = {
  args: {
    ...Default.args,
    title: 'Compact Modal',
    maxWidth: 'sm',
    children: (
      <div className="text-sm text-[var(--nova-text-secondary)]">
        A small confirmation modal.
      </div>
    ),
  },
};
