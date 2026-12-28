import { describe, expect, it } from 'vitest';
import { shouldFollowChatBottom } from './chatScrollPolicy';

describe('shouldFollowChatBottom', () => {
  it('continues following new messages after the search UI is closed, even when a query remains', () => {
    expect(shouldFollowChatBottom(false, 'movie catalog')).toBe(true);
  });

  it('pauses bottom-following while an active search query is being used to navigate results', () => {
    expect(shouldFollowChatBottom(true, 'movie catalog')).toBe(false);
  });

  it('keeps bottom-following active when search is open but the query is empty or whitespace', () => {
    expect(shouldFollowChatBottom(true, '')).toBe(true);
    expect(shouldFollowChatBottom(true, '   ')).toBe(true);
  });

  it('follows the latest message when search is not open', () => {
    expect(shouldFollowChatBottom(false, '')).toBe(true);
  });
});
