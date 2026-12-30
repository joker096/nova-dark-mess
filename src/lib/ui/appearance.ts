export type AppTheme = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large';
export type FontScale = number;

export const APP_THEME_KEY = 'nova_app_theme';
export const ACCENT_COLOR_KEY = 'nova_accent_color';
export const FONT_SIZE_KEY = 'nova_font_size';
export const FONT_SCALE_KEY = 'nova_font_scale';
export const FONT_SCALE_MIN = 85;
export const FONT_SCALE_MAX = 150;
export const FONT_SCALE_STEP = 5;
export const DEFAULT_FONT_SCALE = 100;
export const SYSTEM_FONT_SCALE_EVENT = 'nova:system-font-scale-change';
/** Which side the floating action button sits on (one-handed/left-handed use). */
export const FAB_SIDE_KEY = 'nova_fab_side';

export type FabSide = 'left' | 'right';

export function isFabSide(value: unknown): value is FabSide {
  return value === 'left' || value === 'right';
}

/** Persisted FAB side; defaults to the right edge. */
export function readFabSide(): FabSide {
  try {
    const saved = localStorage.getItem(FAB_SIDE_KEY);
    return isFabSide(saved) ? saved : 'right';
  } catch {
    return 'right';
  }
}

/** Same-tab notification: `storage` events do not fire in the tab that wrote. */
export const FAB_SIDE_EVENT = 'nova:fab-side';

export function saveFabSide(side: FabSide): void {
  try {
    localStorage.setItem(FAB_SIDE_KEY, side);
  } catch {
    void 0;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<FabSide>(FAB_SIDE_EVENT, { detail: side }));
  }
}

/**
 * User-selectable accent presets. CSS owns the complete light/dark palette;
 * JavaScript only selects the preset so inline styles cannot override it.
 */
export const ACCENT_COLORS: Record<'default' | 'sapphire' | 'amethyst' | 'emerald', string> = {
  default: '#A81B33',
  sapphire: '#2C5EA8',
  amethyst: '#7A4BB8',
  emerald: '#1E825E',
};

const ACCENT_PRESET_BY_COLOR: Record<string, keyof typeof ACCENT_COLORS> = {
  '#f4a135': 'default',
  '#f15223': 'default',
  '#a81b33': 'default',
  '#93162b': 'default',
  '#ad1d35': 'default',
  '#881337': 'default',
  '#9f1239': 'default',
  '#b61b45': 'default',
  '#2c5ea8': 'sapphire',
  '#234f91': 'sapphire',
  '#286f98': 'sapphire',
  '#205b7d': 'sapphire',
  '#7a4bb8': 'amethyst',
  '#683ca3': 'amethyst',
  '#b7794b': 'amethyst',
  '#925c35': 'amethyst',
  '#b77a4b': 'amethyst',
  '#1e825e': 'emerald',
  '#176e4e': 'emerald',
  '#4f9472': 'emerald',
  '#367252': 'emerald',
};

// Migrate retired blue, teal and pink defaults to Mess&Anger's obsidian-crimson identity.
// Named Sapphire, Amethyst and Emerald presets remain available; retired orange presets migrate to Amethyst.
const LEGACY_ACCENT_COLORS: Record<string, string> = {
  '#318bb9': ACCENT_COLORS.default,
  '#205b7d': ACCENT_COLORS.sapphire,
  '#287da8': ACCENT_COLORS.default,
  '#3d9ccf': ACCENT_COLORS.default,
  '#326c70': ACCENT_COLORS.default,
  '#76263f': ACCENT_COLORS.default,
  '#c13d62': ACCENT_COLORS.default,
  '#a52e50': ACCENT_COLORS.default,
  '#db2777': ACCENT_COLORS.default,
  '#c81e45': ACCENT_COLORS.default,
  '#d98246': ACCENT_COLORS.amethyst,
  '#a85c2c': ACCENT_COLORS.amethyst,
  '#c66b34': ACCENT_COLORS.amethyst,
  '#ff4e18': ACCENT_COLORS.amethyst,
  '#ff3b00': ACCENT_COLORS.amethyst,
  '#ff521a': ACCENT_COLORS.amethyst,
  '#e64a16': ACCENT_COLORS.amethyst,
  '#668da0': ACCENT_COLORS.sapphire,
  '#b77a4b': ACCENT_COLORS.amethyst,
  '#54836d': ACCENT_COLORS.emerald,
  '#f472b6': ACCENT_COLORS.default,
  '#881337': ACCENT_COLORS.default,
  '#9f1239': ACCENT_COLORS.default,
  '#b61b45': ACCENT_COLORS.default,
  '#286f98': ACCENT_COLORS.sapphire,
  '#b7794b': ACCENT_COLORS.amethyst,
  '#4f9472': ACCENT_COLORS.emerald,
};

let selectedTheme: AppTheme = 'dark';
let systemThemeQuery: MediaQueryList | null = null;

const FONT_SIZE_PX: Record<FontSize, string> = {
  small: '14px',
  medium: '16px',
  large: '18px',
};

export function isAppTheme(value: unknown): value is AppTheme {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function isFontSize(value: unknown): value is FontSize {
  return value === 'small' || value === 'medium' || value === 'large';
}

export function normalizeFontScale(value: unknown): FontScale {
  // localStorage.getItem returns null for a missing preference. Converting
  // null or an empty string with Number() yields 0, which would incorrectly
  // force a fresh install to the minimum scale instead of the 100% default.
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== ''
      ? Number(value)
      : Number.NaN;
  if (!Number.isFinite(parsed)) return DEFAULT_FONT_SCALE;
  const stepped = Math.round(parsed / FONT_SCALE_STEP) * FONT_SCALE_STEP;
  return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, stepped));
}

export function readFontScale(): FontScale {
  try {
    return normalizeFontScale(localStorage.getItem(FONT_SCALE_KEY));
  } catch {
    return DEFAULT_FONT_SCALE;
  }
}

export function saveFontScale(value: number): void {
  const normalized = normalizeFontScale(value);
  try {
    localStorage.setItem(FONT_SCALE_KEY, String(normalized));
  } catch {
    void 0;
  }
}

export function readAppTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(APP_THEME_KEY);
    return isAppTheme(saved) ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

export function readFontSize(): FontSize {
  try {
    const saved = localStorage.getItem(FONT_SIZE_KEY);
    return isFontSize(saved) ? saved : 'medium';
  } catch {
    return 'medium';
  }
}

export function resolveTheme(theme: AppTheme): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}

function setAccentColorVariable(color: string): string {
  const key = color.trim().toLowerCase();
  const migrated = LEGACY_ACCENT_COLORS[key] ?? key;
  const preset = ACCENT_PRESET_BY_COLOR[migrated.toLowerCase()] ?? 'default';
  const root = document.documentElement;

  // data-preset is the sole runtime accent switch. Remove inline overrides
  // left by older builds so the canonical CSS resolves all light/dark values.
  root.dataset.preset = preset === 'default' ? 'crimson' : preset;
  root.style.removeProperty('--nova-accent-color');
  root.style.removeProperty('--nova-accent-text');
  root.style.removeProperty('--nova-on-accent');

  return ACCENT_COLORS[preset];
}

export function applyAppTheme(theme: AppTheme): void {
  selectedTheme = theme;
  if (typeof window !== 'undefined' && !systemThemeQuery && window.matchMedia) {
    systemThemeQuery = window.matchMedia('(prefers-color-scheme: light)');
    systemThemeQuery.addEventListener('change', () => {
      if (selectedTheme === 'system') applyAppTheme('system');
    });
  }

  const effectiveTheme = resolveTheme(theme);
  const root = document.documentElement;
  const body = document.body;
  root.setAttribute('data-theme', effectiveTheme);
  root.style.colorScheme = effectiveTheme;
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  themeColorMeta?.setAttribute('content', effectiveTheme === 'light' ? '#F3EEE8' : '#090708');
  body.className =
    'antialiased selection:bg-[var(--nova-accent-color)]/30 selection:text-[var(--fixed-white-100)]';
  body.style.backgroundColor = 'var(--nova-canvas)';
  body.style.color = 'var(--nova-text-primary)';
  try {
    const savedAccent = localStorage.getItem(ACCENT_COLOR_KEY);
    const canonicalAccent = setAccentColorVariable(savedAccent || ACCENT_COLORS.default);
    if (savedAccent !== canonicalAccent) {
      localStorage.setItem(ACCENT_COLOR_KEY, canonicalAccent);
    }
  } catch {
    setAccentColorVariable(ACCENT_COLORS.default);
  }
}

export function readSystemFontScale(): number {
  const parsed = Number.parseFloat(
    document.documentElement.style.getPropertyValue('--nova-system-font-scale'),
  );
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function applyFontSize(fontSize: FontSize, fontScale: number = readFontScale()): void {
  const basePx = Number.parseFloat(FONT_SIZE_PX[fontSize]);
  const appScale = normalizeFontScale(fontScale) / 100;
  const systemScale = readSystemFontScale();
  const effectiveScale = appScale * systemScale;
  const scaledPx = Number((basePx * effectiveScale).toFixed(2));
  const root = document.documentElement;
  root.style.fontSize = `${scaledPx}px`;
  root.style.setProperty('--nova-font-scale', String(appScale));
  root.style.setProperty('--nova-effective-font-scale', String(effectiveScale));
}

export function applyAccentColor(color: string): void {
  const canonicalAccent = setAccentColorVariable(color);
  try {
    localStorage.setItem(ACCENT_COLOR_KEY, canonicalAccent);
  } catch {
    void 0;
  }
}

/** Velvet Monolith — Animation tokens (ms). */
export const ANIMATION_DURATION = {
  instant: 0,
  fast: 90,
  base: 120,
  normal: 160,
  smooth: 180,
  slow: 220,
  slower: 260,
  slowest: 300,
} as const;

/** Velvet Monolith — Easing curves. */
export const ANIMATION_EASING = {
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  emphasized: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  decelerate: 'cubic-bezier(0, 0, 0.2, 1)',
  accelerate: 'cubic-bezier(0.4, 0, 1, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  morph: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
} as const;

/** Velvet Monolith — Haptic feedback patterns. */
export const HAPTIC_PATTERNS = {
  light: [5],
  medium: [10],
  heavy: [20],
  double: [5, 50, 5],
  success: [10, 30, 10],
  error: [15, 50, 15],
  selection: [3],
} as const;

/** Trigger haptic feedback if supported. */
export function triggerHaptic(pattern: keyof typeof HAPTIC_PATTERNS = 'light'): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(HAPTIC_PATTERNS[pattern]);
  }
}

/** Check if reduced motion is preferred. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Get animation duration respecting reduced motion. */
export function getAnimationDuration(key: keyof typeof ANIMATION_DURATION): number {
  if (prefersReducedMotion()) return 0;
  return ANIMATION_DURATION[key];
}
