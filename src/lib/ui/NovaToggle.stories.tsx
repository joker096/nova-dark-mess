import type { Meta, StoryObj } from '@storybook/react';
import { NovaToggle } from './NovaToggle';

const meta: Meta<typeof NovaToggle> = {
  title: 'UI/NovaToggle',
  component: NovaToggle,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Enable notifications',
    checked: false,
  },
};

export const Checked: Story = {
  args: {
    label: 'Enable notifications',
    checked: true,
  },
};

export const Small: Story = {
  args: {
    label: 'Small toggle',
    size: 'sm',
    checked: true,
  },
};

export const Large: Story = {
  args: {
    label: 'Large toggle',
    size: 'lg',
    checked: true,
  },
};

export const WithoutLabel: Story = {
  args: {
    checked: true,
  },
};

export const Disabled: Story = {
  args: {
    label: 'Disabled toggle',
    checked: true,
    disabled: true,
  },
};