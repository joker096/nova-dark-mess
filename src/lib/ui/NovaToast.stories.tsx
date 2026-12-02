import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { NovaToastProvider, useToast } from './NovaToast';
import { NovaButton } from './NovaButton';

const meta: Meta<typeof NovaToastProvider> = {
  title: 'UI/NovaToast',
  component: NovaToastProvider,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
};

export default meta;
type Story = StoryObj<typeof NovaToastProvider>;

const Demo: React.FC = () => {
  const { show } = useToast();
  return (
    <div className="flex flex-col gap-2 items-center">
      <NovaButton onClick={() => show('Default toast message')}>Show Default</NovaButton>
      <NovaButton
        onClick={() =>
          show('Action will be undone in 5 seconds', {
            undo: { label: 'Undo', onUndo: () => {} },
          })
        }
      >
        Show Undo
      </NovaButton>
      <NovaButton
        onClick={() => show('Something went wrong', { tone: 'danger' })}
        variant="danger"
      >
        Show Danger
      </NovaButton>
      <NovaButton
        onClick={() => show('Operation completed successfully', { tone: 'success' })}
        variant="accent"
      >
        Show Success
      </NovaButton>
    </div>
  );
};

export const Default: Story = {
  render: () => (
    <NovaToastProvider>
      <Demo />
    </NovaToastProvider>
  ),
};
