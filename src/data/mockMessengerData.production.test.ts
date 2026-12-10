import { afterEach, describe, expect, it, vi } from 'vitest';

describe('production messenger seed data', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('does not expose demo identities, conversations, stories, or profiles', async () => {
    vi.stubEnv('PROD', true);
    vi.resetModules();

    const data = await import('./mockMessengerData');

    expect(data.MOCK_CHATS).toEqual([]);
    expect(data.MOCK_STORIES).toEqual([]);
    expect(data.CONVERSATION_HISTORIES).toEqual({});
    expect(data.CONTACT_PROFILES).toEqual({});
    expect(data.MOCK_CHANNEL_POSTS).toEqual([]);
    expect(data.CURRENT_USER).toMatchObject({
      id: 'local-user',
      name: 'You',
      unreadTotal: 0,
    });
  });
});
