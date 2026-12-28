/**
 * Keep the message list pinned to the newest message unless the user is
 * actively searching within the conversation. A stale query after closing
 * the search UI must not disable bottom-following.
 */
export function shouldFollowChatBottom(isSearchOpen: boolean, searchQuery: string): boolean {
  return !isSearchOpen || !searchQuery.trim();
}
