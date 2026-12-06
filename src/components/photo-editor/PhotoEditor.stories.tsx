import type { Meta, StoryObj } from '@storybook/react';
import { PhotoEditor } from './PhotoEditor';
import React, { useState } from 'react';
import { IconPhoto as Image, IconDownload as Download, IconX as X } from '@tabler/icons-react';

const meta: Meta<typeof PhotoEditor> = {
  title: 'Components/PhotoEditor',
  component: PhotoEditor,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Full-featured photo editor with crop, draw, text, blur, and stickers tools. Opens in a modal overlay.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    onSave: { action: 'saved' },
    onCancel: { action: 'cancelled' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [preview, setPreview] = useState<string | null>(null);

    return (
      <div className="p-8 space-y-4">
        <div className="flex items-center gap-4">
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
            onClick={() => {
              const event = new CustomEvent('photo-editor-open', { detail: 'https://picsum.photos/seed/editor-demo/1200/800' });
              window.dispatchEvent(event);
            }}
          >
            <Image className="w-5 h-5" />
            Open Editor with Sample Image
          </button>
          <button
            className="px-6 py-3 rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] font-medium flex items-center gap-2"
            onClick={() => {
              const event = new CustomEvent('photo-editor-open', { detail: 'https://picsum.photos/seed/editor-demo2/1920/1080' });
              window.dispatchEvent(event);
            }}
          >
            Open with Landscape Image
          </button>
        </div>

        {preview && (
          <div className="relative max-w-md mx-auto">
            <img src={preview} alt="Edited preview" className="w-full h-auto rounded-xl border border-[var(--nova-border)]" />
            <button
              className="absolute top-2 right-2 p-2 rounded-full bg-black/50 text-white backdrop-blur"
              onClick={() => setPreview(null)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <PhotoEditor
          onSave={(blob) => {
            const url = URL.createObjectURL(blob);
            setPreview(url);
          }}
          onCancel={() => {}}
        />
      </div>
    );
  },
};

export const WithCustomImage: Story = {
  render: () => {
    const [preview, setPreview] = useState<string | null>(null);

    return (
      <div className="p-8 space-y-4">
        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium"
          onClick={() => {
            const event = new CustomEvent('photo-editor-open', { detail: 'https://picsum.photos/seed/custom-image/1600/900' });
            window.dispatchEvent(event);
          }}
        >
          Open Editor with Custom Image
        </button>

        {preview && (
          <div className="relative max-w-md mx-auto">
            <img src={preview} alt="Edited preview" className="w-full h-auto rounded-xl border border-[var(--nova-border)]" />
            <button
              className="absolute top-2 right-2 p-2 rounded-full bg-black/50 text-white backdrop-blur"
              onClick={() => setPreview(null)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <PhotoEditor
          onSave={(blob) => {
            const url = URL.createObjectURL(blob);
            setPreview(url);
          }}
          onCancel={() => {}}
        />
      </div>
    );
  },
};

export const MobileViewport: Story = {
  render: () => {
    const [preview, setPreview] = useState<string | null>(null);

    return (
      <div className="p-4 max-w-sm mx-auto" style={{ border: '8px solid #1a1a2e', borderRadius: '32px', background: '#0b0c10' }}>
        <button
          className="w-full px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium mb-4"
          onClick={() => {
            const event = new CustomEvent('photo-editor-open', { detail: 'https://picsum.photos/seed/mobile-demo/800/1200' });
            window.dispatchEvent(event);
          }}
        >
          Open Editor (Portrait)
        </button>

        {preview && (
          <div className="relative mb-4">
            <img src={preview} alt="Edited preview" className="w-full h-auto rounded-xl border border-[var(--nova-border)]" />
            <button
              className="absolute top-2 right-2 p-2 rounded-full bg-black/50 text-white backdrop-blur"
              onClick={() => setPreview(null)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <PhotoEditor
          onSave={(blob) => {
            const url = URL.createObjectURL(blob);
            setPreview(url);
          }}
          onCancel={() => {}}
        />
      </div>
    );
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};