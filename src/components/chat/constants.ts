import type { ChatMessage } from '../../types/messenger';

export const EMOJI_OPTIONS = ['❤️', '👍', '🔥', '😂', '😱', '👏', '🥰', '🎉'];
export const QUICK_SEARCH_CHIPS = ["Harry's", 'Sunday', 'hang out', 'Rebecca', 'photos', 'dinner', 'voice', 'remember'];

export const PREMIUM_THEMES: Record<string, { label: string; grad: string; shadow: string; border: string }> = {
  default: { label: 'Default', grad: 'from-[var(--nova-chat-theme-default-from)] to-[var(--nova-chat-theme-default-to)]', shadow: 'shadow-[var(--nova-chat-theme-default-to)]/25', border: 'border-[var(--nova-chat-theme-default-to)]/45' },
  sapphire: { label: 'Sapphire', grad: 'from-[var(--nova-chat-theme-sapphire-from)] to-[var(--nova-chat-theme-sapphire-to)]', shadow: 'shadow-[var(--nova-chat-theme-sapphire-to)]/25', border: 'border-[var(--nova-chat-theme-sapphire-to)]/60' },
  amethyst: { label: 'Amethyst', grad: 'from-[var(--nova-chat-theme-amethyst-from)] to-[var(--nova-chat-theme-amethyst-to)]', shadow: 'shadow-[var(--nova-chat-theme-amethyst-to)]/25', border: 'border-[var(--nova-chat-theme-amethyst-to)]/60' },
  emerald: { label: 'Emerald', grad: 'from-[var(--nova-chat-theme-emerald-from)] to-[var(--nova-chat-theme-emerald-to)]', shadow: 'shadow-[var(--nova-chat-theme-emerald-to)]/25', border: 'border-[var(--nova-chat-theme-emerald-to)]/60' },
};

export const CHAT_THEME_KEY = 'nova_chat_theme';

export type ChatRenderItem =
  | { type: 'message'; msg: ChatMessage; groupStart: boolean }
  | { type: 'date'; label: string }
  | { type: 'unread'; label: string };

export const formatDateSeparator = (ts: number, t: any): string => {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const toDateKey = (date: Date) =>
    `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  if (toDateKey(d) === toDateKey(today)) return t('chat.dateToday');
  if (toDateKey(d) === toDateKey(yesterday)) return t('chat.dateYesterday');
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};