import type { Preview } from '@storybook/react';
import React from 'react';
import '../src/index.css';
import { DoodleBackground } from '../src/components/DoodleBackground';

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#0b0c10' },
        { name: 'surface', value: '#12131c' },
        { name: 'light', value: '#f1f2f6' },
      ],
    },
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <div className="bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] min-h-screen p-8">
        <DoodleBackground wallpaperId="neon-nebula" intensity={50} className="fixed inset-0 -z-10" />
        <div className="relative z-10 max-w-2xl mx-auto">
          <Story />
        </div>
      </div>
    ),
  ],
  globalTypes: {
    theme: {
      description: 'Global theme for components',
      defaultValue: 'dark',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: ['dark', 'light'],
        dynamicTitle: true,
      },
    },
  },
};

export default preview;