import type { Meta, StoryObj } from '@storybook/react';
import { StoryViewer } from './StoryViewer';
import React, { useState } from 'react';
import { IconPhoto as Image, IconPlayerPlay as Play } from '@tabler/icons-react';

const mockStories = [
  {
    id: '1',
    coverImage: 'https://picsum.photos/seed/story1/1080/1920',
    avatar: 'https://picsum.photos/seed/avatar1/100/100',
    name: 'Alice Johnson',
    caption: 'Beautiful sunset at the beach! 🌅',
    isMine: false,
    unreadCount: 0,
    reactions: [
      { emoji: '❤️', count: 12, userReacted: false },
      { emoji: '🔥', count: 5, userReacted: false },
      { emoji: '😂', count: 3, userReacted: false },
    ],
  },
  {
    id: '2',
    coverImage: 'https://picsum.photos/seed/story2/1080/1920',
    avatar: 'https://picsum.photos/seed/avatar2/100/100',
    name: 'Bob Smith',
    caption: 'Morning coffee vibes ☕',
    isMine: false,
    unreadCount: 0,
    reactions: [
      { emoji: '❤️', count: 8, userReacted: true },
      { emoji: '👏', count: 4, userReacted: false },
    ],
  },
  {
    id: '3',
    coverImage: 'https://picsum.photos/seed/story3/1080/1920',
    avatar: 'https://picsum.photos/seed/avatar3/100/100',
    name: 'Carol White',
    isMine: true,
    unreadCount: 0,
  },
  {
    id: '4',
    coverImage: 'https://picsum.photos/seed/story4/1080/1920',
    avatar: 'https://picsum.photos/seed/avatar4/100/100',
    name: 'David Brown',
    caption: 'New project launched! 🚀',
    isMine: false,
    unreadCount: 0,
    reactions: [
      { emoji: '🎉', count: 15, userReacted: false },
      { emoji: '🔥', count: 7, userReacted: false },
    ],
  },
];

const meta: Meta<typeof StoryViewer> = {
  title: 'Components/StoryViewer',
  component: StoryViewer,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Full-screen story viewer with swipe navigation, progress bars, reactions, and auto-advance.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    onClose: { action: 'closed' },
    onViewed: { action: 'viewed' },
    onDelete: { action: 'deleted' },
    onToggleReaction: { action: 'reaction toggled' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    stories: mockStories,
    initialIndex: 0,
    onClose: () => {},
  },
};

export const StartingFromSecond: Story = {
  args: {
    stories: mockStories,
    initialIndex: 1,
    onClose: () => {},
  },
};

export const MyStory: Story = {
  args: {
    stories: mockStories.filter(s => s.isMine),
    initialIndex: 0,
    onClose: () => {},
    onDelete: () => {},
  },
};

export const WithReactions: Story = {
  args: {
    stories: mockStories.slice(0, 2),
    initialIndex: 0,
    onClose: () => {},
    onToggleReaction: (id, emoji) => console.log('Reaction:', id, emoji),
  },
};

export const LongStory: Story = {
  args: {
    stories: [
      {
        id: '1',
        coverImage: 'https://picsum.photos/seed/long1/1080/1920',
        avatar: 'https://picsum.photos/seed/avatar1/100/100',
        name: 'Story Teller',
        caption: 'This is a very long caption that should demonstrate how the story viewer handles longer text content. It might wrap to multiple lines and should still be readable within the story viewer modal.',
        isMine: false,
        unreadCount: 0,
      },
      {
        id: '2',
        coverImage: 'https://picsum.photos/seed/long2/1080/1920',
        avatar: 'https://picsum.photos/seed/avatar2/100/100',
        name: 'Another User',
        caption: 'Short caption',
        isMine: false,
        unreadCount: 0,
      },
    ],
    initialIndex: 0,
    onClose: () => {},
  },
};

export const Interactive: Story = {
  render: () => {
    const [show, setShow] = useState(false);

    return (
      <div className="p-8 space-y-4">
        <button
          className="px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-medium flex items-center gap-2"
          onClick={() => setShow(true)}
        >
          <Play className="w-5 h-5" />
          Open Story Viewer
        </button>

        {show && (
          <StoryViewer
            stories={mockStories}
            initialIndex={0}
            onClose={() => setShow(false)}
            onViewed={(id) => console.log('Viewed:', id)}
            onDelete={(id) => console.log('Delete:', id)}
            onToggleReaction={(id, emoji) => console.log('Reaction:', id, emoji)}
          />
        )}
      </div>
    );
  },
};