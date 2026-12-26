/** Shared presentation constants and media predicates for the chat feature. */
export const EMOJI_OPTIONS = ['❤️', '👍', '🔥', '😂', '😱', '👏', '🥰', '🎉'] as const;

/** Full reaction library; the first five entries remain the compact quick row. */
export const REACTION_EMOJI_OPTIONS = [
  ...EMOJI_OPTIONS.slice(0, 5),
  '😍', '😎', '🤔', '😢', '😭', '🤯', '🥳', '🙏', '🙌',
  '✨', '💯', '👀', '🤝', '👌', '💪', '👎', '😴', '🤗',
  '🤩', '💔', '⚡', '🫶', '🥹', '⭐', '👏', '🥰', '🎉',
] as const;

export const QUICK_SEARCH_CHIPS = [
  "Harry's",
  'Sunday',
  'hang out',
  'Rebecca',
  'photos',
  'dinner',
  'voice',
  'remember',
] as const;

/** Detect video data URLs and common video file extensions, including query strings. */
export const isVideoMediaUrl = (url: string): boolean =>
  /^data:video\//i.test(url) || /\.(mp4|webm|mov|m4v|ogv)(?:$|[?#])/i.test(url);

export interface PremiumTheme {
  label: string;
  grad: string;
  shadow: string;
  border: string;
}

// Default theme deliberately preserves the existing visual treatment.
export const PREMIUM_THEMES: Readonly<Record<string, PremiumTheme>> = {
  default: {
    label: 'Default',
    grad: 'from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)]',
    shadow: 'shadow-[var(--chat-theme-default-to)]/25',
    border: 'border-[var(--chat-theme-default-to)]/45',
  },
  sapphire: {
    label: 'Sapphire',
    grad: 'from-[var(--chat-theme-sapphire-from)] to-[var(--chat-theme-sapphire-to)]',
    shadow: 'shadow-[var(--chat-theme-sapphire-to)]/25',
    border: 'border-[var(--chat-theme-sapphire-to)]/60',
  },
  amethyst: {
    label: 'Amethyst',
    grad: 'from-[var(--chat-theme-amethyst-from)] to-[var(--chat-theme-amethyst-to)]',
    shadow: 'shadow-[var(--chat-theme-amethyst-to)]/25',
    border: 'border-[var(--chat-theme-amethyst-to)]/60',
  },
  emerald: {
    label: 'Emerald',
    grad: 'from-[var(--chat-theme-emerald-from)] to-[var(--chat-theme-emerald-to)]',
    shadow: 'shadow-[var(--chat-theme-emerald-to)]/25',
    border: 'border-[var(--chat-theme-emerald-to)]/60',
  },
};

export const CHAT_THEME_KEY = 'nova_chat_theme';
