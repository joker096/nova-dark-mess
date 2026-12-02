import type { Meta, StoryObj } from '@storybook/react';
import { NovaInput } from './NovaInput';

const meta: Meta<typeof NovaInput> = {
  title: 'UI/NovaInput',
  component: NovaInput,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'tel'],
    },
    error: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
  },
};

export default meta;
type Story = StoryObj<typeof NovaInput>;

export const Default: Story = {
  args: {
    placeholder: 'Type your message…',
  },
};

export const WithLabel: Story = {
  args: {
    label: 'Username',
    placeholder: 'nova_user',
  },
};

export const WithError: Story = {
  args: {
    label: 'Email',
    placeholder: 'you@example.com',
    error: 'Please enter a valid email address',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Disabled field',
    placeholder: 'Cannot edit',
    disabled: true,
  },
};

export const Password: Story = {
  args: {
    label: 'Password',
    type: 'password',
    placeholder: '••••••••',
  },
};
