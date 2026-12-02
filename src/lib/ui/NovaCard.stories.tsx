import type { Meta, StoryObj } from '@storybook/react';
import { NovaCard } from './NovaCard';

const meta: Meta<typeof NovaCard> = {
  title: 'UI/NovaCard',
  component: NovaCard,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'elevated', 'outline', 'accent'],
    },
    padding: {
      control: 'select',
      options: ['none', 'sm', 'md', 'lg'],
    },
    hover: {
      control: 'boolean',
    },
  },
};

export default meta;
type Story = StoryObj<typeof NovaCard>;

export const Default: Story = {
  args: {
    children: (
      <div className="text-sm text-[var(--nova-text-secondary)]">
        Standard card content.
      </div>
    ),
  },
};

export const Elevated: Story = {
  args: {
    ...Default.args,
    variant: 'elevated',
  },
};

export const Outline: Story = {
  args: {
    ...Default.args,
    variant: 'outline',
  },
};

export const Accent: Story = {
  args: {
    ...Default.args,
    variant: 'accent',
  },
};

export const WithHover: Story = {
  args: {
    ...Default.args,
    hover: true,
  },
};

export const Compact: Story = {
  args: {
    ...Default.args,
    padding: 'none',
    children: (
      <div className="p-3 text-sm text-[var(--nova-text-secondary)]">
        Compact card with no default padding.
      </div>
    ),
  },
};
