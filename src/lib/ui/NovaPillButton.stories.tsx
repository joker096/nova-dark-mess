import type { Meta, StoryObj } from '@storybook/react';
import { NovaPillButton } from './NovaPillButton';

const meta: Meta<typeof NovaPillButton> = {
  title: 'UI/NovaPillButton',
  component: NovaPillButton,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'invited'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Join Group',
    variant: 'default',
  },
};

export const Invited: Story = {
  args: {
    children: 'Invited',
    variant: 'invited',
  },
};

export const DefaultDisabled: Story = {
  args: {
    children: 'Join Group',
    variant: 'default',
    disabled: true,
  },
};

export const InvitedDisabled: Story = {
  args: {
    children: 'Invited',
    variant: 'invited',
    disabled: true,
  },
};

export const Loading: Story = {
  args: {
    children: 'Joining...',
    loading: true,
  },
};