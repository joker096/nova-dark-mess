import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChannelInfo, ChannelPost, Story } from '../../types/messenger';

describe('production social store seed cleanup', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    localStorage.clear();
  });

  it('removes bundled demo records but preserves user-created social data', async () => {
    vi.stubEnv('MODE', 'production');
    vi.stubEnv('PROD', true);
    vi.resetModules();

    const demoStory: Story = {
      id: 's1',
      name: 'Demo person',
      avatar: '',
      coverImage: '',
      unreadCount: 1,
    };
    const realStory: Story = {
      id: 'story-1730000000000-a1b2c3',
      name: 'My story',
      avatar: '',
      coverImage: 'user-image',
      unreadCount: 0,
      isMine: true,
    };
    const demoChannel: ChannelInfo = {
      id: 'kyiv-channel',
      name: 'Real Kyiv Life',
      subscribers: 3_495_530,
      createdAt: 0,
      isOwned: false,
      visibility: 'public',
    };
    const realChannel: ChannelInfo = {
      id: 'channel-1730000000000-a1b2c3',
      name: 'My channel',
      subscribers: 1,
      createdAt: 1_730_000_000_000,
      isOwned: true,
      visibility: 'private',
      // Existing user-owned invite codes must survive production seed cleanup.
      inviteCode: 'USER42',
    };
    const demoPost: ChannelPost = {
      id: 'p1',
      channelId: 'kyiv-channel',
      time: '10:30',
      dateKey: 1,
      title: 'Bundled demo post',
      text: 'Demo content',
      commentsCount: 0,
      reactions: [],
    };
    const realPost: ChannelPost = {
      id: 'post-1730000000000-a1b2c3',
      channelId: realChannel.id,
      time: '10:31',
      dateKey: 1,
      title: 'My post',
      text: 'User content',
      commentsCount: 0,
      reactions: [],
    };

    localStorage.setItem('nova_stories_v1', JSON.stringify([demoStory, realStory]));
    localStorage.setItem('nova_channels_v1', JSON.stringify([demoChannel, realChannel]));
    localStorage.setItem('nova_channel_posts_v1', JSON.stringify([demoPost, realPost]));

    const { loadSocialState } = await import('./store');
    const state = loadSocialState();

    expect(state.stories).toEqual([realStory]);
    expect(state.channels).toEqual([realChannel]);
    expect(state.posts).toEqual([realPost]);
    expect(JSON.parse(localStorage.getItem('nova_stories_v1') ?? '[]')).toEqual([realStory]);
    expect(JSON.parse(localStorage.getItem('nova_channels_v1') ?? '[]')).toEqual([realChannel]);
    expect(JSON.parse(localStorage.getItem('nova_channel_posts_v1') ?? '[]')).toEqual([realPost]);
  });

  it('starts a clean production install with no seeded channels, stories, or posts', async () => {
    vi.stubEnv('MODE', 'production');
    vi.stubEnv('PROD', true);
    vi.resetModules();
    localStorage.clear();

    const { loadSocialState } = await import('./store');
    const state = loadSocialState();

    expect(state).toEqual({ stories: [], channels: [], posts: [] });
  });
});
